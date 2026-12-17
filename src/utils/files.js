import { formatBytes } from './format'

/** Client-side file check for instant feedback. The backend re-validates. */
export function validateFile(file, rules, label = 'File') {
  if (!file) return `Please choose a ${label.toLowerCase()}.`
  const ext = file.name.split('.').pop()?.toLowerCase()
  const typeOk = rules.types.includes(file.type) || rules.ext.includes(ext)
  if (!typeOk) return `${label} must be one of: ${rules.ext.map((e) => e.toUpperCase()).join(', ')}.`
  if (file.size > rules.maxBytes) return `${label} must be ${formatBytes(rules.maxBytes)} or smaller (yours is ${formatBytes(file.size)}).`
  return null
}

/** Pull a filename from a Content-Disposition header (handles RFC 5987 filename*). */
export function filenameFromDisposition(header, fallback = 'download') {
  if (!header) return fallback
  const star = /filename\*\s*=\s*([^']*)''([^;]+)/i.exec(header)
  if (star) {
    try { return decodeURIComponent(star[2].trim().replace(/"/g, '')) } catch { /* fall through */ }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header)
  return plain ? plain[1].trim() : fallback
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
