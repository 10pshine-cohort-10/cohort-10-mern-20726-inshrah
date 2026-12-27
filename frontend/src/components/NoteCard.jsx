import { sanitizeNoteContent } from '../utils/noteContent.js'
import { getCategoryColor } from '../utils/categoryColor.js'

function NoteIcon({ name }) {
  const icons = {
    favourite: <path d="M20.8 8.8c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.6 4.6 0 0 1 8.8-1.6 4.6 4.6 0 0 1 8.8 1.6Z" />,
    pin: (
      <>
        <path d="m8 4 8 0 1 4 2 2v2H5v-2l2-2zM12 12v9" />
      </>
    ),
    archive: (
      <>
        <path d="M4 7h16v13H4zM3 4h18v3H3z" />
        <path d="M9 11h6" />
      </>
    ),
    restore: <path d="M4 10V5m0 0h5M4 5l3 3a8 8 0 1 1-1 7" />,
    edit: <path d="m14 5 5 5M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11z" />,
    trash: <path d="M4.5 7h15m-13.5 0 .8 13h10.4L18 7M9 7V4.5h6V7m-5 3v6m4-6v6" />,
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      {icons[name]}
    </svg>
  )
}

function formatUpdatedDate(note) {
  const dateValue = note.updated_at || note.created_at
  if (!dateValue) return 'Recently'

  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'Recently'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  }).format(date)
}

function NoteCard({
  note,
  onEdit,
  onDelete,
  onToggleFavourite,
  onTogglePin,
  onToggleArchive,
  onRestore,
  onPermanentlyDelete,
  categoryName,
  isTrashed = false,
  isLoading,
}) {
  return (
    <article className="note-card">
      <div className="note-card-copy">
        <div className="note-card-title-row">
          <h3>{note.title}</h3>
          {note.is_pinned && !isTrashed && (
            <span className="note-badge note-badge--pinned" title="Pinned">Pinned</span>
          )}
        </div>
        {(categoryName || (note.is_archived && !isTrashed)) && (
          <div className="note-card-badges">
            {categoryName && (
              <span className={`note-badge category-badge category-tone-${getCategoryColor(note.category_id)}`}>
                {categoryName}
              </span>
            )}
            {note.is_archived && !isTrashed && (
              <span className="note-badge note-badge--archived">Archived</span>
            )}
          </div>
        )}
        {note.content ? (
          <div
            className="note-card-content"
            dangerouslySetInnerHTML={{ __html: sanitizeNoteContent(note.content) }}
          />
        ) : (
          <p className="note-card-content note-card-empty">
            No additional details in this note.
          </p>
        )}
      </div>
      <div className="note-card-footer">
        <time dateTime={note.updated_at || note.created_at || undefined}>
          Edited {formatUpdatedDate(note)}
        </time>
        <div className="note-actions">
          {isTrashed ? (
            <>
              <button
                aria-label={`Restore ${note.title}`}
                className="note-action note-action-restore"
                disabled={isLoading}
                onClick={() => onRestore(note)}
                title="Restore note"
                type="button"
              >
                <NoteIcon name="restore" />
                <span>Restore</span>
              </button>
              <button
                aria-label={`Permanently delete ${note.title}`}
                className="note-action note-action-permanent"
                disabled={isLoading}
                onClick={() => onPermanentlyDelete(note)}
                title="Permanently delete note"
                type="button"
              >
                <NoteIcon name="trash" />
                <span>Delete</span>
              </button>
            </>
          ) : (
            <>
              <button
                aria-label={`${note.is_favourite ? 'Remove from' : 'Add to'} favourites: ${note.title}`}
                aria-pressed={Boolean(note.is_favourite)}
                className={`note-action note-action-favourite${note.is_favourite ? ' is-selected' : ''}`}
                disabled={isLoading}
                onClick={() => onToggleFavourite?.(note)}
                title={note.is_favourite ? 'Remove favourite' : 'Add favourite'}
                type="button"
              >
                <NoteIcon name="favourite" />
              </button>
              <button
                aria-label={`${note.is_pinned ? 'Unpin' : 'Pin'} ${note.title}`}
                aria-pressed={Boolean(note.is_pinned)}
                className={`note-action note-action-pin${note.is_pinned ? ' is-selected' : ''}`}
                disabled={isLoading}
                onClick={() => onTogglePin?.(note)}
                title={note.is_pinned ? 'Unpin note' : 'Pin note'}
                type="button"
              >
                <NoteIcon name="pin" />
              </button>
              <button
                aria-label={`${note.is_archived ? 'Unarchive' : 'Archive'} ${note.title}`}
                aria-pressed={Boolean(note.is_archived)}
                className={`note-action note-action-archive${note.is_archived ? ' is-selected' : ''}`}
                disabled={isLoading}
                onClick={() => onToggleArchive?.(note)}
                title={note.is_archived ? 'Unarchive note' : 'Archive note'}
                type="button"
              >
                <NoteIcon name="archive" />
              </button>
              <button
                aria-label={isLoading ? `Loading ${note.title}` : `Edit ${note.title}`}
                className={`note-action${isLoading ? ' is-loading' : ''}`}
                disabled={isLoading}
                onClick={() => onEdit(note)}
                title="Edit note"
                type="button"
              >
                <NoteIcon name="edit" />
              </button>
              <button
                aria-label={`Move to trash: ${note.title}`}
                className="note-action note-action-delete"
                disabled={isLoading}
                onClick={() => onDelete(note)}
                title="Move to trash"
                type="button"
              >
                <NoteIcon name="trash" />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

export default NoteCard
