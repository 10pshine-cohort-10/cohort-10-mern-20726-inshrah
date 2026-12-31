import api from './api.js'

/**
 * @typedef {number} NoteId
 */

/**
 * @typedef {Object} Note
 * @property {NoteId} id
 * @property {number} [user_id]
 * @property {string} title
 * @property {string} content
 * @property {string} [created_at]
 * @property {string} [updated_at]
 * @property {string} [trash_token]
 */

/**
 * @typedef {Object} CreateNotePayload
 * @property {string} title
 * @property {string} [content]
 */

/**
 * @typedef {Object} UpdateNotePayload
 * @property {string} [title]
 * @property {string} [content]
 */

/**
 * @typedef {Object} NotesListResponse
 * @property {true} success
 * @property {number} count
 * @property {Note[]} notes
 */

/**
 * @typedef {Object} NoteResponse
 * @property {true} success
 * @property {Note} note
 */

/**
 * @typedef {Object} CreateNoteResponse
 * @property {true} success
 * @property {string} message
 * @property {Note} note
 */

/**
 * @typedef {Object} UpdateNoteResponse
 * @property {true} success
 * @property {string} message
 * @property {Note} note
 */

/**
 * @typedef {Object} DeleteNoteResponse
 * @property {true} success
 * @property {string} message
 */

/**
 * @param {unknown} id
 * @returns {id is NoteId}
 */
function isValidNoteId(id) {
  return typeof id === 'number'
    && Number.isSafeInteger(id)
    && id > 0
}

function isValidTrashToken(token) {
  return typeof token === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)
}

/**
 * @param {unknown} data
 * @returns {data is Note}
 */
function isValidNote(data) {
  if (!data || typeof data !== 'object') return false

  const note = /** @type {Record<string, unknown>} */ (data)

  if (!isValidNoteId(note.id)) return false
  if (
    typeof note.title !== 'string'
    || !note.title.trim()
    || note.title.length > 255
  ) return false
  if (typeof note.content !== 'string') return false
  if (note.user_id !== undefined && typeof note.user_id !== 'number') return false
  if (note.created_at !== undefined && typeof note.created_at !== 'string') return false
  if (note.updated_at !== undefined && typeof note.updated_at !== 'string') return false

  return true
}

/**
 * @param {unknown} data
 * @returns {Note}
 */
function getNoteFromResponse(data) {
  if (
    data
    && typeof data === 'object'
    && data.success === true
    && isValidNote(data.note)
  ) {
    return data.note
  }

  throw new Error('The Notes API returned an unexpected note response.')
}

/**
 * @returns {Promise<Note[]>}
 */
export async function getNotes() {
  const response = await api.get('/notes')
  const data = /** @type {unknown} */ (response.data)

  if (
    !data
    || typeof data !== 'object'
    || data.success !== true
    || !Array.isArray(data.notes)
    || !Number.isInteger(data.count)
    || data.count < 0
    || data.count !== data.notes.length
    || !data.notes.every(isValidNote)
  ) {
    throw new Error('The Notes API returned an unexpected notes list response.')
  }

  return /** @type {Note[]} */ (data.notes)
}

export async function getTrashNotes() {
  const response = await api.get('/notes/trash')
  const data = /** @type {unknown} */ (response.data)

  if (
    !data
    || typeof data !== 'object'
    || data.success !== true
    || !Array.isArray(data.notes)
    || !Number.isInteger(data.count)
    || data.count < 0
    || data.count !== data.notes.length
    || !data.notes.every((note) => isValidNote(note) && isValidTrashToken(note.trash_token))
  ) {
    throw new Error('The Notes API returned an unexpected trash list response.')
  }

  return /** @type {Note[]} */ (data.notes)
}

/**
 * @param {NoteId} id
 * @returns {Promise<Note>}
 */
export async function getNote(id) {
  if (!isValidNoteId(id)) {
    throw new Error('A valid note ID is required.')
  }

  const response = await api.get(`/notes/${encodeURIComponent(id)}`)
  return getNoteFromResponse(response.data)
}

/**
 * @param {CreateNotePayload} payload
 * @returns {Promise<Note>}
 */
export async function createNote(payload) {
  const response = await api.post('/notes', payload)
  return getNoteFromResponse(response.data)
}

/**
 * @param {NoteId} id
 * @param {UpdateNotePayload} payload
 * @returns {Promise<Note>}
 */
export async function updateNote(id, payload) {
  if (!isValidNoteId(id)) {
    throw new Error('A valid note ID is required.')
  }

  const response = await api.put(`/notes/${encodeURIComponent(id)}`, payload)
  return getNoteFromResponse(response.data)
}

/**
 * @param {NoteId} id
 * @returns {Promise<void>}
 */
export async function trashNote(id) {
  if (!isValidNoteId(id)) {
    throw new Error('A valid note ID is required.')
  }

  const { data } = await api.post(`/notes/${encodeURIComponent(id)}/trash`)
  if (
    !data
    || typeof data !== 'object'
    || data.success !== true
    || data.operation !== 'trashed'
    || !isValidNote(data.note)
    || !isValidTrashToken(data.note.trash_token)
  ) {
    throw new Error('The Notes API returned an unexpected trash response.')
  }
}

async function updateNoteStatus(id, status) {
  if (!isValidNoteId(id)) {
    throw new Error('A valid note ID is required.')
  }

  const response = await api.patch(
    `/notes/${encodeURIComponent(id)}/${status}`,
  )
  return getNoteFromResponse(response.data)
}

export const toggleFavourite = (id) => updateNoteStatus(id, 'favourite')
export const togglePin = (id) => updateNoteStatus(id, 'pin')
export const toggleArchive = (id) => updateNoteStatus(id, 'archive')

export async function restoreNote(id) {
  if (!isValidNoteId(id)) {
    throw new Error('A valid note ID is required.')
  }

  const response = await api.patch(`/notes/${encodeURIComponent(id)}/restore`)
  return getNoteFromResponse(response.data)
}

export async function permanentlyDeleteNote(id, trashToken) {
  if (!isValidNoteId(id)) {
    throw new Error('A valid note ID is required.')
  }
  if (!isValidTrashToken(trashToken)) {
    throw new Error('A valid trash token is required for permanent deletion.')
  }

  const { data } = await api.delete(
    `/notes/${encodeURIComponent(id)}/permanent`,
    { data: { trash_token: trashToken } },
  )
  if (
    !data
    || data.success !== true
    || data.operation !== 'permanently_deleted'
  ) {
    throw new Error('The Notes API returned an unexpected permanent deletion response.')
  }
}
