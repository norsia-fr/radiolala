const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => HTML_ESCAPES[c])

// Liens issus de données externes (fichiers importés, Radio-Browser) :
// seuls http(s) sont acceptés, pour neutraliser javascript:, data:, etc.
export const safeUrl = (value) => {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}
