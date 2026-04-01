import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios'

const request: AxiosInstance = axios.create({
  baseURL: '/api/merchant',
  timeout: 10000
})

// Request interceptor
request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('merchant_token')
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
request.interceptors.response.use(
  (response: AxiosResponse) => {
    const body = response.data
    console.log('[API Response]', response.config.url, body)

    if (body.code === 401) {
      localStorage.removeItem('merchant_token')
      window.location.href = '/login'
      return Promise.reject(body)
    }

    if (body.code !== 200) {
      return Promise.reject(body)
    }

    return body.data
  },
  (error) => {
    console.log('[API Error]', error.config?.url, error.message)
    return Promise.reject(error)
  }
)

export default request
