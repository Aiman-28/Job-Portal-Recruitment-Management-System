/**
 * Accept only same-origin, internal SPA paths as redirect targets.
 * Rejects absolute URLs, protocol-relative URLs (//evil.com), backslash tricks,
 * javascript: schemes and control characters — prevents open redirects.
 */
export function isSafeInternalPath(path) {
  if (typeof path !== 'string' || path.length === 0 || path.length > 2000) return false
  if (!path.startsWith('/')) return false
  if (path.startsWith('//') || path.startsWith('/\\')) return false
  if (/[\u0000-\u001F\u007F]/.test(path)) return false
  if (/^\/*[a-z][a-z0-9+.-]*:/i.test(path)) return false
  try {
    const url = new URL(path, 'http://internal.local')
    return url.origin === 'http://internal.local'
  } catch {
    return false
  }
}

export function safeRedirect(path, fallback = '/') {
  return isSafeInternalPath(path) ? path : fallback
}

/** Never send a user back into auth screens after logging in. */
export function isAuthPath(path = '') {
  return /^\/(login|register|forgot-password|reset-password)/.test(path)
}
