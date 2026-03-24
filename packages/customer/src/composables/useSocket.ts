import { io, Socket } from 'socket.io-client'
import { ref, onUnmounted } from 'vue'

export function useSocket() {
  const connected = ref(false)
  let socket: Socket | null = null

  function connect(userId: number, onStatusChange?: (data: any) => void) {
    const token = localStorage.getItem('token')
    if (!token || socket?.connected) return

    socket = io('http://localhost:3000', {
      auth: { token },
      transports: ['websocket'],
    })

    socket.on('connect', () => {
      connected.value = true
      socket?.emit('join_user', userId)
    })

    socket.on('order_status_changed', (data: any) => {
      onStatusChange?.(data)
    })

    socket.on('disconnect', () => {
      connected.value = false
    })
  }

  function disconnect() {
    socket?.disconnect()
    socket = null
    connected.value = false
  }

  onUnmounted(disconnect)

  return { connected, connect, disconnect }
}
