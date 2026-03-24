import request from './index'

export const sendCode = (phone: string) => request.post('/auth/send-code', { phone })
export const login = (phone: string, code: string) => request.post('/auth/login', { phone, code })
