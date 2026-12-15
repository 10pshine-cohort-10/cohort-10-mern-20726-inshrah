import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import NoteCard from '../components/NoteCard.jsx'
import NoteEditor from '../components/NoteEditor.jsx'
import Sidebar from '../components/Sidebar.jsx'
import {
  createNote,
  deleteNote,
  getNote,
  getNotes,
  updateNote,
} from '../services/notesService.js'

function getStoredUser() {
  const savedUser = window.localStorage.getItem('notes-auth-user')
  if (!savedUser) return {}

  try {
    const user = JSON.parse(savedUser)
    return {
      name: typeof user.name === 'string' ? user.name : '',
      email: typeof user.email === 'string' ? user.email : '',
    }
  } catch {
    return {}
  }
}

function getErrorMessage(error) {
  if (typeof error.response?.data?.message === 'string') {
    return error.response.data.message
  }
  if (error.code === 'ERR_NETWORK') {
    return 'Could not connect to the Notes API. Check that the backend is running.'
  }
  return error.message || 'Something went wrong. Please try again.'
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function DashboardPage() {
  const navigate = useNavigate()
  const token = window.localStorage.getItem('notes-auth-token')
  const [user] = useState(getStoredUser)
  const [notes, setNotes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeView, setActiveView] = useState('dashboard')
  const [search, setSearch] = useState('')
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [loadingNoteId, setLoadingNoteId] = useState(null)
  const [editorLoadError, setEditorLoadError] = useState('')
  const [noteToDelete, setNoteToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    let isCurrent = true

    getNotes()
      .then((items) => {
        if (isCurrent) setNotes(items)
      })
      .catch((error) => {
        if (isCurrent) setLoadError(getErrorMessage(error))
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [refreshKey])

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    let items = notes

    if (query) {
      items = notes.filter((note) =>
        `${note.title || ''}\n${note.content || ''}`
          .toLocaleLowerCase()
          .includes(query),
      )
    } else if (activeView === 'dashboard') {
      items = [...notes]
        .sort((first, second) => {
          const firstDate = new Date(first.updated_at || first.created_at || 0)
          const secondDate = new Date(second.updated_at || second.created_at || 0)
          return secondDate - firstDate
        })
        .slice(0, 6)
    }

    return items
  }, [activeView, notes, search])

  if (!token) return <Navigate to="/login" replace />

  async function openEditor(note = null) {
    setEditorLoadError('')
    if (!note) {
      setEditingNote(null)
      setIsEditorOpen(true)
      return
    }

    setLoadingNoteId(note.id)
    try {
      setEditingNote(await getNote(note.id))
      setIsEditorOpen(true)
    } catch (error) {
      setEditorLoadError(getErrorMessage(error))
    } finally {
      setLoadingNoteId(null)
    }
  }

  function closeEditor() {
    setIsEditorOpen(false)
    setEditingNote(null)
  }

  async function handleSaveNote(payload) {
    const savedNote = editingNote
      ? await updateNote(editingNote.id, payload)
      : await createNote(payload)

    setNotes((current) =>
      editingNote
        ? current.map((note) =>
            String(note.id) === String(savedNote.id) ? savedNote : note,
          )
        : [savedNote, ...current],
    )
    closeEditor()
  }

  function requestDelete(note) {
    setDeleteError('')
    setNoteToDelete(note)
  }

  function retryLoadNotes() {
    setLoadError('')
    setIsLoading(true)
    setRefreshKey((key) => key + 1)
  }

  async function handleDeleteNote() {
    setIsDeleting(true)
    setDeleteError('')
    try {
      await deleteNote(noteToDelete.id)
      setNotes((current) =>
        current.filter(
          (note) => String(note.id) !== String(noteToDelete.id),
        ),
      )
      setNoteToDelete(null)
    } catch (error) {
      setDeleteError(getErrorMessage(error))
    } finally {
      setIsDeleting(false)
    }
  }

  function handleSignOut() {
    window.localStorage.removeItem('notes-auth-token')
    window.localStorage.removeItem('notes-auth-user')
    navigate('/login', { replace: true })
  }

  const firstName = user.name.trim().split(/\s+/)[0] || 'there'
  const heading = search.trim()
    ? 'Search results'
    : activeView === 'all'
      ? 'All notes'
      : 'Your recent notes'

  return (
    <div className="dashboard-layout">
      <Sidebar
        activeView={activeView}
        onCreateNote={() => openEditor()}
        onNavigate={setActiveView}
        onSignOut={handleSignOut}
        user={user}
      />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-welcome">
            <p className="dashboard-greeting">
              {getGreeting()}, {firstName}
            </p>
            <h1>Your thoughts, organized.</h1>
            <p className="dashboard-subtitle">
              A little space for everything on your mind.
            </p>
          </div>
          <button
            className="button-primary header-create"
            onClick={() => openEditor()}
            type="button"
          >
            <span aria-hidden="true">+</span>
            New note
          </button>
        </header>

        <section aria-label="Your notes" className="notes-section">
          <div className="notes-toolbar">
            <div className="notes-list-heading">
              <h2>{heading}</h2>
              <span className="notes-count">
                {notes.length} {notes.length === 1 ? 'note' : 'notes'}
              </span>
            </div>
            <label className="search-field">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>
              <input
                aria-label="Search notes"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search your notes"
                type="search"
                value={search}
              />
              {search && (
                <button
                  aria-label="Clear search"
                  className="search-clear"
                  onClick={() => setSearch('')}
                  type="button"
                >
                  ×
                </button>
              )}
            </label>
          </div>

          {editorLoadError && (
            <div className="api-error editor-load-error" role="alert">
              <span aria-hidden="true" className="alert-icon">!</span>
              <span>{editorLoadError}</span>
              <button
                aria-label="Dismiss error"
                className="search-clear"
                onClick={() => setEditorLoadError('')}
                type="button"
              >
                ×
              </button>
            </div>
          )}

          {isLoading ? (
            <div aria-live="polite" className="notes-status">
              <span aria-hidden="true" className="loading-spinner" />
              <p>Gathering your notes…</p>
            </div>
          ) : loadError ? (
            <div className="notes-status notes-error" role="alert">
              <span aria-hidden="true" className="status-icon">!</span>
              <h3>We couldn’t load your notes.</h3>
              <p>{loadError}</p>
              <button
                className="button-secondary"
                onClick={retryLoadNotes}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : visibleNotes.length > 0 ? (
            <div className="notes-grid">
              {visibleNotes.map((note) => (
                <NoteCard
                  isLoading={String(loadingNoteId) === String(note.id)}
                  key={note.id}
                  note={note}
                  onDelete={requestDelete}
                  onEdit={openEditor}
                />
              ))}
            </div>
          ) : search.trim() ? (
            <div className="notes-status empty-state">
              <span aria-hidden="true" className="empty-note-icon">⌕</span>
              <h3>No notes found</h3>
              <p>Try a different search, or create a note with that idea.</p>
              <button
                className="button-secondary"
                onClick={() => setSearch('')}
                type="button"
              >
                Clear search
              </button>
            </div>
          ) : notes.length === 0 ? (
            <div className="notes-status empty-state">
              <span aria-hidden="true" className="empty-note-icon">✎</span>
              <h3>Your page is still blank.</h3>
              <p>Start with a thought, a reminder, or anything worth keeping.</p>
              <button
                className="button-primary"
                onClick={() => openEditor()}
                type="button"
              >
                <span aria-hidden="true">+</span>
                Create your first note
              </button>
            </div>
          ) : (
            <div className="notes-status empty-state">
              <span aria-hidden="true" className="empty-note-icon">✦</span>
              <h3>You’re all caught up.</h3>
              <p>There are no recent notes to show right now.</p>
              <button
                className="button-secondary"
                onClick={() => setActiveView('all')}
                type="button"
              >
                View all notes
              </button>
            </div>
          )}

          {!isLoading &&
            !loadError &&
            activeView === 'dashboard' &&
            !search.trim() &&
            notes.length > 6 && (
              <button
                className="view-all-button"
                onClick={() => setActiveView('all')}
                type="button"
              >
                View all {notes.length} notes
                <span aria-hidden="true">→</span>
              </button>
            )}
        </section>
      </main>

      {isEditorOpen && (
        <NoteEditor
          key={editingNote?.id || 'new-note'}
          note={editingNote}
          onClose={closeEditor}
          onSave={handleSaveNote}
        />
      )}

      {noteToDelete && (
        <ConfirmDialog
          error={deleteError}
          isDeleting={isDeleting}
          note={noteToDelete}
          onCancel={() => {
            if (!isDeleting) setNoteToDelete(null)
          }}
          onConfirm={handleDeleteNote}
        />
      )}
    </div>
  )
}

export default DashboardPage
