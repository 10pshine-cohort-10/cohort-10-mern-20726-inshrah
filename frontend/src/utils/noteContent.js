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
const richTextSelector = 'p, h1, h2, h3, strong, b, em, i, u, s, ul, ol, li, br, span'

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

  const fragment = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: allowedAttributes,
    RETURN_DOM_FRAGMENT: true,
  })

  if (!fragment.querySelector(richTextSelector)) {
    const textFragment = DOMPurify.sanitize(content, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
      RETURN_DOM_FRAGMENT: true,
    })
    const paragraph = document.createElement('p')
    textFragment.textContent.split(/\r?\n/).forEach((line, index) => {
      if (index > 0) paragraph.appendChild(document.createElement('br'))
      paragraph.appendChild(document.createTextNode(line))
    })
    fragment.replaceChildren(paragraph)
  }

  sanitizeStyles(fragment)
  const container = document.createElement('div')
  container.appendChild(fragment)
  return container.innerHTML
}
