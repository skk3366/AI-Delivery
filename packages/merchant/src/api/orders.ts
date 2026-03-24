import request from './index'

export const getOrders = (params?: {
  page?: number
  limit?: number
  status?: string
}) => request.get('/orders', { params })

export const updateOrderStatus = (id: number, status: string) =>
  request.put(`/orders/${id}/status`, { status })
