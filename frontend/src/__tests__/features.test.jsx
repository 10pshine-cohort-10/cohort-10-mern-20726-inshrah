import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AccountSettings from '../components/AccountSettings'
import CategoryManager from '../components/CategoryManager'
import NoteCard from '../components/NoteCard'
import NoteEditor from '../components/NoteEditor'
import {
  createCategory,
  deleteCategory,
  renameCategory,
} from '../services/categoryService'
import { changePassword, updateProfile } from '../services/userService'

jest.mock('../services/categoryService', () => ({
  createCategory: jest.fn(),
  deleteCategory: jest.fn(),
  renameCategory: jest.fn(),
}))

jest.mock('../services/userService', () => ({
  changePassword: jest.fn(),
  updateProfile: jest.fn(),
}))

describe('note feature actions', () => {
  test('assigns a category on creation and clears it on update', async () => {
    const user = userEvent.setup()
    const onSave = jest.fn().mockResolvedValue({})
    const categories = [{ id: 4, name: 'Work' }]

    const { rerender } = render(
      <NoteEditor categories={categories} onClose={jest.fn()} onSave={onSave} />,
    )
    expect(screen.getByRole('option', { name: 'Work' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Title'), 'Meeting notes')
    await user.selectOptions(screen.getByLabelText('Category (optional)'), '4')
    await user.click(screen.getByRole('button', { name: 'Create note' }))
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        title: 'Meeting notes',
        content: '',
        category_id: 4,
      })
    })

    onSave.mockClear()
    rerender(
      <NoteEditor
        categories={categories}
        note={{ id: 2, title: 'Meeting notes', content: '', category_id: 4 }}
        onClose={jest.fn()}
        onSave={onSave}
      />,
    )
    await user.selectOptions(screen.getByLabelText('Category (optional)'), '')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        title: 'Meeting notes',
        content: '',
        category_id: null,
      })
    })
  })

  test('changes an existing note from one category to another', async () => {
    const user = userEvent.setup()
    const onSave = jest.fn().mockResolvedValue({})

    render(
      <NoteEditor
        categories={[
          { id: 4, name: 'Work' },
          { id: 5, name: 'Personal' },
        ]}
        note={{ id: 12, title: 'Meeting notes', content: '', category_id: 4 }}
        onClose={jest.fn()}
        onSave={onSave}
      />,
    )

    await user.selectOptions(screen.getByLabelText('Category (optional)'), '5')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        title: 'Meeting notes',
        content: '',
        category_id: 5,
      })
    })
  })

  test('exposes favourite, pin, archive, restore, and permanent-delete actions', async () => {
    const user = userEvent.setup()
    const callbacks = {
      onToggleFavourite: jest.fn(),
      onTogglePin: jest.fn(),
      onToggleArchive: jest.fn(),
      onRestore: jest.fn(),
      onPermanentlyDelete: jest.fn(),
    }
    const note = { id: 1, title: 'Ideas', content: '' }

    const { rerender } = render(
      <NoteCard note={note} onEdit={jest.fn()} onDelete={jest.fn()} {...callbacks} />,
    )

    await user.click(screen.getByRole('button', { name: 'Add to favourites: Ideas' }))
    await user.click(screen.getByRole('button', { name: 'Pin Ideas' }))
    await user.click(screen.getByRole('button', { name: 'Archive Ideas' }))

    expect(callbacks.onToggleFavourite).toHaveBeenCalledWith(note)
    expect(callbacks.onTogglePin).toHaveBeenCalledWith(note)
    expect(callbacks.onToggleArchive).toHaveBeenCalledWith(note)

    rerender(
      <NoteCard
        isTrashed
        note={note}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
        {...callbacks}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Restore Ideas' }))
    await user.click(screen.getByRole('button', { name: 'Permanently delete Ideas' }))

    expect(callbacks.onRestore).toHaveBeenCalledWith(note)
    expect(callbacks.onPermanentlyDelete).toHaveBeenCalledWith(note)
  })
})

describe('category management', () => {
  beforeEach(() => jest.clearAllMocks())

  test('creates, renames, and deletes user categories', async () => {
    const user = userEvent.setup()
    const onChanged = jest.fn()
    const initialCategory = { id: 1, name: 'Ideas' }
    const renamedCategory = { id: 1, name: 'Projects' }
    createCategory.mockResolvedValue({ id: 2, name: 'Reading' })
    renameCategory.mockResolvedValue(renamedCategory)
    deleteCategory.mockResolvedValue(undefined)

    render(
      <CategoryManager
        categories={[initialCategory]}
        onChanged={onChanged}
        onClose={jest.fn()}
      />,
    )

    await user.type(screen.getByLabelText('New category name'), 'Reading')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Category created.')
    expect(onChanged).toHaveBeenCalledWith({
      type: 'create',
      category: { id: 2, name: 'Reading' },
    })

    await user.click(screen.getByRole('button', { name: 'Rename' }))
    const renameInput = screen.getByLabelText('Rename Ideas')
    await user.clear(renameInput)
    await user.type(renameInput, 'Projects')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => {
      expect(renameCategory).toHaveBeenCalledWith(1, 'Projects')
    })
    expect(onChanged).toHaveBeenCalledWith({
      type: 'update',
      category: renamedCategory,
    })

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await waitFor(() => expect(deleteCategory).toHaveBeenCalledWith(1))
    expect(onChanged).toHaveBeenCalledWith({
      type: 'delete',
      category: initialCategory,
    })
  })
})

describe('account settings', () => {
  beforeEach(() => jest.clearAllMocks())

  test('updates the profile name and submits password changes', async () => {
    const user = userEvent.setup()
    const onProfileUpdated = jest.fn()
    const onPasswordChanged = jest.fn()
    updateProfile.mockResolvedValue({
      name: 'Alex Rivers',
      email: 'alex@example.com',
    })
    changePassword.mockResolvedValue(undefined)

    render(
      <AccountSettings
        onClose={jest.fn()}
        onPasswordChanged={onPasswordChanged}
        onProfileUpdated={onProfileUpdated}
        user={{ name: 'Alex', email: 'alex@example.com' }}
      />,
    )

    const nameInput = screen.getByLabelText('Name')
    await user.clear(nameInput)
    await user.type(nameInput, ' Alex Rivers ')
    await user.click(screen.getByRole('button', { name: 'Save profile' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Your profile has been updated.')
    expect(updateProfile).toHaveBeenCalledWith('Alex Rivers')
    expect(onProfileUpdated).toHaveBeenCalledWith({
      name: 'Alex Rivers',
      email: 'alex@example.com',
    })

    await user.type(screen.getByLabelText('Current password'), 'current-password')
    await user.type(screen.getByLabelText('New password'), 'new-password')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    await waitFor(() => {
      expect(changePassword).toHaveBeenCalledWith({
        currentPassword: 'current-password',
        newPassword: 'new-password',
        confirmNewPassword: 'new-password',
      })
    })
    expect(onPasswordChanged).toHaveBeenCalled()
  })

  test('rejects mismatched password confirmation before making a request', async () => {
    const user = userEvent.setup()
    render(
      <AccountSettings
        onClose={jest.fn()}
        onPasswordChanged={jest.fn()}
        onProfileUpdated={jest.fn()}
        user={{ name: 'Alex', email: 'alex@example.com' }}
      />,
    )

    await user.type(screen.getByLabelText('Current password'), 'current-password')
    await user.type(screen.getByLabelText('New password'), 'new-password')
    await user.type(screen.getByLabelText('Confirm new password'), 'different-password')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'New password and confirmation do not match.',
    )
    expect(changePassword).not.toHaveBeenCalled()
  })

  test('shows profile and password API errors without reporting success', async () => {
    const user = userEvent.setup()
    const onPasswordChanged = jest.fn()
    updateProfile.mockRejectedValue({
      response: { data: { message: 'Profile update failed.' } },
    })
    changePassword.mockRejectedValue({
      response: { data: { message: 'Password update failed.' } },
    })

    render(
      <AccountSettings
        onClose={jest.fn()}
        onPasswordChanged={onPasswordChanged}
        onProfileUpdated={jest.fn()}
        user={{ name: 'Alex', email: 'alex@example.com' }}
      />,
    )

    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Alex Rivers')
    await user.click(screen.getByRole('button', { name: 'Save profile' }))
    expect(await screen.findByText('Profile update failed.')).toHaveAttribute('role', 'alert')
    expect(screen.queryByText('Your profile has been updated.')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Current password'), 'current-password')
    await user.type(screen.getByLabelText('New password'), 'new-password')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByText('Password update failed.')).toHaveAttribute('role', 'alert')
    expect(onPasswordChanged).not.toHaveBeenCalled()
  })

  test('rejects an empty profile name before making a request', async () => {
    const user = userEvent.setup()
    render(
      <AccountSettings
        onClose={jest.fn()}
        onPasswordChanged={jest.fn()}
        onProfileUpdated={jest.fn()}
        user={{ name: 'Alex', email: 'alex@example.com' }}
      />,
    )

    await user.clear(screen.getByLabelText('Name'))
    await user.click(screen.getByRole('button', { name: 'Save profile' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Name must be between 1 and 100 characters.',
    )
    expect(updateProfile).not.toHaveBeenCalled()
  })
})
