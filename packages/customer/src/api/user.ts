import request from './index'

export const getProfile = () => request.get('/users/profile')
export const updateProfile = (data: { nickname?: string; avatar?: string }) => request.put('/users/profile', data)
export const manageAddress = (data: { action: string; address: any }) => request.put('/users/address', data)
