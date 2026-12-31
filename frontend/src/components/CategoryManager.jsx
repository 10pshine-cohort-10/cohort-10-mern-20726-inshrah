import { useEffect, useRef, useState } from 'react'
import {
  createCategory,
  deleteCategory,
  renameCategory,
} from '../services/categoryService.js'
import { getCategoryColor } from '../utils/categoryColor.js'

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Please try again.'
}

function CategoryManager({ categories, onClose, onChanged }) {
  const dialogRef = useRef(null)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  async function handleCreate(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const category = await createCategory(newName.trim())
      onChanged({ type: 'create', category })
      setNewName('')
      setSuccess('Category created.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function handleRename(event, category) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const updatedCategory = await renameCategory(category.id, editingName.trim())
      onChanged({ type: 'update', category: updatedCategory })
      setEditingId(null)
      setSuccess('Category renamed.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(category) {
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      await deleteCategory(category.id)
      onChanged({ type: 'delete', category })
      setPendingDelete(null)
      setSuccess(`“${category.name}” deleted. Its notes remain uncategorized.`)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      aria-labelledby="category-manager-title"
      className="app-dialog feature-dialog"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      ref={dialogRef}
    >
      <div className="dialog-heading">
        <div>
          <p className="eyebrow">KEEP THINGS ORGANIZED</p>
          <h2 id="category-manager-title">Categories</h2>
        </div>
        <button
          aria-label="Close categories"
          className="dialog-close"
          disabled={busy}
          onClick={onClose}
          type="button"
        >
          ×
        </button>
      </div>
      <div className="feature-dialog-content">
        <form className="inline-form" onSubmit={handleCreate}>
          <label className="sr-only" htmlFor="new-category-name">New category name</label>
          <input
            id="new-category-name"
            maxLength={100}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Create a category"
            value={newName}
          />
          <button className="button-primary" disabled={busy || !newName.trim()} type="submit">
            {busy ? 'Saving…' : 'Add'}
          </button>
        </form>

        {error && <div className="api-error" role="alert">{error}</div>}
        {success && <p className="success-message" role="status">{success}</p>}

        {categories.length === 0 ? (
          <div className="feature-empty">No categories yet. Add one above.</div>
        ) : (
          <ul className="category-manager-list">
            {categories.map((category) => (
              <li className={`category-manager-item category-tone-${getCategoryColor(category.id)}`} key={category.id}>
                {editingId === category.id ? (
                  <form
                    className="inline-form category-rename-form"
                    onSubmit={(event) => handleRename(event, category)}
                  >
                    <label className="sr-only" htmlFor={`rename-category-${category.id}`}>
                      Rename {category.name}
                    </label>
                    <input
                      id={`rename-category-${category.id}`}
                      maxLength={100}
                      onChange={(event) => setEditingName(event.target.value)}
                      value={editingName}
                    />
                    <button className="button-primary" disabled={busy || !editingName.trim()} type="submit">
                      Save
                    </button>
                    <button
                      className="button-secondary"
                      disabled={busy}
                      onClick={() => setEditingId(null)}
                      type="button"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="category-manager-name">{category.name}</span>
                    {pendingDelete === category.id ? (
                      <span className="category-delete-confirm">
                        Delete?
                        <button
                          className="text-button text-danger"
                          disabled={busy}
                          onClick={() => handleDelete(category)}
                          type="button"
                        >
                          Confirm
                        </button>
                        <button
                          className="text-button"
                          disabled={busy}
                          onClick={() => setPendingDelete(null)}
                          type="button"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <span className="category-manager-actions">
                        <button
                          className="text-button"
                          disabled={busy}
                          onClick={() => {
                            setEditingId(category.id)
                            setEditingName(category.name)
                          }}
                          type="button"
                        >
                          Rename
                        </button>
                        <button
                          className="text-button text-danger"
                          disabled={busy}
                          onClick={() => setPendingDelete(category.id)}
                          type="button"
                        >
                          Delete
                        </button>
                      </span>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  )
}

export default CategoryManager
