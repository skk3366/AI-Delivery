import request from './index'

export const login = (data: { phone: string; password: string }) =>
  request.post('/login', data)
