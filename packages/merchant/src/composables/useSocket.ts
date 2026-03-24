import { io, Socket } from 'socket.io-client'
import { ref } from 'vue'

export function useMerchantSocket() {
  const newOrder = ref<any>(null)
  let socket: Socket | null = null

  function connect() {
    const token = localStorage.getItem('merchant_token')
    if (!token) return

    socket = io({
      auth: { token },
      transports: ['websocket', 'polling'],
    })

    socket.on('connect', () => {
      console.log('Merchant socket connected')
    })

    socket.on('new_order', (order: any) => {
      newOrder.value = order
      // Auto-clear after 10 seconds
      setTimeout(() => {
        newOrder.value = null
      }, 10000)
    })

    socket.on('disconnect', () => {
      console.log('Merchant socket disconnected')
    })
  }

  function disconnect() {
    if (socket) {
      socket.disconnect()
      socket = null
    }
  }

  return { newOrder, connect, disconnect }
}
