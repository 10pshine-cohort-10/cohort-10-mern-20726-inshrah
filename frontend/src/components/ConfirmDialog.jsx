import { useEffect, useRef } from 'react'

function ConfirmDialog({
  note,
  error,
  isDeleting,
  isPermanent = true,
  onCancel,
  onConfirm,
}) {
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
      <h2 id="delete-dialog-title">
        {isPermanent ? 'Permanently delete this note?' : 'Move this note to trash?'}
      </h2>
      <p>
        <strong>{note.title}</strong>
        {isPermanent
          ? ' will be permanently removed. This can’t be undone.'
          : ' will be moved to trash. You can restore it later.'}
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
          {isDeleting
            ? (isPermanent ? 'Deleting…' : 'Moving…')
            : (isPermanent ? 'Delete note' : 'Move to trash')}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
