import request from './index'

export const getMerchants = (params?: { page?: number; limit?: number; category?: string; keyword?: string }) =>
  request.get('/merchants', { params })

export const getMerchant = (id: number) => request.get(`/merchants/${id}`)

export const getMenu = (merchantId: number) => request.get(`/merchants/${merchantId}/menu`)
