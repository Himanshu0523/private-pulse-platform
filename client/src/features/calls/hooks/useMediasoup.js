import { useEffect, useRef, useCallback } from 'react'
import * as mediasoupClient from 'mediasoup-client'
import { getSocket } from '@/services/socket'
import { useCallStore } from '../store/callStore'

export function useMediasoup(roomId) {
  const socket = getSocket()
  const deviceRef = useRef(null)
  const sendTransportRef = useRef(null)
  const recvTransportRef = useRef(null)
  const producersRef = useRef([])

  const setLocalStream = useCallStore((s) => s.setLocalStream)
  const addRemoteStream = useCallStore((s) => s.addRemoteStream)
  const removeRemoteStream = useCallStore((s) => s.removeRemoteStream)

  const getLocalStream = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
    setLocalStream(stream)
    return stream
  }, [setLocalStream])

  const joinRoom = useCallback(async () => {
    const stream = await getLocalStream()
    const device = new mediasoupClient.Device()

    // 1. Get router RTP capabilities
    socket.emit('joinMediasoupRoom', { roomId }, async (routerRtpCapabilities) => {
      await device.load({ routerRtpCapabilities })

      // 2. Create send transport
      socket.emit('createWebRtcTransport', {}, async (sendTransportParams) => {
        const sendTransport = device.createSendTransport(sendTransportParams)
        sendTransportRef.current = sendTransport

        sendTransport.on('connect', ({ dtlsParameters }, callback, errback) => {
          socket.emit('connectWebRtcTransport', { transportId: sendTransport.id, dtlsParameters }, (response) => {
            if (response.error) errback(response.error)
            else callback()
          })
        })

        sendTransport.on('produce', ({ kind, rtpParameters }, callback, errback) => {
          socket.emit('produce', { transportId: sendTransport.id, kind, rtpParameters }, ({ producerId }) => {
            producersRef.current.push(producerId)
            callback({ id: producerId })
          })
        })

        // Produce audio and video tracks
        for (const track of stream.getTracks()) {
          await sendTransport.produce({ track })
        }
      })

      // 3. Create recv transport
      socket.emit('createWebRtcTransport', {}, async (recvTransportParams) => {
        const recvTransport = device.createRecvTransport(recvTransportParams)
        recvTransportRef.current = recvTransport

        recvTransport.on('connect', ({ dtlsParameters }, callback, errback) => {
          socket.emit('connectWebRtcTransport', { transportId: recvTransport.id, dtlsParameters }, (response) => {
            if (response.error) errback(response.error)
            else callback()
          })
        })

        // 4. Listen for new producers
        socket.on('newProducer', async ({ producerId, kind, socketId: remoteSocketId }) => {
          socket.emit('consume', { producerId, transportId: recvTransport.id }, async (consumerParams) => {
            const consumer = await recvTransport.consume(consumerParams)
            const stream = new MediaStream([consumer.track])
            addRemoteStream(producerId, stream)
            socket.emit('resumeConsumer', { consumerId: consumer.id })
          })
        })

        socket.on('participantLeft', ({ socketId }) => {
          // Find and remove the corresponding remote stream
          // We'd need mapping from socketId to producerId. For simplicity, we can clear all or manage by id.
          // For production, manage a proper mapping.
        })
      })
    })
  }, [roomId, getLocalStream, addRemoteStream, socket])

  const closeAll = useCallback(() => {
    producersRef.current.forEach((pid) => socket.emit('closeProducer', { producerId: pid }))
    sendTransportRef.current?.close()
    recvTransportRef.current?.close()
    useCallStore.getState().setLocalStream(null)
    useCallStore.getState().remoteStreams = {}
  }, [socket])

  return { joinRoom, closeAll }
}