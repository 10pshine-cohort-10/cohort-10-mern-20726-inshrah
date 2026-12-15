import { useEffect, useRef } from 'react'

function ConfirmDialog({ note, error, isDeleting, onCancel, onConfirm }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  function handleCancel(event) {
    event.preventDefault()
    if (!isDeleting) onCancel()
  }

  return (
    <dialog
      aria-labelledby="delete-dialog-title"
      className="app-dialog confirm-dialog"
      onCancel={handleCancel}
      ref={dialogRef}
    >
      <span aria-hidden="true" className="delete-warning-icon">
        !
      </span>
      <h2 id="delete-dialog-title">Delete this note?</h2>
      <p>
        <strong>{note.title}</strong> will be permanently removed. This can’t be
        undone.
      </p>
      {error && (
        <div className="api-error" role="alert">
          <span aria-hidden="true" className="alert-icon">!</span>
          {error}
        </div>
      )}
      <div className="dialog-actions">
        <button
          className="button-secondary"
          disabled={isDeleting}
          onClick={onCancel}
          type="button"
        >
          Keep note
        </button>
        <button
          className="button-danger"
          disabled={isDeleting}
          onClick={onConfirm}
          type="button"
        >
          {isDeleting ? 'Deleting…' : 'Delete note'}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
