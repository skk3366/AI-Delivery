import request from './index'

export const getProfile = () => request.get('/profile')

export const updateProfile = (data: any) => request.put('/profile', data)
