/**
 * Axios adapter that sends every request to the in-browser mock API (./server.js) instead of the network.
 * Interceptors in services/http.js still run, so tokens, 401 handling and error messages behave as before.
 */
import { AxiosError } from 'axios'
import { handle, HttpError } from './server'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function parts(cfg) {
  const full = String(cfg.url || '')
  const [pathPart, qs = ''] = full.split('?')
  const path = pathPart.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/?(api\/v\d+\/)?/i, '').replace(/^\/+|\/+$/g, '')
  const query = { ...Object.fromEntries(new URLSearchParams(qs)), ...(cfg.params || {}) }
  let body = {}, files = {}
  const d = cfg.data
  if (typeof FormData !== 'undefined' && d instanceof FormData) {
    for (const [k, v] of d.entries()) { if (v instanceof File || v instanceof Blob) files[k] = v; else body[k] = v }
  } else if (typeof d === 'string' && d) { try { body = JSON.parse(d) } catch { body = {} } }
  else if (d && typeof d === 'object') body = JSON.parse(JSON.stringify(d))
  const auth = cfg.headers?.Authorization || cfg.headers?.get?.('Authorization') || ''
  return { method: String(cfg.method || 'get').toLowerCase(), path, query, body, files, token: String(auth).replace(/^Bearer\s+/i, '') || null }
}

export async function mockAdapter(cfg) {
  const req = parts(cfg)
  const hasFile = Object.keys(req.files).length > 0
  // fake upload progress so progress bars move
  if (hasFile && cfg.onUploadProgress) for (const p of [0.25, 0.6, 1]) { await wait(120); cfg.onUploadProgress({ loaded: p * 100, total: 100, progress: p }) }
  await wait(120 + Math.random() * 280)
  const response = (status, data, headers = {}) => ({ data, status, statusText: String(status), headers, config: cfg, request: {} })
  try {
    const out = await handle(req)
    const res = out?.__blob ? response(200, out.__blob, out.headers) : response(200, cfg.responseType === 'blob' ? new Blob([JSON.stringify(out)], { type: 'application/json' }) : JSON.parse(JSON.stringify(out ?? null)))   // a fresh copy, like a real network answer
    if (import.meta.env.DEV) console.info(`[mock] ${req.method.toUpperCase()} /api/v1/${req.path} → 200`)
    return res
  } catch (e) {
    if (!(e instanceof HttpError)) { console.error('[mock] handler crashed', e); e = new HttpError(500, 'Mock server error.') }
    if (import.meta.env.DEV) console.info(`[mock] ${req.method.toUpperCase()} /api/v1/${req.path} → ${e.status} ${e.message}`)
    const res = response(e.status, { message: e.message, ...(e.errors ? { errors: e.errors } : {}) })
    throw new AxiosError(e.message, e.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, cfg, {}, res)
  }
}
