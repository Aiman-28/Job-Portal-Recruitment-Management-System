import { addDays, dayKey } from './employer'

/** Pipeline order. "rejected" is an outcome, not a stage, so it only counts as received. */
const ORDER = ['applied', 'under_review', 'shortlisted', 'interview', 'offered', 'hired']
export const reached = (app, stage) => ORDER.indexOf(app.status) >= ORDER.indexOf(stage)
export const appliedOn = (app) => app.created_at || app.applied_at || ''

export function inRange(list, from, to) {
  return list.filter((a) => {
    const key = dayKey(appliedOn(a))
    return key && key >= from && key <= to
  })
}

export const FUNNEL = [
  { value: 'applied', label: 'Applications' },
  { value: 'under_review', label: 'Reviewed' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview', label: 'Interview' },
  { value: 'offered', label: 'Offered' },
  { value: 'hired', label: 'Hired' },
]
export const funnelOf = (list) => FUNNEL.map((s) => ({ ...s, count: s.value === 'applied' ? list.length : list.filter((a) => reached(a, s.value)).length }))

const local = (key) => new Date(`${key}T00:00`)

/** Applications per day, week (from Monday) or month, including empty periods. */
export function timeline(list, from, to, unit) {
  const bucket = (date) => {
    if (unit === 'month') return dayKey(date).slice(0, 7)
    if (unit === 'week') return dayKey(addDays(date, -((date.getDay() + 6) % 7)))
    return dayKey(date)
  }
  const counts = new Map()
  for (let d = local(from); dayKey(d) <= to; d = addDays(d, 1)) counts.set(bucket(d), counts.get(bucket(d)) || 0)
  list.forEach((a) => {
    const key = bucket(new Date(appliedOn(a)))
    if (counts.has(key)) counts.set(key, counts.get(key) + 1)
  })
  const label = (key) => (unit === 'month'
    ? local(`${key}-01`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
    : local(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))
  return [...counts].map(([key, count]) => ({ key, count, label: label(key) }))
}

export function previousRange(from, to) {
  const days = Math.round((local(to) - local(from)) / 86400000) + 1
  return { from: dayKey(addDays(local(from), -days)), to: dayKey(addDays(local(from), -1)) }
}
