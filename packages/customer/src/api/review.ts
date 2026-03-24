import request from './index'

export const createReview = (data: { orderId: number; merchantId: number; rating: number; content?: string }) =>
  request.post('/reviews', data)

export const getReviews = (merchantId: number, params?: { page?: number; limit?: number }) =>
  request.get(`/reviews/${merchantId}`, { params })
