import request from './index'

export const getDishes = () => request.get('/dishes')

export const createDish = (data: any) => request.post('/dishes', data)

export const updateDish = (id: number, data: any) =>
  request.put(`/dishes/${id}`, data)

export const deleteDish = (id: number, type?: string) =>
  request.delete(`/dishes/${id}`, { params: { type } })
