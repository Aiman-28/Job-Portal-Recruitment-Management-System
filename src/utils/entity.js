/**
 * Unwrap a single record from common Laravel response shapes:
 *   { data: {...} } · { status, data: { company: {...} } } · { company: {...} } · {...}
 * `keys` are wrapper names to look inside (e.g. ['company'] or ['profile', 'candidate']).
 */
export function unwrapEntity(body, keys = []) {
  let v = body
  for (let i = 0; i < 3 && v && typeof v === 'object' && !Array.isArray(v); i++) {
    const inner = keys.map((k) => v[k]).find((x) => x && typeof x === 'object' && !Array.isArray(x))
    if (inner) { v = inner; continue }
    // { success, message, data: null | [] } = nothing saved yet; data: [record] = that record.
    const isEnvelope = 'data' in v && Object.keys(v).every((k) => ['data', 'status', 'success', 'message', 'code', 'errors', 'meta'].includes(k))
    if (isEnvelope && (v.data == null || (Array.isArray(v.data) && !v.data.length))) return null
    if (isEnvelope && Array.isArray(v.data)) { v = v.data[0]; continue }
    if (v.data && typeof v.data === 'object' && !Array.isArray(v.data)) { v = v.data; continue }
    break
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  // A bare { status, message } envelope is not a record.
  const meaningful = Object.keys(v).filter((k) => !['status', 'success', 'message', 'code'].includes(k))
  return meaningful.length ? v : null
}
