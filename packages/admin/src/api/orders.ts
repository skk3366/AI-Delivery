import request from './index'

export const getOrders = (params?: {
  page?: number; limit?: number; status?: string;
  merchantId?: number; userId?: number;
  startDate?: string; endDate?: string
}) => request.get('/orders', { params })

export const getOrderDetail = (id: number) =>
  request.get(`/orders/${id}`)
