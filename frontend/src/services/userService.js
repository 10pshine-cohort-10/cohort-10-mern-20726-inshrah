import api from './api.js'

export async function updateProfile(name) {
  const { data } = await api.patch('/users/profile', { name })
  if (
    !data
    || data.success !== true
    || !data.user
    || typeof data.user.name !== 'string'
    || typeof data.user.email !== 'string'
  ) {
    throw new Error('The Notes API returned an unexpected profile response.')
  }
  return data.user
}

export async function changePassword(payload) {
  const { data } = await api.patch('/users/password', payload)
  if (!data || data.success !== true) {
    throw new Error('The Notes API returned an unexpected password response.')
  }
}
