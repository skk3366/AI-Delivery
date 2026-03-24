import request from './index'

export const createOrder = (data: { merchantId: number; items: any[]; address: any; remark?: string }) =>
  request.post('/orders', data)

export const getOrders = (params?: { page?: number; limit?: number; status?: string }) =>
  request.get('/orders', { params })

export const getOrder = (id: number) => request.get(`/orders/${id}`)
