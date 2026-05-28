import request from './index'

export const getUsers = (params?: { page?: number; limit?: number; keyword?: string }) =>
  request.get('/users', { params })

export const getUserDetail = (id: number) =>
  request.get(`/users/${id}`)

export const getUserOrders = (id: number, params?: { page?: number; limit?: number }) =>
  request.get(`/users/${id}/orders`, { params })

export const getUserReviews = (id: number, params?: { page?: number; limit?: number }) =>
  request.get(`/users/${id}/reviews`, { params })
