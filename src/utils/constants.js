export const ROLES = Object.freeze({
  CANDIDATE: 'candidate',
  EMPLOYER: 'employer',
  ADMIN: 'admin',
})

export const ROLE_HOME = Object.freeze({
  candidate: { name: 'candidate.dashboard' },
  employer: { name: 'employer.jobs' },
  admin: { name: 'admin.dashboard' },
})

/** The seven application stages, in pipeline order. */
export const APPLICATION_STATUSES = [
  { value: 'applied', label: 'Applied', tone: 'slate' },
  { value: 'under_review', label: 'Under Review', tone: 'blue' },
  { value: 'shortlisted', label: 'Shortlisted', tone: 'violet' },
  { value: 'interview', label: 'Interview', tone: 'amber' },
  { value: 'offered', label: 'Offered', tone: 'teal' },
  { value: 'hired', label: 'Hired', tone: 'green' },
  { value: 'rejected', label: 'Rejected', tone: 'red' },
]

export const JOB_STATUSES = [
  { value: 'pending', label: 'Pending review', tone: 'amber' },
  { value: 'approved', label: 'Approved', tone: 'green' },
  { value: 'rejected', label: 'Rejected', tone: 'red' },
  { value: 'paused', label: 'Paused', tone: 'slate' },
  { value: 'closed', label: 'Closed', tone: 'slate' },
  { value: 'removed', label: 'Removed', tone: 'red' },
]

export const USER_STATUSES = [
  { value: 'active', label: 'Active', tone: 'green' },
  { value: 'inactive', label: 'Inactive', tone: 'slate' },
  { value: 'suspended', label: 'Suspended', tone: 'red' },
]

export const COMPANY_STATUSES = [
  { value: 'active', label: 'Active', tone: 'green' },
  { value: 'inactive', label: 'Inactive', tone: 'slate' },
  { value: 'suspended', label: 'Suspended', tone: 'red' },
]

export const REPORT_STATUSES = [
  { value: 'pending', label: 'Pending', tone: 'amber' },
  { value: 'dismissed', label: 'Dismissed', tone: 'slate' },
  { value: 'resolved', label: 'Job removed', tone: 'red' },
]

export const JOB_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
  { value: 'temporary', label: 'Temporary' },
  { value: 'remote', label: 'Remote' },
]

export const POSTED_WITHIN = [
  { value: '1', label: 'Last 24 hours' },
  { value: '3', label: 'Last 3 days' },
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
]

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'salary', label: 'Highest salary' },
]

export const CV_RULES = { maxBytes: 5 * 1024 * 1024, types: ['application/pdf'], ext: ['pdf'] }
export const LOGO_RULES = {
  maxBytes: 2 * 1024 * 1024,
  types: ['image/jpeg', 'image/png', 'image/webp'],
  ext: ['jpg', 'jpeg', 'png', 'webp'],
}
export const AVATAR_RULES = LOGO_RULES

const toMap = (list) => Object.fromEntries(list.map((i) => [i.value, i]))
export const APPLICATION_STATUS_MAP = toMap(APPLICATION_STATUSES)
export const JOB_STATUS_MAP = toMap(JOB_STATUSES)
export const JOB_TYPE_MAP = toMap(JOB_TYPES)
