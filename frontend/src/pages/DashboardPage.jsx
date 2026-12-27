import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import CategoryManager from '../components/CategoryManager.jsx'
import AccountSettings from '../components/AccountSettings.jsx'
import NoteCard from '../components/NoteCard.jsx'
import NoteEditor from '../components/NoteEditor.jsx'
import Sidebar from '../components/Sidebar.jsx'
import {
  createNote,
  getNote,
  getNotes,
  getTrashNotes,
  permanentlyDeleteNote,
  restoreNote,
  trashNote,
  toggleArchive,
  toggleFavourite,
  togglePin,
  updateNote,
} from '../services/notesService.js'
import { getCategories } from '../services/categoryService.js'

function getStoredUser() {
  const savedUser = window.localStorage.getItem('notes-auth-user')
  if (!savedUser) return { name: '', email: '' }

  try {
    const user = JSON.parse(savedUser)
    return {
      name: typeof user.name === 'string' ? user.name : '',
      email: typeof user.email === 'string' ? user.email : '',
    }
  } catch {
    return { name: '', email: '' }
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
  const [user, setUser] = useState(getStoredUser)
  const [notes, setNotes] = useState([])
  const [trashNotes, setTrashNotes] = useState([])
  const [categories, setCategories] = useState([])
  const [categoriesError, setCategoriesError] = useState('')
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
  const [busyNoteId, setBusyNoteId] = useState(null)
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false)
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false)
  const [noteToPermanentlyDelete, setNoteToPermanentlyDelete] = useState(null)
  const [permanentDeleteError, setPermanentDeleteError] = useState('')
  const [isPermanentlyDeleting, setIsPermanentlyDeleting] = useState(false)

  useEffect(() => {
    let isCurrent = true

    const loadRequest = activeView === 'trash' ? getTrashNotes() : getNotes()
    loadRequest
      .then((items) => {
        if (isCurrent) {
          if (activeView === 'trash') setTrashNotes(items)
          else setNotes(items)
        }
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
  }, [activeView, refreshKey])

  useEffect(() => {
    let isCurrent = true
    getCategories()
      .then((items) => {
        if (isCurrent) {
          setCategories(items)
          setCategoriesError('')
        }
      })
      .catch((error) => {
        if (isCurrent) setCategoriesError(getErrorMessage(error))
      })
    return () => {
      isCurrent = false
    }
  }, [])

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    let items = activeView === 'trash' ? trashNotes : notes

    if (activeView !== 'trash') {
      if (activeView === 'archived') {
        items = items.filter((note) => note.is_archived)
      } else {
        items = items.filter((note) => !note.is_archived)
        if (activeView === 'favourites') {
          items = items.filter((note) => note.is_favourite)
        } else if (activeView.startsWith('category:')) {
          const categoryId = activeView.slice('category:'.length)
          items = items.filter((note) => String(note.category_id) === categoryId)
        }
      }
    }

    if (query) {
      items = items.filter((note) =>
        `${note.title || ''}\n${note.content || ''}`
          .toLocaleLowerCase()
          .includes(query),
      )
    }

    if (activeView === 'dashboard') {
      items = [...items]
        .sort((first, second) => {
          const pinnedOrder =
            Number(Boolean(second.is_pinned)) - Number(Boolean(first.is_pinned))
          if (pinnedOrder !== 0) return pinnedOrder

          const firstDate = new Date(first.updated_at || first.created_at || 0)
          const secondDate = new Date(second.updated_at || second.created_at || 0)
          return secondDate - firstDate
        })

      if (!query) items = items.slice(0, 6)
    }

    return items
  }, [activeView, notes, search, trashNotes])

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

  function handleNavigate(view) {
    if (view === activeView) return
    setIsLoading(true)
    setLoadError('')
    setActiveView(view)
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

  function updateNoteInState(updatedNote) {
    setNotes((current) =>
      current.map((note) =>
        String(note.id) === String(updatedNote.id) ? updatedNote : note,
      ),
    )
    setTrashNotes((current) =>
      current.map((note) =>
        String(note.id) === String(updatedNote.id) ? updatedNote : note,
      ),
    )
  }

  async function handleNoteStatus(note, action) {
    const statusActions = {
      favourite: toggleFavourite,
      pin: togglePin,
      archive: toggleArchive,
    }
    setBusyNoteId(note.id)
    setLoadError('')
    try {
      const updatedNote = await statusActions[action](note.id)
      updateNoteInState(updatedNote)
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setBusyNoteId(null)
    }
  }

  async function handleRestore(note) {
    setBusyNoteId(note.id)
    setLoadError('')
    try {
      const restoredNote = await restoreNote(note.id)
      setTrashNotes((current) =>
        current.filter((item) => String(item.id) !== String(note.id)),
      )
      setNotes((current) => [
        restoredNote,
        ...current.filter((item) => String(item.id) !== String(note.id)),
      ])
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setBusyNoteId(null)
    }
  }

  async function handlePermanentDelete() {
    setIsPermanentlyDeleting(true)
    setPermanentDeleteError('')
    try {
      await permanentlyDeleteNote(
        noteToPermanentlyDelete.id,
        noteToPermanentlyDelete.trash_token,
      )
      setTrashNotes((current) =>
        current.filter(
          (note) => String(note.id) !== String(noteToPermanentlyDelete.id),
        ),
      )
      setNotes((current) =>
        current.filter(
          (note) => String(note.id) !== String(noteToPermanentlyDelete.id),
        ),
      )
      setNoteToPermanentlyDelete(null)
    } catch (error) {
      setPermanentDeleteError(getErrorMessage(error))
    } finally {
      setIsPermanentlyDeleting(false)
    }
  }

  function handleCategoryChanged(change) {
    if (change.type === 'create') {
      setCategories((current) => [...current, change.category])
    } else if (change.type === 'update') {
      setCategories((current) =>
        current.map((category) =>
          String(category.id) === String(change.category.id)
            ? change.category
            : category,
        ),
      )
    } else if (change.type === 'delete') {
      setCategories((current) =>
        current.filter((category) => String(category.id) !== String(change.category.id)),
      )
      setNotes((current) =>
        current.map((note) =>
          String(note.category_id) === String(change.category.id)
            ? { ...note, category_id: null }
            : note,
        ),
      )
      setTrashNotes((current) =>
        current.map((note) =>
          String(note.category_id) === String(change.category.id)
            ? { ...note, category_id: null }
            : note,
        ),
      )
      if (activeView === `category:${change.category.id}`) handleNavigate('all')
    }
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
      await trashNote(noteToDelete.id)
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
  const dashboardNoteCount = notes.filter((note) => !note.is_archived).length
  const categoryView = activeView.startsWith('category:')
    ? categories.find((category) =>
        String(category.id) === activeView.slice('category:'.length),
      )
    : null
  const heading = search.trim()
    ? 'Search results'
    : activeView === 'all'
      ? 'All notes'
      : activeView === 'favourites'
        ? 'Favourites'
        : activeView === 'archived'
          ? 'Archive'
          : activeView === 'trash'
            ? 'Trash'
            : categoryView?.name || 'Your recent notes'

  return (
    <div className="dashboard-layout">
      <Sidebar
        activeView={activeView}
        categories={categories}
        onCreateNote={() => openEditor()}
        onManageCategories={() => setIsCategoryManagerOpen(true)}
        onNavigate={handleNavigate}
        onOpenSettings={() => setIsAccountSettingsOpen(true)}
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
                {(activeView === 'dashboard' && !search.trim()
                  ? dashboardNoteCount
                  : visibleNotes.length)}{' '}
                {(activeView === 'dashboard' && !search.trim()
                  ? dashboardNoteCount
                  : visibleNotes.length) === 1 ? 'note' : 'notes'}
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

          {categoriesError && (
            <div className="api-error" role="alert">
              Categories could not be loaded: {categoriesError}
            </div>
          )}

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
                  categoryName={categories.find((category) =>
                    String(category.id) === String(note.category_id),
                  )?.name}
                  isLoading={
                    String(loadingNoteId) === String(note.id)
                    || String(busyNoteId) === String(note.id)
                  }
                  isTrashed={activeView === 'trash'}
                  key={note.id}
                  note={note}
                  onDelete={requestDelete}
                  onEdit={openEditor}
                  onPermanentlyDelete={(trashedNote) => {
                    setPermanentDeleteError('')
                    setNoteToPermanentlyDelete(trashedNote)
                  }}
                  onRestore={handleRestore}
                  onToggleArchive={(item) => handleNoteStatus(item, 'archive')}
                  onToggleFavourite={(item) => handleNoteStatus(item, 'favourite')}
                  onTogglePin={(item) => handleNoteStatus(item, 'pin')}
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
          ) : visibleNotes.length === 0 ? (
            <div className="notes-status empty-state">
              <span aria-hidden="true" className="empty-note-icon">✎</span>
              <h3>
                {activeView === 'trash'
                  ? 'Your trash is empty.'
                  : activeView === 'favourites'
                    ? 'No favourite notes yet.'
                    : activeView === 'archived'
                      ? 'Nothing in your archive.'
                      : 'Your page is still blank.'}
              </h3>
              <p>
                {activeView === 'trash'
                  ? 'Notes you move to trash will appear here.'
                  : activeView === 'favourites'
                    ? 'Mark a note as a favourite to find it quickly.'
                    : activeView === 'archived'
                      ? 'Archived notes will be kept here until you unarchive them.'
                      : 'Start with a thought, a reminder, or anything worth keeping.'}
              </p>
              {!['trash', 'favourites', 'archived'].includes(activeView) && (
                <button
                  className="button-primary"
                  onClick={() => openEditor()}
                  type="button"
                >
                  <span aria-hidden="true">+</span>
                  Create your first note
                </button>
              )}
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
            dashboardNoteCount > 6 && (
              <button
                className="view-all-button"
                onClick={() => setActiveView('all')}
                type="button"
              >
                View all {dashboardNoteCount} notes
                <span aria-hidden="true">→</span>
              </button>
            )}
        </section>
      </main>

      {isEditorOpen && (
        <NoteEditor
          categories={categories}
          key={editingNote?.id || 'new-note'}
          note={editingNote}
          onClose={closeEditor}
          onSave={handleSaveNote}
        />
      )}

      {noteToDelete && (
        <ConfirmDialog
          error={deleteError}
          isPermanent={false}
          isDeleting={isDeleting}
          note={noteToDelete}
          onCancel={() => {
            if (!isDeleting) setNoteToDelete(null)
          }}
          onConfirm={handleDeleteNote}
        />
      )}
      {noteToPermanentlyDelete && (
        <ConfirmDialog
          error={permanentDeleteError}
          isPermanent
          isDeleting={isPermanentlyDeleting}
          note={noteToPermanentlyDelete}
          onCancel={() => {
            if (!isPermanentlyDeleting) setNoteToPermanentlyDelete(null)
          }}
          onConfirm={handlePermanentDelete}
        />
      )}
      {isCategoryManagerOpen && (
        <CategoryManager
          categories={categories}
          onChanged={handleCategoryChanged}
          onClose={() => setIsCategoryManagerOpen(false)}
        />
      )}
      {isAccountSettingsOpen && (
        <AccountSettings
          onClose={() => setIsAccountSettingsOpen(false)}
          onPasswordChanged={handleSignOut}
          onProfileUpdated={(updatedUser) => {
            setUser(updatedUser)
            window.localStorage.setItem('notes-auth-user', JSON.stringify(updatedUser))
          }}
          user={user}
        />
      )}
    </div>
  )
}

export default DashboardPage
