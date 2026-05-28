import request from './index'

export const getSettings = () => request.get('/settings')

export const updateSettings = (data: any) => request.put('/settings', data)
