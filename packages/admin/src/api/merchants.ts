import request from './index'

export const getMerchants = (params?: {
  page?: number; limit?: number; keyword?: string;
  status?: string; category?: string
}) => request.get('/merchants', { params })

export const getMerchantDetail = (id: number) =>
  request.get(`/merchants/${id}`)

export const updateMerchantStatus = (id: number, status: string) =>
  request.put(`/merchants/${id}/status`, { status })
