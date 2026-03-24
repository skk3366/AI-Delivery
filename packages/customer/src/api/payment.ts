import request from './index'

export const createPayment = (orderId: number) => request.post('/payment/create', { orderId })
export const paymentCallback = (orderId: number, paymentId: string) =>
  request.post('/payment/callback', { orderId, paymentId })
