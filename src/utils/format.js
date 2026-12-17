import { config } from './config'
import { JOB_TYPE_MAP } from './constants'

const numberFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  if (Number.isNaN(n)) return null
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1000) return `${numberFmt.format(Math.round(n / 1000))}k`
  return numberFmt.format(n)
}

export function formatSalary(min, max) {
  const a = formatMoney(min)
  const b = formatMoney(max)
  if (!a && !b) return 'Salary not disclosed'
  if (a && b) return `${config.currency} ${a} – ${b} / month`
  return `${config.currency} ${a || b}${a ? '+' : ''} / month`
}

export function formatDate(value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', opts)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export function timeAgo(value) {
  if (!value) return ''
  const diff = (new Date(value).getTime() - Date.now()) / 1000
  const units = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60],
  ]
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit)
  }
  return 'just now'
}

export function daysUntil(value) {
  if (!value) return null
  const end = new Date(value)
  end.setHours(23, 59, 59, 999)
  return Math.ceil((end.getTime() - Date.now()) / 86400000)
}

export function deadlineLabel(value) {
  const d = daysUntil(value)
  if (d === null) return 'No deadline'
  if (d < 0) return 'Closed'
  if (d === 0) return 'Closes today'
  if (d === 1) return 'Closes tomorrow'
  return `${d} days left`
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export const jobTypeLabel = (v) => JOB_TYPE_MAP[v]?.label || v || '—'

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?'
}

export function titleCase(s = '') {
  return String(s).replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
