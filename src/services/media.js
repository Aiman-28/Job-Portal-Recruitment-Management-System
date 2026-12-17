import http from './http'

/**
 * Load an image from a protected endpoint (avatar / company logo).
 * Works whether the API streams the image itself or returns JSON with a URL.
 * When it returns a URL (e.g. http://host/storage/avatars/x.jpg) the URL is checked before use:
 * a URL the server refuses (403/404) would otherwise show a broken image, so an ImageBlockedError
 * is thrown and the initials are shown. (API URLs are first retried with the Bearer token.)
 */
export class ImageBlockedError extends Error {
  constructor(url) {
    super(`The server refused to serve the image at ${url}.`)
    this.name = 'ImageBlockedError'
    this.url = url
  }
}

export async function fetchImage(url) {
  let res
  try {
    res = await http.get(url, { responseType: 'blob', skipAuthRedirect: true })
  } catch (e) {
    if (e.status === 404) return null
    throw e
  }
  const blob = res.data
  if (!blob || !blob.size) return null
  if (blob.type?.startsWith('image/')) return URL.createObjectURL(blob)
  let body
  try { body = JSON.parse(await blob.text()) } catch { return null }
  const found = pickUrl(body)
  if (!found) return null
  return resolveUsableImage(found)
}

/** Returns a URL that actually loads in <img>, or throws ImageBlockedError. */
export async function resolveUsableImage(src) {
  if (/^(data:|blob:)/.test(src)) return src
  const absolute = toAbsolute(src)
  if (await canLoad(absolute)) return absolute
  // Only API routes accept the token. A /storage file has no CORS headers, so asking again would just add an error.
  if (absolute.startsWith(`${http.defaults.baseURL}/`)) {
    try {
      const r = await http.get(absolute, { responseType: 'blob', baseURL: '', skipAuthRedirect: true })
      if (r.data?.type?.startsWith('image/')) return URL.createObjectURL(r.data)
    } catch { /* fall through */ }
  }
  console.warn(`[Kaamyab] Image URL is not publicly readable: ${absolute}. Store it on the "public" disk and run "php artisan storage:link" (see README).`)
  throw new ImageBlockedError(absolute)
}

function toAbsolute(src) {
  if (/^https?:\/\//i.test(src)) return src
  const origin = http.defaults.baseURL.replace(/\/api\/v\d+\/?$|\/api\/?$/, '')
  return `${origin}/${String(src).replace(/^\/+/, '')}`
}

function canLoad(src) {
  return new Promise((resolve) => {
    const img = new Image()
    const t = setTimeout(() => resolve(false), 8000)
    img.onload = () => { clearTimeout(t); resolve(true) }
    img.onerror = () => { clearTimeout(t); resolve(false) }
    img.src = src
  })
}

const KEYS = ['avatar_url', 'logo_url', 'url', 'avatar', 'logo', 'image', 'image_url', 'path', 'full_url']
export function pickUrl(body) {
  if (!body) return null
  if (typeof body === 'string') return /^(https?:|data:|blob:|\/|storage\/|avatars\/|logos\/)/.test(body) ? body : null
  for (const src of [body, body.data, body.data?.user, body.data?.company, body.user, body.company]) {
    if (!src || typeof src !== 'object') continue
    for (const k of KEYS) if (typeof src[k] === 'string' && src[k]) return src[k]
  }
  return null
}
