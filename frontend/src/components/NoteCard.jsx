import { sanitizeNoteContent } from '../utils/noteContent.js'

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

function NoteCard({ note, onEdit, onDelete, isLoading }) {
  return (
    <article className="note-card">
      <div className="note-card-copy">
        <h3>{note.title}</h3>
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
          <button
            aria-label={isLoading ? `Loading ${note.title}` : `Edit ${note.title}`}
            className={`note-action${isLoading ? ' is-loading' : ''}`}
            disabled={isLoading}
            onClick={() => onEdit(note)}
            title="Edit note"
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="m14 5 5 5M4 20l4.5-1 11-11a2.1 2.1 0 00-3-3l-11 11z" />
            </svg>
          </button>
          <button
            aria-label={`Delete ${note.title}`}
            className="note-action note-action-delete"
            onClick={() => onDelete(note)}
            title="Delete note"
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M4.5 7h15m-13.5 0 .8 13h10.4L18 7M9 7V4.5h6V7m-5 3v6m4-6v6" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  )
}

export default NoteCard
