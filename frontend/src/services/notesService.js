import api from './api.js'

function getNoteFromResponse(data) {
  if (data?.note && typeof data.note === 'object') return data.note
  if (data && typeof data === 'object' && 'id' in data) return data
  throw new Error('The Notes API returned an unexpected note response.')
}

export async function getNotes() {
  const response = await api.get('/notes')
  const notes = Array.isArray(response.data) ? response.data : response.data?.notes

  if (!Array.isArray(notes)) {
    throw new Error('The Notes API returned an unexpected notes list response.')
  }

  return notes
}

export async function getNote(id) {
  const response = await api.get(`/notes/${encodeURIComponent(id)}`)
  return getNoteFromResponse(response.data)
}

export async function createNote(payload) {
  const response = await api.post('/notes', payload)
  return getNoteFromResponse(response.data)
}

export async function updateNote(id, payload) {
  const response = await api.put(`/notes/${encodeURIComponent(id)}`, payload)
  return getNoteFromResponse(response.data)
}

export async function deleteNote(id) {
  await api.delete(`/notes/${encodeURIComponent(id)}`)
}
