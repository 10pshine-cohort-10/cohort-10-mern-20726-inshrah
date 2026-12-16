import { useEffect, useRef, useState } from 'react'

function NoteEditor({ note, onClose, onSave }) {
  const dialogRef = useRef(null)
  const [title, setTitle] = useState(note?.title || '')
  const [content, setContent] = useState(note?.content || '')
  const [titleError, setTitleError] = useState('')
  const [apiError, setApiError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const normalizedTitle = title.trim()
    if (!normalizedTitle) {
      setTitleError('Give your note a title before saving.')
      return
    }
    if (normalizedTitle.length > 255) {
      setTitleError('Titles can be up to 255 characters.')
      return
    }

    setTitleError('')
    setApiError('')
    setIsSaving(true)
    try {
      await onSave({ title: normalizedTitle, content })
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
          error.message ||
          'Your note could not be saved. Please try again.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  function handleCancel(event) {
    event.preventDefault()
    if (!isSaving) onClose()
  }

  return (
    <dialog
      aria-labelledby="note-editor-title"
      className="app-dialog note-editor"
      onCancel={handleCancel}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose()
      }}
      ref={dialogRef}
    >
      <div className="dialog-heading">
        <div>
          <p className="eyebrow">{note ? 'REFINE YOUR THOUGHT' : 'CAPTURE AN IDEA'}</p>
          <h2 id="note-editor-title">{note ? 'Edit note' : 'New note'}</h2>
        </div>
        <button
          aria-label="Close note editor"
          className="dialog-close"
          disabled={isSaving}
          onClick={onClose}
          type="button"
        >
          ×
        </button>
      </div>

      <form className="note-editor-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="note-title">Title</label>
          <input
            autoFocus
            aria-describedby={titleError ? 'note-title-error' : 'note-title-count'}
            aria-invalid={Boolean(titleError)}
            className={titleError ? 'has-error' : ''}
            id="note-title"
            maxLength={255}
            onChange={(event) => {
              setTitle(event.target.value)
              setTitleError('')
            }}
            placeholder="Give this note a name"
            required
            value={title}
          />
          {titleError ? (
            <span className="field-error" id="note-title-error">
              {titleError}
            </span>
          ) : (
            <span className="character-count" id="note-title-count">
              {title.length}/255
            </span>
          )}
        </div>

        <div className="field content-field">
          <label htmlFor="note-content">Content <span>(optional)</span></label>
          <textarea
            id="note-content"
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write down what’s on your mind..."
            rows={8}
            value={content}
          />
        </div>

        {apiError && (
          <div className="api-error" role="alert">
            <span aria-hidden="true" className="alert-icon">!</span>
            {apiError}
          </div>
        )}

        <div className="dialog-actions">
          <button
            className="button-secondary"
            disabled={isSaving}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button className="button-primary" disabled={isSaving} type="submit">
            {isSaving ? 'Saving…' : note ? 'Save changes' : 'Create note'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default NoteEditor
