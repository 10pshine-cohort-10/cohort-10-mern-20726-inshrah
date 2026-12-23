import DOMPurify from 'dompurify'

const allowedTags = [
  'p',
  'h1',
  'h2',
  'h3',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'br',
  'span',
]

const allowedAttributes = ['style']
const richTextElementPattern = /<\/?(?:p|h[1-3]|strong|b|em|i|u|s|ul|ol|li|br|span)\b/i

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanitizeStyles(container) {
  container.querySelectorAll('[style]').forEach((element) => {
    const styles = element.style
    const safeStyles = []

    if (/^[\w\s,"'-]+$/.test(styles.fontFamily)) {
      safeStyles.push(`font-family: ${styles.fontFamily}`)
    }
    if (/^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/.test(styles.fontSize)) {
      safeStyles.push(`font-size: ${styles.fontSize}`)
    }
    if (['left', 'center', 'right', 'justify'].includes(styles.textAlign)) {
      safeStyles.push(`text-align: ${styles.textAlign}`)
    }

    if (safeStyles.length) {
      element.setAttribute('style', safeStyles.join('; '))
    } else {
      element.removeAttribute('style')
    }
  })
}

export function sanitizeNoteContent(content) {
  if (typeof content !== 'string' || !content) return ''

  const cleanHtml = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: allowedAttributes,
  })

  let html = cleanHtml
  if (!richTextElementPattern.test(cleanHtml)) {
    const text = DOMPurify.sanitize(content, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
    })
    html = `<p>${escapeHtml(text).replace(/\r?\n/g, '<br>')}</p>`
  }

  const template = document.createElement('template')
  template.innerHTML = html
  sanitizeStyles(template.content)
  return template.innerHTML
}
