import {
  createCategory,
  deleteCategory,
  getCategories,
  renameCategory,
} from '../services/categoryService'
import {
  getTrashNotes,
  permanentlyDeleteNote,
  restoreNote,
  trashNote,
  toggleArchive,
  toggleFavourite,
  togglePin,
} from '../services/notesService'
import { changePassword, updateProfile } from '../services/userService'
import api from '../services/api'

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}))

describe('feature API services', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('uses the categories endpoints for category management', async () => {
    const category = { id: 8, name: 'Ideas' }
    api.get.mockResolvedValue({
      data: { success: true, count: 1, categories: [category] },
    })
    api.post.mockResolvedValue({ data: { success: true, category } })
    api.put.mockResolvedValue({ data: { success: true, category } })
    api.delete.mockResolvedValue({ data: { success: true } })

    await expect(getCategories()).resolves.toEqual([category])
    await expect(createCategory('Ideas')).resolves.toEqual(category)
    await expect(renameCategory(8, 'Ideas')).resolves.toEqual(category)
    await expect(deleteCategory(8)).resolves.toBeUndefined()

    expect(api.get).toHaveBeenCalledWith('/categories')
    expect(api.post).toHaveBeenCalledWith('/categories', { name: 'Ideas' })
    expect(api.put).toHaveBeenCalledWith('/categories/8', { name: 'Ideas' })
    expect(api.delete).toHaveBeenCalledWith('/categories/8')
  })

  test('rejects category list entries without a usable name', async () => {
    api.get.mockResolvedValue({
      data: {
        success: true,
        count: 1,
        categories: [{ id: 8, category_name: 'Ideas' }],
      },
    })

    await expect(getCategories()).rejects.toThrow(
      'The Notes API returned an unexpected categories response.',
    )
  })

  test('uses note lifecycle and status endpoints', async () => {
    const trashToken = 'a1b2c3d4-e5f6-4789-8abc-def012345678'
    const note = {
      id: 5,
      title: 'A note',
      content: '',
      trash_token: trashToken,
      is_favourite: true,
      is_pinned: true,
      is_archived: true,
    }
    api.get.mockResolvedValue({
      data: { success: true, count: 1, notes: [note] },
    })
    api.post.mockResolvedValue({
      data: { success: true, operation: 'trashed', note },
    })
    api.patch.mockResolvedValue({ data: { success: true, note } })
    api.delete.mockResolvedValue({
      data: { success: true, operation: 'permanently_deleted' },
    })

    await expect(getTrashNotes()).resolves.toEqual([note])
    await expect(trashNote(5)).resolves.toBeUndefined()
    await expect(toggleFavourite(5)).resolves.toEqual(note)
    await expect(togglePin(5)).resolves.toEqual(note)
    await expect(toggleArchive(5)).resolves.toEqual(note)
    await expect(restoreNote(5)).resolves.toEqual(note)
    await expect(permanentlyDeleteNote(5, trashToken)).resolves.toBeUndefined()

    expect(api.get).toHaveBeenCalledWith('/notes/trash')
    expect(api.post).toHaveBeenCalledWith('/notes/5/trash')
    expect(api.patch).toHaveBeenNthCalledWith(1, '/notes/5/favourite')
    expect(api.patch).toHaveBeenNthCalledWith(2, '/notes/5/pin')
    expect(api.patch).toHaveBeenNthCalledWith(3, '/notes/5/archive')
    expect(api.patch).toHaveBeenNthCalledWith(4, '/notes/5/restore')
    expect(api.delete).toHaveBeenCalledWith('/notes/5/permanent', {
      data: { trash_token: trashToken },
    })
  })

  test('does not accept a successful response that represents permanent deletion as trash', async () => {
    api.post.mockResolvedValue({
      data: { success: true, operation: 'permanently_deleted' },
    })

    await expect(trashNote(5)).rejects.toThrow(
      'The Notes API returned an unexpected trash response.',
    )
    expect(api.post).toHaveBeenCalledWith('/notes/5/trash')
  })

  test('sends profile and password changes to authenticated user endpoints', async () => {
    const user = { name: 'Alex', email: 'alex@example.com' }
    api.patch
      .mockResolvedValueOnce({ data: { success: true, user } })
      .mockResolvedValueOnce({ data: { success: true } })

    await expect(updateProfile('Alex')).resolves.toEqual(user)
    await expect(changePassword({
      currentPassword: 'current-pass',
      newPassword: 'new-password',
      confirmNewPassword: 'new-password',
    })).resolves.toBeUndefined()

    expect(api.patch).toHaveBeenNthCalledWith(1, '/users/profile', { name: 'Alex' })
    expect(api.patch).toHaveBeenNthCalledWith(2, '/users/password', {
      currentPassword: 'current-pass',
      newPassword: 'new-password',
      confirmNewPassword: 'new-password',
    })
  })
})
