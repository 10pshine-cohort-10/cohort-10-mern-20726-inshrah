import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import DashboardPage from '../pages/DashboardPage'
import {
  createNote,
  trashNote,
  getNotes,
  getTrashNotes,
  permanentlyDeleteNote,
  restoreNote,
  toggleFavourite,
  togglePin,
} from '../services/notesService'
import { getCategories } from '../services/categoryService'

function CurrentPath() {
  const location = useLocation()
  return <span data-testid="current-path">{location.pathname}</span>
}

jest.mock('../services/notesService', () => ({
  createNote: jest.fn(),
  trashNote: jest.fn(),
  getNote: jest.fn(),
  getNotes: jest.fn(),
  getTrashNotes: jest.fn(),
  permanentlyDeleteNote: jest.fn(),
  restoreNote: jest.fn(),
  toggleArchive: jest.fn(),
  toggleFavourite: jest.fn(),
  togglePin: jest.fn(),
  updateNote: jest.fn(),
}))

jest.mock('../services/categoryService', () => ({
  getCategories: jest.fn(),
  createCategory: jest.fn(),
  renameCategory: jest.fn(),
  deleteCategory: jest.fn(),
}))

jest.mock('../services/userService', () => ({
  updateProfile: jest.fn(),
  changePassword: jest.fn(),
}))

describe('dashboard feature integration', () => {
  beforeEach(() => {
    localStorage.setItem('notes-auth-token', 'test-token')
    localStorage.setItem('notes-auth-user', JSON.stringify({
      name: 'Alex Rivers',
      email: 'alex@example.com',
    }))
    const note = {
      id: 1,
      title: 'Project thoughts',
      content: '',
      category_id: 4,
      is_favourite: false,
      is_pinned: false,
      is_archived: false,
    }
    const trashedNote = {
      id: 2,
      title: 'Old draft',
      content: '',
      category_id: null,
      is_favourite: false,
      is_pinned: false,
      is_archived: false,
      deleted_at: '2026-01-01T00:00:00.000Z',
      trash_token: 'a1b2c3d4-e5f6-4789-8abc-def012345678',
    }
    getNotes.mockResolvedValue([note])
    getTrashNotes.mockResolvedValue([trashedNote])
    getCategories.mockResolvedValue([{ id: 4, name: 'Work' }])
    toggleFavourite.mockImplementation(async () => {
      const favouriteNote = { ...note, is_favourite: true }
      getNotes.mockResolvedValue([favouriteNote])
      return favouriteNote
    })
    restoreNote.mockImplementation(async () => {
      const restoredNote = { ...trashedNote, deleted_at: null }
      getNotes.mockResolvedValue([
        { ...note, is_favourite: true },
        restoredNote,
      ])
      return restoredNote
    })
  })

  afterEach(() => {
    localStorage.clear()
  })

  test('filters categories/favourites and restores trashed notes', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Project thoughts')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add to favourites: Project thoughts' }))
    await waitFor(() => expect(toggleFavourite).toHaveBeenCalledWith(1))

    await user.click(screen.getByRole('button', { name: 'Favourites' }))
    expect(screen.getByText('Project thoughts')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Work' }))
    expect(screen.getByText('Project thoughts')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Trash' }))
    expect(await screen.findByText('Old draft')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Restore Old draft' }))
    await waitFor(() => expect(restoreNote).toHaveBeenCalledWith(2))
    expect(await screen.findByText('Your trash is empty.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'All notes' }))
    expect(await screen.findByText('Old draft')).toBeInTheDocument()
  })

  test('does not re-enter loading when clicking the already active view', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Project thoughts')).toBeInTheDocument()
    expect(getNotes).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Dashboard' }))

    expect(screen.queryByText('Gathering your notes…')).not.toBeInTheDocument()
    expect(getNotes).toHaveBeenCalledTimes(1)
  })

  test('moves a note to trash through the explicit trash action', async () => {
    const user = userEvent.setup()
    trashNote.mockResolvedValue(undefined)
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Project thoughts')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Move to trash: Project thoughts' }))
    await user.click(screen.getByRole('button', { name: 'Move to trash' }))

    await waitFor(() => expect(trashNote).toHaveBeenCalledWith(1))
    expect(screen.queryByRole('heading', { name: 'Project thoughts' })).not.toBeInTheDocument()
  })

  test('keeps a pinned note above a newly created unpinned note', async () => {
    const user = userEvent.setup()
    const note = {
      id: 11,
      title: 'Pinned note',
      content: '',
      is_favourite: false,
      is_pinned: false,
      is_archived: false,
      updated_at: '2026-12-19T10:00:00.000Z',
    }
    const pinnedNote = {
      ...note,
      is_pinned: true,
      updated_at: '2026-12-20T10:00:00.000Z',
    }
    const newNote = {
      id: 12,
      title: 'New unpinned note',
      content: '',
      is_favourite: false,
      is_pinned: false,
      is_archived: false,
      updated_at: '2026-12-20T11:00:00.000Z',
    }
    getNotes.mockResolvedValue([note])
    togglePin.mockResolvedValue(pinnedNote)
    createNote.mockResolvedValue(newNote)

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Pinned note' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pin Pinned note' }))
    await waitFor(() => expect(togglePin).toHaveBeenCalledWith(note.id))
    expect(screen.getByRole('button', { name: 'Unpin Pinned note' })).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'New note' })[0])
    await user.type(screen.getByLabelText('Title'), 'New unpinned note')
    await user.click(screen.getByRole('button', { name: 'Create note' }))
    await waitFor(() => expect(createNote).toHaveBeenCalled())

    const cardTitles = screen.getAllByRole('article').map((card) =>
      within(card).getByRole('heading').textContent,
    )
    expect(cardTitles).toEqual(['Pinned note', 'New unpinned note'])
  })

  test('shows permanent-delete API errors and keeps the trashed note visible', async () => {
    const user = userEvent.setup()
    permanentlyDeleteNote.mockRejectedValue({
      response: { data: { message: 'Permanent deletion failed.' } },
    })
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Trash' }))
    expect(await screen.findByText('Old draft')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Permanently delete Old draft' }))
    await user.click(screen.getByRole('button', { name: 'Delete note' }))

    expect(permanentlyDeleteNote).toHaveBeenCalledWith(
      2,
      'a1b2c3d4-e5f6-4789-8abc-def012345678',
    )
    expect(await screen.findByText('Permanent deletion failed.')).toHaveAttribute('role', 'alert')
    expect(screen.getByRole('heading', { name: 'Old draft' })).toBeInTheDocument()
  })

  test('opens account settings from the authenticated dashboard', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <DashboardPage />
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: 'Account settings' }))

    expect(screen.getByRole('heading', { name: 'Profile & security' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Alex Rivers')
    expect(screen.getByLabelText('Current password')).toBeInTheDocument()
  })

  test('logs out, clears the authenticated session, and navigates to login', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            element={
              <>
                <DashboardPage />
                <CurrentPath />
              </>
            }
            path="/dashboard"
          />
          <Route element={<CurrentPath />} path="/login" />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: 'Log out' }))

    expect(localStorage.getItem('notes-auth-token')).toBeNull()
    expect(localStorage.getItem('notes-auth-user')).toBeNull()
    expect(await screen.findByTestId('current-path')).toHaveTextContent('/login')
  })
})
