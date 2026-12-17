import axios from 'axios'
import { config } from '@/utils/config'
import { normalizeError } from './errors'
import { tokenStorage } from './tokenStorage'
import { mockAdapter } from '@/mock/adapter'

/**
 * Central Axios instance for the Laravel API.
 *  - cookie mode: Sanctum SPA auth (session cookie + XSRF-TOKEN header, withCredentials)
 *  - token mode : Bearer token in the Authorization header
 */
const http = axios.create({
  adapter: mockAdapter, // MOCK MODE: no backend — every request is answered by src/mock/server.js
  baseURL: `${config.apiBaseUrl}${config.apiPrefix}`,
  timeout: 30000,
  withCredentials: config.authMode === 'cookie',
  withXSRFToken: config.authMode === 'cookie',
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

/* Handlers are injected from main.js to avoid router <-> http circular imports. */
const handlers = {
  onUnauthorized: () => {},
  onSessionExpired: () => {},
  onUnverified: () => {},
}
export function setHttpHandlers(next) {
  Object.assign(handlers, next)
}

let csrfPromise = null
/** Sanctum: GET /sanctum/csrf-cookie sets XSRF-TOKEN before state-changing requests. */
export function ensureCsrfCookie(force = false) {
  if (config.authMode !== 'cookie') return Promise.resolve()
  if (!force && hasXsrfCookie()) return Promise.resolve()
  csrfPromise ??= axios
    .get(`${config.apiBaseUrl}/sanctum/csrf-cookie`, { withCredentials: true })
    .finally(() => { csrfPromise = null })
  return csrfPromise
}

function hasXsrfCookie() {
  return typeof document !== 'undefined' && document.cookie.split('; ').some((c) => c.startsWith('XSRF-TOKEN='))
}

const SAFE_METHODS = ['get', 'head', 'options']

http.interceptors.request.use(async (req) => {
  if (config.authMode === 'token') {
    const token = tokenStorage.get()
    if (token) req.headers.Authorization = `Bearer ${token}`
  } else if (!SAFE_METHODS.includes((req.method || 'get').toLowerCase())) {
    await ensureCsrfCookie()
  }
  // Let the browser set the multipart boundary for FormData bodies.
  if (req.data instanceof FormData) delete req.headers['Content-Type']
  return req
})

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const res = error.response
    const req = error.config || {}

    // Blob requests (CV download) return their JSON error inside a Blob.
    if (res?.data instanceof Blob && res.data.type?.includes('json')) {
      try { res.data = JSON.parse(await res.data.text()) } catch { /* keep blob */ }
    }

    const status = res?.status
    const message = res?.data?.message || ''

    // 419: CSRF token / session expired -> refresh the cookie and retry once.
    if (status === 419 && config.authMode === 'cookie' && !req._retried) {
      req._retried = true
      try {
        await ensureCsrfCookie(true)
        return http(req)
      } catch { /* fall through */ }
    }
    if (status === 419) handlers.onSessionExpired()

    if (status === 401 && !req.skipAuthRedirect) {
      // Ignore a late 401 from an older token, so it cannot sign out a fresh login.
      const sent = req.headers?.Authorization
      const current = tokenStorage.get()
      if (!sent || !current || sent === `Bearer ${current}`) handlers.onUnauthorized(message)
    }

    return Promise.reject(normalizeError(error))
  },
)

/* ---------- small helpers shared by services ---------- */

/** Unwrap a Laravel API Resource: { data: {...} } -> {...} */
export const one = (res) => (res?.data && 'data' in res.data ? res.data.data : res?.data)

/**
 * Find the list inside any common Laravel response shape:
 *   [ ... ]                                   plain array
 *   { data: [ ... ], meta: {...} }            API Resource collection
 *   { current_page, data: [ ... ], ... }      paginator
 *   { status, message, data: { data: [ ... ], current_page, ... } }   wrapped paginator
 *   { status, categories: [ ... ] } / { jobs: [ ... ] } / { data: { jobs: [ ... ] } }
 * Returns { list, src } where src holds the pagination fields (if any).
 */
function findList(body, depth = 0) {
  if (Array.isArray(body)) return { list: body, src: {} }
  if (!body || typeof body !== 'object' || depth > 3) return null
  if (Array.isArray(body.data)) return { list: body.data, src: body.meta && typeof body.meta === 'object' ? body.meta : body }
  if (body.data && typeof body.data === 'object') {
    const inner = findList(body.data, depth + 1)
    if (inner) return inner
  }
  for (const [k, v] of Object.entries(body)) {
    if (Array.isArray(v) && k !== 'errors' && k !== 'links') return { list: v, src: body.meta && typeof body.meta === 'object' ? body.meta : body }
  }
  for (const v of Object.values(body)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const inner = findList(v, depth + 1)
      if (inner) return inner
    }
  }
  // Object keyed by id: { "1": {...}, "2": {...} }
  const vals = Object.values(body)
  if (depth > 0 && vals.length && vals.every((x) => x && typeof x === 'object' && !Array.isArray(x))) return { list: vals, src: {} }
  return null
}

/** Normalise any list response into { items, meta, extra }. */
export function page(res) {
  const body = res?.data
  const found = findList(body) || { list: [], src: {} }
  const items = found.list
  const src = found.src || {}
  const meta = {
    current_page: Number(src.current_page) || 1,
    last_page: Number(src.last_page) || 1,
    per_page: Number(src.per_page) || items.length,
    total: Number(src.total ?? items.length),
    from: src.from ?? null,
    to: src.to ?? null,
  }
  return { items, meta, extra: (body && body.meta) || src || {} }
}

/** Drop empty values so query strings stay clean. */
export function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
  )
}

export function toFormData(fields) {
  const fd = new FormData()
  Object.entries(fields).forEach(([k, v]) => {
    if (v === undefined || v === null) return
    fd.append(k, v)
  })
  return fd
}

export default http
