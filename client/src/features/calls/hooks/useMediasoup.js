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

  // ─── Get local camera/mic stream ────────────────────────────────────────────
  const getLocalStream = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      setLocalStream(stream)
      return stream
    } catch (err) {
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
    if (!recvTransportRef.current) return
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
        consumerParameters.user
      )

      socket.emit(EVENTS.MS_RESUME_CONSUMER, { consumerId: consumer.id })
    } catch (err) {
      console.error('Error consuming track:', err)
    }
  }, [addRemoteStream, socket])

  // ─── Register real-time SFU event listeners ──────────────────────────────────
  const setupSocketListeners = useCallback(() => {
    if (!socket || !recvTransportRef.current || !deviceRef.current) return

    // New producer appeared in room → consume it
    socket.on(EVENTS.MS_NEW_PRODUCER, ({ producerId, userId, user, screen }) => {
      socket.emit(EVENTS.MS_CONSUME, {
        transportId: recvTransportRef.current.id,
        producerId,
        rtpCapabilities: deviceRef.current.rtpCapabilities,
      }, async (consumerParameters) => {
        if (consumerParameters?.error) {
          console.error('Consume error:', consumerParameters.error)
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
  }, [socket, consumeTrack, removeRemoteStream, addParticipant, removeParticipant, removeRemoteStreamsBySocket])

  // ─── Join the SFU room ───────────────────────────────────────────────────────
  const joinRoom = useCallback(async () => {
    if (!socket || !roomId) return

    const stream = await getLocalStream()
    deviceRef.current = new mediasoupClient.Device()

    // Step 1: Join room → get router caps + existing producers
    socket.emit(EVENTS.MS_JOIN_ROOM, { roomId }, async (res) => {
      if (res?.error) {
        console.error('Join room error:', res.error)
        return
      }

      const { routerRtpCapabilities, existingProducers, participants } = res

      setParticipants(participants || [])
      await deviceRef.current.load({ routerRtpCapabilities })

      // Step 2a: Create SEND transport
      socket.emit(EVENTS.MS_CREATE_TRANSPORT, { direction: 'send' }, async (transportParams) => {
        if (transportParams?.error) {
          console.error('Create send transport error:', transportParams.error)
          return
        }

        sendTransportRef.current = deviceRef.current.createSendTransport(transportParams)

        sendTransportRef.current.on('connect', ({ dtlsParameters }, callback, errback) => {
          socket.emit(EVENTS.MS_CONNECT_TRANSPORT, {
            transportId: sendTransportRef.current.id,
            dtlsParameters,
          }, (res) => {
            if (res?.error) return errback(new Error(res.error))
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
            if (res?.error) return errback(new Error(res.error))
            producersRef.current.push(res.id)
            callback({ id: res.id })
          })
        })

        // Produce audio track
        const audioTrack = stream.getAudioTracks()[0]
        if (audioTrack) {
          try { await sendTransportRef.current.produce({ track: audioTrack }) }
          catch (e) { console.error('Audio produce error:', e) }
        }

        // Produce video track
        const videoTrack = stream.getVideoTracks()[0]
        if (videoTrack) {
          try { await sendTransportRef.current.produce({ track: videoTrack }) }
          catch (e) { console.error('Video produce error:', e) }
        }
      })

      // Step 2b: Create RECV transport
      socket.emit(EVENTS.MS_CREATE_TRANSPORT, { direction: 'recv' }, async (transportParams) => {
        if (transportParams?.error) {
          console.error('Create recv transport error:', transportParams.error)
          return
        }

        recvTransportRef.current = deviceRef.current.createRecvTransport(transportParams)

        recvTransportRef.current.on('connect', ({ dtlsParameters }, callback, errback) => {
          socket.emit(EVENTS.MS_CONNECT_TRANSPORT, {
            transportId: recvTransportRef.current.id,
            dtlsParameters,
          }, (res) => {
            if (res?.error) return errback(new Error(res.error))
            callback()
          })
        })

        // Setup event listeners now that recv transport is ready
        setupSocketListeners()

        // Consume all existing producers in the room
        for (const p of existingProducers || []) {
          socket.emit(EVENTS.MS_CONSUME, {
            transportId: recvTransportRef.current.id,
            producerId: p.producerId,
            rtpCapabilities: deviceRef.current.rtpCapabilities,
          }, async (consumerParameters) => {
            if (consumerParameters?.error) {
              console.error('Consume existing error:', consumerParameters.error)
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
    if (!sendTransportRef.current) return
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const track = stream.getVideoTracks()[0]
      const producer = await sendTransportRef.current.produce({ track, appData: { screen: true } })
      setScreenStream(stream)
      setScreenProducerId(producer.id)
      track.onended = () => stopScreenShare()
    } catch (err) {
      console.error('Screen share error:', err)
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

    socket?.emit(EVENTS.MS_LEAVE_ROOM)

    // Remove all SFU listeners
    socket?.off(EVENTS.MS_NEW_PRODUCER)
    socket?.off(EVENTS.MS_PRODUCER_CLOSED)
    socket?.off(EVENTS.MS_PARTICIPANT_JOINED)
    socket?.off(EVENTS.MS_PARTICIPANT_LEFT)
    socket?.off(EVENTS.MS_SCREEN_SHARE_STOPPED)

    clearActiveCall()
  }, [socket, clearActiveCall])

  return { joinRoom, closeAll, startScreenShare, stopScreenShare }
}