import api from './api.js'

const authEndpoints = {
  login: '/auth/login',
  signup: '/auth/signup',
}

export async function authenticate(mode, payload) {
  const response = await api.post(authEndpoints[mode], payload)
  return response.data
}
