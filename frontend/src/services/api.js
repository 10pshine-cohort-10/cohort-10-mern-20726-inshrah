import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('notes-auth-token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || ''
    if (error.response?.status === 401 && !requestUrl.startsWith('/auth/')) {
      window.localStorage.removeItem('notes-auth-token')
      window.localStorage.removeItem('notes-auth-user')
      window.dispatchEvent(new Event('notes:auth-expired'))
    }
    return Promise.reject(error)
  },
)

export default api
