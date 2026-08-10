import { useRef, useCallback } from 'react'
import * as mediasoupClient from 'mediasoup-client'
import { useSocket } from '@/hooks/useSocket'
import { useCallStore } from '../store/callStore'
import EVENTS from '@/constants/socketEvents'

export function useMediasoup(roomId) {
  const socket = useSocket()
  const deviceRef = useRef(null)
  const sendTransportRef = useRef(null)
  const recvTransportRef = useRef(null)
  const producersRef = useRef([])
  const consumersRef = useRef([])

  const {
    setLocalStream, addRemoteStream, removeRemoteStream, clearActiveCall,
    setScreenStream, clearScreenStream, setScreenProducerId,
    setParticipants, addParticipant, removeParticipant, removeRemoteStreamsBySocket
  } = useCallStore()

  // ─── Get local camera/mic stream 
  const getLocalStream = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      setLocalStream(stream)
      return stream
    } catch (err) {
      console.warn('Camera not available, trying audio-only fallback:', err)
      // Fallback: audio only if camera not available
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        setLocalStream(stream)
        return stream
      } catch (e) {
        console.error('Media access denied:', e)
        throw e
      }
    }
  }, [setLocalStream])

  // ─── Consume a single remote producer track ──────────────────────────────────
  const consumeTrack = useCallback(async (consumerParameters) => {
    if (!recvTransportRef.current) {
      console.warn('[consumeTrack] recvTransport not ready, skipping')
      return
    }
    try {
      const consumer = await recvTransportRef.current.consume({
        id: consumerParameters.consumerId,
        producerId: consumerParameters.producerId,
        kind: consumerParameters.kind,
        rtpParameters: consumerParameters.rtpParameters,
      })

      consumersRef.current.push(consumer)
      const stream = new MediaStream()
      stream.addTrack(consumer.track)

      addRemoteStream(
        consumerParameters.producerId,
        stream,
        consumerParameters.screen,
        consumerParameters.producerSocketId,
        consumerParameters.userId,
        consumerParameters.user,
        consumer.id
      )

      socket.emit(EVENTS.MS_RESUME_CONSUMER, { consumerId: consumer.id })
      console.log(`[consumeTrack] Consuming ${consumerParameters.kind} from producer ${consumerParameters.producerId}`)
    } catch (err) {
      console.error('[consumeTrack] Error consuming track:', err)
    }
  }, [addRemoteStream, socket])

  // ─── Register real-time SFU event listeners ──────────────────────────────────
  // BUG FIX: Do NOT guard on recvTransportRef.current here — this is called
  // immediately after recvTransport is created, so the ref IS set.
  // Instead, always remove old listeners first to prevent accumulation on remounts.
  const setupSocketListeners = useCallback(() => {
    if (!socket) return

    // Remove any previously attached listeners to prevent accumulation
    socket.off(EVENTS.MS_NEW_PRODUCER)
    socket.off(EVENTS.MS_PRODUCER_CLOSED)
    socket.off(EVENTS.MS_PARTICIPANT_JOINED)
    socket.off(EVENTS.MS_PARTICIPANT_LEFT)
    socket.off(EVENTS.MS_SCREEN_SHARE_STOPPED)

    // New producer appeared in room → consume it
    socket.on(EVENTS.MS_NEW_PRODUCER, ({ producerId, userId, user, screen }) => {
      // recvTransportRef is a ref — reading .current here is always current (not stale)
      if (!recvTransportRef.current || !deviceRef.current) {
        console.warn('[MS_NEW_PRODUCER] Transport or device not ready, skipping consume for', producerId)
        return
      }
      socket.emit(EVENTS.MS_CONSUME, {
        transportId: recvTransportRef.current.id,
        producerId,
        rtpCapabilities: deviceRef.current.rtpCapabilities,
      }, async (consumerParameters) => {
        if (consumerParameters?.error) {
          console.error('[MS_NEW_PRODUCER] Consume error:', consumerParameters.error)
          return
        }
        await consumeTrack({ ...consumerParameters, userId, user, screen })
      })
    })

    // A producer was closed (user muted video / left)
    socket.on(EVENTS.MS_PRODUCER_CLOSED, ({ producerId }) => {
      removeRemoteStream(producerId)
    })

    // New participant joined
    socket.on(EVENTS.MS_PARTICIPANT_JOINED, ({ socketId, userId, user }) => {
      addParticipant({ socketId, userId, user })
    })

    // Participant left
    socket.on(EVENTS.MS_PARTICIPANT_LEFT, ({ socketId }) => {
      removeParticipant(socketId)
      removeRemoteStreamsBySocket(socketId)
    })

    // Screen share stopped
    socket.on(EVENTS.MS_SCREEN_SHARE_STOPPED, ({ producerId }) => {
      removeRemoteStream(producerId)
    })

    console.log('[setupSocketListeners] SFU listeners registered')
  }, [socket, consumeTrack, removeRemoteStream, addParticipant, removeParticipant, removeRemoteStreamsBySocket])

  // ─── Join the SFU room ───────────────────────────────────────────────────────
  const joinRoom = useCallback(async () => {
    if (!socket || !roomId) return

    console.log('[joinRoom] Joining room:', roomId)
    const stream = await getLocalStream()
    deviceRef.current = new mediasoupClient.Device()

    // Step 1: Join room → get router caps + existing producers
    socket.emit(EVENTS.MS_JOIN_ROOM, { roomId }, async (res) => {
      if (res?.error) {
        console.error('[joinRoom] Join room error:', res.error)
        return
      }

      const { routerRtpCapabilities, existingProducers, participants } = res
      console.log('[joinRoom] Joined. Existing producers:', existingProducers?.length, '| Participants:', participants?.length)

      setParticipants(participants || [])

      try {
        await deviceRef.current.load({ routerRtpCapabilities })
        console.log('[joinRoom] Device loaded with router RTP capabilities')
      } catch (err) {
        console.error('[joinRoom] Device load error:', err)
        return
      }

      // Step 2a: Create SEND transport
      socket.emit(EVENTS.MS_CREATE_TRANSPORT, { direction: 'send' }, async (transportParams) => {
        if (transportParams?.error) {
          console.error('[joinRoom] Create send transport error:', transportParams.error)
          return
        }

        console.log('[joinRoom] Creating send transport:', transportParams.id)
        sendTransportRef.current = deviceRef.current.createSendTransport(transportParams)

        sendTransportRef.current.on('connect', ({ dtlsParameters }, callback, errback) => {
          socket.emit(EVENTS.MS_CONNECT_TRANSPORT, {
            transportId: sendTransportRef.current.id,
            dtlsParameters,
          }, (res) => {
            if (res?.error) {
              console.error('[sendTransport connect] Error:', res.error)
              return errback(new Error(res.error))
            }
            console.log('[sendTransport] DTLS connected')
            callback()
          })
        })

        sendTransportRef.current.on('produce', (parameters, callback, errback) => {
          socket.emit(EVENTS.MS_PRODUCE, {
            transportId: sendTransportRef.current.id,
            kind: parameters.kind,
            rtpParameters: parameters.rtpParameters,
            screen: parameters.appData?.screen || false,
          }, (res) => {
            if (res?.error) {
              console.error('[sendTransport produce] Error:', res.error)
              return errback(new Error(res.error))
            }
            console.log('[sendTransport] Produced', parameters.kind, '→ id:', res.id)
            producersRef.current.push(res.id)
            callback({ id: res.id })
          })
        })

        // Produce audio track
        const audioTrack = stream.getAudioTracks()[0]
        if (audioTrack) {
          try {
            await sendTransportRef.current.produce({ track: audioTrack })
            console.log('[joinRoom] Audio track produced')
          } catch (e) {
            console.error('[joinRoom] Audio produce error:', e)
          }
        }

        // Produce video track with Simulcast encodings (low, medium, high spatial layers)
        const videoTrack = stream.getVideoTracks()[0]
        if (videoTrack) {
          try {
            await sendTransportRef.current.produce({
              track: videoTrack,
              encodings: [
                { maxBitrate: 100000, scaleResolutionDownBy: 4, maxFramerate: 15 },
                { maxBitrate: 300000, scaleResolutionDownBy: 2, maxFramerate: 30 },
                { maxBitrate: 900000, scaleResolutionDownBy: 1, maxFramerate: 30 },
              ],
              codecOptions: {
                videoGoogleStartBitrate: 1000,
              },
            })
            console.log('[joinRoom] Video track produced with Simulcast')
          } catch (e) {
            console.error('[joinRoom] Video produce error:', e)
          }
        }
      })

      // Step 2b: Create RECV transport
      socket.emit(EVENTS.MS_CREATE_TRANSPORT, { direction: 'recv' }, async (transportParams) => {
        if (transportParams?.error) {
          console.error('[joinRoom] Create recv transport error:', transportParams.error)
          return
        }

        console.log('[joinRoom] Creating recv transport:', transportParams.id)
        recvTransportRef.current = deviceRef.current.createRecvTransport(transportParams)

        recvTransportRef.current.on('connect', ({ dtlsParameters }, callback, errback) => {
          socket.emit(EVENTS.MS_CONNECT_TRANSPORT, {
            transportId: recvTransportRef.current.id,
            dtlsParameters,
          }, (res) => {
            if (res?.error) {
              console.error('[recvTransport connect] Error:', res.error)
              return errback(new Error(res.error))
            }
            console.log('[recvTransport] DTLS connected')
            callback()
          })
        })

        // BUG FIX: Setup socket listeners AFTER recvTransportRef.current is assigned.
        // Previously, setupSocketListeners had a guard that checked recvTransportRef.current
        // at memoization time (always null), causing the listeners to never be registered.
        setupSocketListeners()

        // Consume all existing producers in the room
        console.log('[joinRoom] Consuming', existingProducers?.length || 0, 'existing producers')
        for (const p of existingProducers || []) {
          socket.emit(EVENTS.MS_CONSUME, {
            transportId: recvTransportRef.current.id,
            producerId: p.producerId,
            rtpCapabilities: deviceRef.current.rtpCapabilities,
          }, async (consumerParameters) => {
            if (consumerParameters?.error) {
              console.error('[joinRoom] Consume existing error:', consumerParameters.error, 'for producer', p.producerId)
              return
            }
            await consumeTrack({
              ...consumerParameters,
              userId: p.userId,
              user: p.user,
              screen: p.screen,
            })
          })
        }
      })
    })
  }, [roomId, socket, getLocalStream, consumeTrack, setParticipants, setupSocketListeners])

  // ─── Set Preferred Layers (Quality Control) ─────────────────────────────────
  const setPreferredLayers = useCallback((consumerId, spatialLayer, temporalLayer) => {
    if (!socket || !consumerId) return
    socket.emit(EVENTS.MS_SET_PREFERRED_LAYERS, { consumerId, spatialLayer, temporalLayer }, (res) => {
      if (res?.error) {
        console.error('[setPreferredLayers] Error:', res.error)
      }
    })
  }, [socket])

  // ─── Screen share ────────────────────────────────────────────────────────────
  const stopScreenShare = useCallback(() => {
    const { screenStream, screenProducerId } = useCallStore.getState()
    if (screenStream) screenStream.getTracks().forEach(t => t.stop())
    if (screenProducerId) {
      socket?.emit(EVENTS.MS_CLOSE_PRODUCER, { producerId: screenProducerId })
      producersRef.current = producersRef.current.filter(id => id !== screenProducerId)
    }
    clearScreenStream()
  }, [socket, clearScreenStream])

  const startScreenShare = useCallback(async () => {
    if (!sendTransportRef.current) {
      console.warn('[startScreenShare] Send transport not ready')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const track = stream.getVideoTracks()[0]
      const producer = await sendTransportRef.current.produce({ track, appData: { screen: true } })
      setScreenStream(stream)
      setScreenProducerId(producer.id)
      track.onended = () => stopScreenShare()
      console.log('[startScreenShare] Screen share started, producer:', producer.id)
    } catch (err) {
      console.error('[startScreenShare] Screen share error:', err)
    }
  }, [setScreenStream, setScreenProducerId, stopScreenShare])

  // ─── Close everything (leave room) ──────────────────────────────────────────
  const closeAll = useCallback(() => {
    const { localStream, screenStream } = useCallStore.getState()
    localStream?.getTracks().forEach(t => t.stop())
    screenStream?.getTracks().forEach(t => t.stop())

    producersRef.current.forEach(pid => socket?.emit(EVENTS.MS_CLOSE_PRODUCER, { producerId: pid }))
    producersRef.current = []
    consumersRef.current.forEach(c => c.close())
    consumersRef.current = []

    sendTransportRef.current?.close()
    recvTransportRef.current?.close()
    sendTransportRef.current = null
    recvTransportRef.current = null
    deviceRef.current = null

    // Notify server of graceful leave
    socket?.emit(EVENTS.MS_LEAVE_ROOM, {})

    // Remove all SFU listeners to prevent stale handlers
    socket?.off(EVENTS.MS_NEW_PRODUCER)
    socket?.off(EVENTS.MS_PRODUCER_CLOSED)
    socket?.off(EVENTS.MS_PARTICIPANT_JOINED)
    socket?.off(EVENTS.MS_PARTICIPANT_LEFT)
    socket?.off(EVENTS.MS_SCREEN_SHARE_STOPPED)

    clearActiveCall()
    console.log('[closeAll] All media resources released')
  }, [socket, clearActiveCall])

  return { joinRoom, closeAll, startScreenShare, stopScreenShare, setPreferredLayers }
}