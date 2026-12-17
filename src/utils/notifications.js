import { APPLICATION_STATUS_MAP } from './constants'

/** Laravel database notifications keep their payload in `data`. */
export function notificationText(n) {
  const d = n?.data || {}
  if (d.message) return d.message
  if (d.job_title && d.status) {
    return `Your application for ${d.job_title} moved to ${APPLICATION_STATUS_MAP[d.status]?.label || d.status}.`
  }
  return n?.message || 'You have a new notification.'
}

export function notificationLink(n) {
  const id = n?.data?.application_id
  return id ? { name: 'candidate.application', params: { id } } : null
}
