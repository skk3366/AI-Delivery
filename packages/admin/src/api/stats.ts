import request from './index'

export const getOverview = () => request.get('/stats/overview')

export const getTrend = (params?: { period?: string }) =>
  request.get('/stats/trend', { params })

export const getTopMerchants = (params?: { limit?: number }) =>
  request.get('/stats/top-merchants', { params })
