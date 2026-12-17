/** Helpers shared by the employer screens. */

/** One state per job, whatever wording the API uses. */
export function jobState(job) {
  const s = String(job?.status || '').toLowerCase()
  return !s || ['approved', 'open', 'active', 'published'].includes(s) ? 'open' : s
}
export const isJobClosed = (job) => ['closed', 'removed'].includes(jobState(job))

export const JOB_STATE_LABEL = { open: 'Open', paused: 'Paused', closed: 'Closed', pending: 'Pending review', rejected: 'Rejected', removed: 'Removed' }

/** Local calendar date as YYYY-MM-DD. */
export const dayKey = (value) => {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const timeKey = (value) => {
  const d = new Date(value)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
export const addDays = (value, n) => {
  const d = new Date(value)
  d.setDate(d.getDate() + n)
  return d
}

export function saveText(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** CSV that opens safely in Excel: quoted cells, and no cell can start a formula. */
export function toCsv(header, rows) {
  const cell = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
}
export const saveCsv = (name, header, rows) => saveText(name, `\uFEFF${toCsv(header, rows)}`, 'text/csv')

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // http:// on a LAN address has no clipboard API.
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch { ok = false }
    area.remove()
    return ok
  }
}
