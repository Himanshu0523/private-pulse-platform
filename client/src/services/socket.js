import { io } from 'socket.io-client'
import { SOCKET_URL } from '@/config'
import { useAuthStore } from '@/store/authStore'

let socket = null

export const connectSocket = () => {
  const token = useAuthStore.getState().accessToken
  if (!token) return

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
  })

  socket.on('connect', () => console.log('Socket connected'))
  socket.on('disconnect', () => console.log('Socket disconnected'))

  return socket
}

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

export const getSocket = () => socket