import request from './index'

export const login = (data: { username: string; password: string }) =>
  request.post('/login', data)
