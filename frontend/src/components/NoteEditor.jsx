import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import FontFamily from '@tiptap/extension-font-family'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { sanitizeNoteContent } from '../utils/noteContent.js'

const editorExtensions = [
  StarterKit,
  TextStyle.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        fontSize: {
          default: null,
          parseHTML: (element) => element.style.fontSize || null,
          renderHTML: (attributes) =>
            attributes.fontSize ? { style: `font-size: ${attributes.fontSize}` } : {},
        },
      }
    },
  }),
  FontFamily,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
]

const fontFamilies = [
  { label: 'Default font', value: '' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Monospace', value: 'monospace' },
  { label: 'Segoe UI', value: "'Segoe UI', sans-serif" },
]

const fontSizes = [
  { label: 'Size', value: '' },
  { label: '12', value: '12px' },
  { label: '14', value: '14px' },
  { label: '16', value: '16px' },
  { label: '18', value: '18px' },
  { label: '24', value: '24px' },
  { label: '32', value: '32px' },
]

const specialCharacters = ['©', '®', '™', '€', '£', '—', '•', '…', '→']

function NoteEditor({ note, categories, onClose, onSave }) {
  const dialogRef = useRef(null)
  const [title, setTitle] = useState(note?.title || '')
  const [categoryId, setCategoryId] = useState(
    note?.category_id ? String(note.category_id) : '',
  )
  const [titleError, setTitleError] = useState('')
  const [apiError, setApiError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [showSpecialCharacters, setShowSpecialCharacters] = useState(false)
  const editor = useEditor({
    extensions: editorExtensions,
    content: sanitizeNoteContent(note?.content || ''),
    editorProps: {
      attributes: {
        'aria-labelledby': 'note-content-label',
        class: 'note-rich-editor',
        id: 'note-content',
      },
    },
  })

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    editor?.setEditable(!isSaving)
  }, [editor, isSaving])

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
      const content = editor?.getText() ? sanitizeNoteContent(editor.getHTML()) : ''
      await onSave({
        title: normalizedTitle,
        content,
        ...(Array.isArray(categories)
          ? { category_id: categoryId ? Number(categoryId) : null }
          : {}),
      })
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

        {Array.isArray(categories) && (
          <div className="field">
            <label htmlFor="note-category">Category <span>(optional)</span></label>
            <select
              id="note-category"
              onChange={(event) => setCategoryId(event.target.value)}
              value={categoryId}
            >
              <option value="">Uncategorized</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="field content-field">
          <label htmlFor="note-content" id="note-content-label">
            Content <span>(optional)</span>
          </label>
          <div className="rich-editor">
            <div aria-label="Text formatting" className="editor-toolbar" role="toolbar">
              <button
                aria-label="Bold"
                aria-pressed={editor?.isActive('bold') || false}
                className={editor?.isActive('bold') ? 'is-active' : ''}
                disabled={!editor || isSaving}
                onClick={() => editor?.chain().focus().toggleBold().run()}
                title="Bold"
                type="button"
              >
                <strong>B</strong>
              </button>
              <button
                aria-label="Italic"
                aria-pressed={editor?.isActive('italic') || false}
                className={editor?.isActive('italic') ? 'is-active' : ''}
                disabled={!editor || isSaving}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                title="Italic"
                type="button"
              >
                <em>I</em>
              </button>
              <button
                aria-label="Underline"
                aria-pressed={editor?.isActive('underline') || false}
                className={editor?.isActive('underline') ? 'is-active' : ''}
                disabled={!editor || isSaving}
                onClick={() => editor?.chain().focus().toggleUnderline().run()}
                title="Underline"
                type="button"
              >
                <u>U</u>
              </button>
              <button
                aria-label="Strikethrough"
                aria-pressed={editor?.isActive('strike') || false}
                className={editor?.isActive('strike') ? 'is-active' : ''}
                disabled={!editor || isSaving}
                onClick={() => editor?.chain().focus().toggleStrike().run()}
                title="Strikethrough"
                type="button"
              >
                <s>S</s>
              </button>
              <span aria-hidden="true" className="editor-toolbar-divider" />
              <button
                aria-label="Paragraph"
                className={editor?.isActive('paragraph') ? 'is-active' : ''}
                disabled={!editor || isSaving}
                onClick={() => editor?.chain().focus().setParagraph().run()}
                title="Paragraph"
                type="button"
              >
                P
              </button>
              {[1, 2, 3].map((level) => (
                <button
                  aria-label={`Heading ${level}`}
                  aria-pressed={editor?.isActive('heading', { level }) || false}
                  className={editor?.isActive('heading', { level }) ? 'is-active' : ''}
                  disabled={!editor || isSaving}
                  key={level}
                  onClick={() => editor?.chain().focus().toggleHeading({ level }).run()}
                  title={`Heading ${level}`}
                  type="button"
                >
                  H{level}
                </button>
              ))}
              <span aria-hidden="true" className="editor-toolbar-divider" />
              <select
                aria-label="Font family"
                disabled={!editor || isSaving}
                onChange={(event) => {
                  const chain = editor?.chain().focus()
                  if (event.target.value) chain?.setFontFamily(event.target.value).run()
                  else chain?.unsetFontFamily().run()
                }}
                value=""
              >
                {fontFamilies.map((font) => (
                  <option key={font.label} value={font.value}>{font.label}</option>
                ))}
              </select>
              <select
                aria-label="Font size"
                disabled={!editor || isSaving}
                onChange={(event) => {
                  const chain = editor?.chain().focus()
                  if (event.target.value) {
                    chain?.setMark('textStyle', { fontSize: event.target.value }).run()
                  } else {
                    chain?.setMark('textStyle', { fontSize: null }).run()
                  }
                }}
                value=""
              >
                {fontSizes.map((size) => (
                  <option key={size.label} value={size.value}>{size.label}</option>
                ))}
              </select>
              <span aria-hidden="true" className="editor-toolbar-divider" />
              {[
                ['Align left', 'left', '≡'],
                ['Align center', 'center', '≣'],
                ['Align right', 'right', '≡'],
                ['Justify', 'justify', '☰'],
              ].map(([label, alignment, symbol]) => (
                <button
                  aria-label={label}
                  aria-pressed={editor?.isActive({ textAlign: alignment }) || false}
                  className={editor?.isActive({ textAlign: alignment }) ? 'is-active' : ''}
                  disabled={!editor || isSaving}
                  key={alignment}
                  onClick={() => editor?.chain().focus().setTextAlign(alignment).run()}
                  title={label}
                  type="button"
                >
                  {symbol}
                </button>
              ))}
              <span aria-hidden="true" className="editor-toolbar-divider" />
              <button
                aria-label="Bullet list"
                aria-pressed={editor?.isActive('bulletList') || false}
                className={editor?.isActive('bulletList') ? 'is-active' : ''}
                disabled={!editor || isSaving}
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                title="Bullet list"
                type="button"
              >
                • List
              </button>
              <button
                aria-label="Numbered list"
                aria-pressed={editor?.isActive('orderedList') || false}
                className={editor?.isActive('orderedList') ? 'is-active' : ''}
                disabled={!editor || isSaving}
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                title="Numbered list"
                type="button"
              >
                1. List
              </button>
              <span aria-hidden="true" className="editor-toolbar-divider" />
              <button
                aria-label="Undo"
                disabled={!editor || isSaving || !editor.can().undo()}
                onClick={() => editor?.chain().focus().undo().run()}
                title="Undo"
                type="button"
              >
                ↶
              </button>
              <button
                aria-label="Redo"
                disabled={!editor || isSaving || !editor.can().redo()}
                onClick={() => editor?.chain().focus().redo().run()}
                title="Redo"
                type="button"
              >
                ↷
              </button>
              <div className="special-character-control">
                <button
                  aria-expanded={showSpecialCharacters}
                  aria-label="Insert special character"
                  disabled={!editor || isSaving}
                  onClick={() => setShowSpecialCharacters((visible) => !visible)}
                  title="Insert special character"
                  type="button"
                >
                  Ω
                </button>
                {showSpecialCharacters && (
                  <div aria-label="Special characters" className="special-character-menu" role="group">
                    {specialCharacters.map((character) => (
                      <button
                        aria-label={`Insert ${character}`}
                        key={character}
                        onClick={() => {
                          editor?.chain().focus().insertContent(character).run()
                          setShowSpecialCharacters(false)
                        }}
                        type="button"
                      >
                        {character}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <EditorContent editor={editor} />
          </div>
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
