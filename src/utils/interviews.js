import { dayKey, timeKey } from './employer'

export const INTERVIEW_TYPES = [
  { value: 'video', label: 'Video call' },
  { value: 'phone', label: 'Phone call' },
  { value: 'in_person', label: 'In person' },
]
export const INTERVIEW_STATUSES = {
  pending: { label: 'Awaiting reply', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'green' },
  completed: { label: 'Completed', tone: 'blue' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
  no_show: { label: 'No show', tone: 'red' },
}
export const typeLabel = (v) => INTERVIEW_TYPES.find((t) => t.value === v)?.label || v

export const endOf = (i) => new Date(new Date(i.start).getTime() + i.duration * 60000)

/** Which tab an interview belongs to. */
export function bucketOf(i, now = Date.now()) {
  if (!['pending', 'confirmed'].includes(i.status)) return 'past'
  if (endOf(i).getTime() < now) return 'action' // time has passed and no outcome was recorded
  return i.status === 'confirmed' ? 'upcoming' : 'pending'
}

/** Weekday index with Monday = 0. */
export const weekday = (date) => (new Date(date).getDay() + 6) % 7

export function slotsFor(availability, date) {
  const key = dayKey(date)
  const exception = availability.exceptions.find((e) => e.date === key)
  return exception ? exception.slots : availability.regular[weekday(date)] || []
}

/** Human warnings about a proposed time. None of them blocks saving. */
export function scheduleWarnings(draft, availability, interviews) {
  const out = []
  const start = new Date(draft.start)
  if (Number.isNaN(start.getTime())) return out
  const end = endOf(draft)
  const now = Date.now()
  if (start.getTime() < now) out.push('This time is in the past.')
  else if (start.getTime() - now < availability.noticeHours * 3600000) out.push(`This is less than your ${availability.noticeHours}-hour notice period.`)
  if (start.getTime() - now > availability.advanceDays * 86400000) out.push(`This is more than ${availability.advanceDays} days ahead (your scheduling window).`)
  const configured = availability.exceptions.length || availability.regular.some((d) => d.length)
  if (configured) {
    const sameDay = dayKey(start) === dayKey(end)
    const fits = sameDay && slotsFor(availability, start).some((s) => s.from <= timeKey(start) && s.to >= timeKey(end))
    if (!fits) out.push('This is outside your interview availability.')
  }
  const clash = interviews.find((i) => i.id !== draft.id && ['pending', 'confirmed'].includes(i.status) && new Date(i.start) < end && endOf(i) > start)
  if (clash) out.push(`This overlaps your interview with ${clash.candidateName}.`)
  return out
}

const when = (i) => new Date(i.start).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })

export function inviteMailto(i, companyName = '') {
  const body = [
    `Hello ${i.candidateName},`,
    '',
    `We would like to invite you to an interview for the ${i.jobTitle} position.`,
    '',
    `When: ${when(i)}`,
    `Length: ${i.duration} minutes`,
    `Format: ${typeLabel(i.type)}`,
    i.location ? `Where / link: ${i.location}` : '',
    '',
    'Please reply to confirm that this time works for you.',
    '',
    `Kind regards${companyName ? `,\n${companyName}` : ''}`,
  ].filter((line, n, all) => line !== '' || all[n - 1] !== '').join('\n')
  const to = encodeURIComponent(i.candidateEmail || '').replace(/%40/g, '@')
  return `mailto:${to}?subject=${encodeURIComponent(`Interview: ${i.jobTitle}`)}&body=${encodeURIComponent(body)}`
}

/** Calendar file (Google Calendar, Outlook and Apple Calendar can all import it). */
export function toIcs(list) {
  const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n|\r/g, '\\n').replace(/[;,]/g, (c) => `\\${c}`)
  const utc = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const events = list.flatMap((i) => [
    'BEGIN:VEVENT',
    `UID:${i.id}@hirely`,
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(i.start)}`,
    `DTEND:${utc(endOf(i))}`,
    `SUMMARY:${esc(`Interview: ${i.candidateName} – ${i.jobTitle}`)}`,
    `LOCATION:${esc(i.location || typeLabel(i.type))}`,
    `DESCRIPTION:${esc(i.notes)}`,
    'END:VEVENT',
  ])
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kaamyab//Employer//EN', ...events, 'END:VCALENDAR'].join('\r\n')
}
