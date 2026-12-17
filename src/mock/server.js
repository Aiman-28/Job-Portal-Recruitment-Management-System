/**
 * Kaamyab MOCK API — answers every /api/v1 route the services use, from the mock database.
 * Called by the axios adapter in ./adapter.js, so services and pages are unchanged.
 */
import { db, save, nextId, now } from './db'
import { pdfBlob } from './pdf'

export class HttpError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors }
}
const fail = (status, message, errors) => { throw new HttpError(status, message, errors) }
const invalid = (errors) => fail(422, Object.values(errors)[0], Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, [v]])))
const ok = (data, message = 'OK') => ({ status: true, message, data })

/* ------------------------------------------------------------ helpers -- */
const lc = (v) => String(v ?? '').toLowerCase()
const has = (hay, needle) => lc(hay).includes(lc(needle).trim())
function paginate(rows, q, extraMeta = {}) {
  const per = Math.min(100, Math.max(1, Number(q.per_page) || 15))
  const total = rows.length, last = Math.max(1, Math.ceil(total / per))
  const page = Math.min(last, Math.max(1, Number(q.page) || 1))
  const data = rows.slice((page - 1) * per, page * per)
  return { status: true, data, meta: { current_page: page, last_page: last, per_page: per, total, from: total ? (page - 1) * per + 1 : null, to: total ? (page - 1) * per + data.length : null, ...extraMeta } }
}
const byNewest = (a, b) => String(b.created_at).localeCompare(String(a.created_at))
const user = (id) => db().users.find((u) => u.id === Number(id))
const companyOf = (id) => db().companies.find((c) => c.id === Number(id))
const myCompany = (me) => db().companies.find((c) => c.user_id === me.id)
const category = (id) => db().categories.find((c) => c.id === Number(id))
const require = (me, ...roles) => { if (!me) fail(401, 'Unauthenticated.'); if (roles.length && !roles.includes(me.role)) fail(403, 'You do not have permission to do that.') }
const isLive = (j) => j.status === 'approved' && companyOf(j.company_id)?.status === 'active'

/* --------------------------------------------------------- serialisers -- */
const companyOut = (c) => c && ({
  id: c.id, name: c.name, description: c.description, website: c.website, location: c.location, industry: c.industry, status: c.status,
  logo_url: c.logo || null, user_id: c.user_id, created_at: c.created_at,
  jobs_count: db().jobs.filter((j) => j.company_id === c.id && isLive(j)).length,
  user: (({ id, name, email }) => ({ id, name, email }))(user(c.user_id) || {}),
})
function jobOut(j, me) {
  const apps = db().applications.filter((a) => a.job_id === j.id)
  return {
    ...j, company: companyOut(companyOf(j.company_id)), category: category(j.category_id) || null,
    applications_count: apps.length,
    is_saved: !!me && db().saved.some((s) => s.user_id === me.id && s.job_id === j.id),
    has_applied: !!me && apps.some((a) => a.user_id === me.id),
  }
}
const cvOut = (cv) => cv && ({ id: cv.id, original_name: cv.original_name, file_name: cv.original_name, size: cv.size, mime_type: cv.mime, is_current: cv.is_current, created_at: cv.created_at, uploaded_at: cv.created_at })
const userOut = (u) => u && ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status, avatar_url: null, created_at: u.created_at })
function profileOut(p) {
  if (!p) return null
  const u = user(p.user_id)
  return { ...p, user: { id: u.id, name: u.name, email: u.email } }
}
function applicationOut(a, me) {
  const u = user(a.user_id), p = db().profiles.find((x) => x.user_id === a.user_id)
  const cv = db().cvs.find((c) => c.id === a.cv_id)
  return {
    ...a, applied_at: a.created_at,
    job: jobOut(db().jobs.find((j) => j.id === a.job_id), me),
    candidate: { id: u.id, name: u.name, email: u.email, phone: u.phone, headline: p?.headline, profile: p ? { ...p } : null },
    cv: cvOut(cv), status_history: a.history,
  }
}
function log(me, event, description, subject_type, subject_id) {
  db().activity.push({ id: nextId('activity'), causer: { id: me.id, name: me.name, email: me.email }, user: { id: me.id, name: me.name }, event, action: event, description, subject_type, subject_id, created_at: now() })
}
function notify(userId, data) {
  db().notifications.push({ id: nextId('notifications'), user_id: userId, type: 'ApplicationStatusChanged', data, read_at: null, created_at: now() })
}

/* ------------------------------------------------------------- validation -- */
function validateJob(b) {
  const e = {}
  if (!b.title?.trim()) e.title = 'The title field is required.'
  if (!b.description?.trim() || b.description.trim().length < 30) e.description = 'The description must be at least 30 characters.'
  if (!b.category_id || !category(b.category_id)) e.category_id = 'Please choose a category.'
  if (!b.job_type) e.job_type = 'The job type field is required.'
  if (!b.location?.trim()) e.location = 'The location field is required.'
  if (b.salary_min != null && b.salary_max != null && Number(b.salary_max) < Number(b.salary_min)) e.salary_max = 'Maximum salary must be greater than or equal to the minimum.'
  if (!b.deadline) e.deadline = 'The deadline field is required.'
  else if (b.deadline < new Date().toISOString().slice(0, 10)) e.deadline = 'The deadline must be today or a later date.'
  if (Object.keys(e).length) invalid(e)
}
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim())

/* ------------------------------------------------------------------ routes -- */
// [method, pattern, handler(ctx)] — ctx = { me, params, query, body, files }
const R = []
const route = (method, pattern, fn) => R.push([method, new RegExp('^' + pattern.replace(/\{(\w+)\}/g, '(?<$1>[^/]+)') + '$'), fn])

/* ---- auth ---- */
route('post', 'auth/login', ({ body }) => {
  const u = db().users.find((x) => x.email === lc(body.email).trim())
  if (!u || u.password !== body.password) invalid({ email: 'These credentials do not match our records.' })
  if (u.status === 'suspended') fail(403, 'Your account has been suspended. Please contact support.')
  const token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
  db().tokens[token] = u.id
  return { status: true, message: 'Login successful.', data: { user: userOut(u), token, token_type: 'Bearer' } }
})
route('post', 'auth/register', ({ body }) => {
  const e = {}
  if (!body.name?.trim()) e.name = 'The name field is required.'
  if (!emailOk(body.email)) e.email = 'The email must be a valid email address.'
  else if (db().users.some((u) => u.email === lc(body.email).trim())) e.email = 'The email has already been taken.'
  if (!body.password || body.password.length < 8) e.password = 'The password must be at least 8 characters.'
  else if (body.password !== body.password_confirmation) e.password = 'The password confirmation does not match.'
  if (!['candidate', 'employer', 'admin'].includes(body.role)) e.role = 'Please choose an account type.'
  if (Object.keys(e).length) invalid(e)
  const u = { id: nextId('users'), name: body.name.trim(), email: lc(body.email).trim(), password: body.password, role: body.role, status: 'active', phone: '', avatar: null, created_at: now() }
  db().users.push(u)
  return { status: true, message: 'Account created successfully.', data: { user: userOut(u) } }
})
route('post', 'auth/logout', ({ token }) => { delete db().tokens[token]; return { status: true, message: 'Logged out.' } })
route('post', 'forgetpassword', ({ body }) => {
  const u = db().users.find((x) => x.email === lc(body.email).trim())
  if (!u) invalid({ email: "We can't find a user with that email address." })
  const token = Math.random().toString(36).slice(2, 12)
  db().resets[token] = u.id
  return { status: true, message: `Mock mode: no email is sent. Open /reset-password/${token}?email=${u.email} to choose a new password.`, data: { token, reset_url: `/reset-password/${token}?email=${encodeURIComponent(u.email)}` } }
})
route('post', 'forgetpassword/{token}', ({ params, body }) => {
  const uid = db().resets[params.token]
  if (!uid) invalid({ email: 'This password reset link is invalid or has expired.' })
  if (!body.password || body.password.length < 8) invalid({ password: 'The password must be at least 8 characters.' })
  if (body.password !== body.password_confirmation) invalid({ password: 'The password confirmation does not match.' })
  user(uid).password = body.password; delete db().resets[params.token]
  return { status: true, message: 'Your password has been reset.' }
})

/* ---- public ---- */
route('get', 'jobs', ({ me, query: q }) => {
  let rows = db().jobs.filter(isLive)
  const kw = q.keyword || q.search || q.title
  if (kw) rows = rows.filter((j) => has(j.title, kw) || has(j.description, kw) || has(companyOf(j.company_id)?.name, kw))
  if (q.location) rows = rows.filter((j) => has(j.location, q.location))
  if (q.category_id) rows = rows.filter((j) => String(j.category_id) === String(q.category_id))
  if (q.job_type) rows = rows.filter((j) => j.job_type === q.job_type)
  if (q.company_id) rows = rows.filter((j) => String(j.company_id) === String(q.company_id))
  if (q.salary_min) rows = rows.filter((j) => Number(j.salary_max ?? j.salary_min) >= Number(q.salary_min))
  if (q.salary_max) rows = rows.filter((j) => Number(j.salary_min ?? 0) <= Number(q.salary_max))
  if (q.posted_within) rows = rows.filter((j) => Date.now() - new Date(j.created_at) <= Number(q.posted_within) * 86400000)
  rows = [...rows].sort(q.sort === 'salary' ? (a, b) => (b.salary_max || 0) - (a.salary_max || 0) : byNewest)
  return paginate(rows.map((j) => jobOut(j, me)), q)
})
route('get', 'jobs/{id}', ({ me, params }) => {
  const j = db().jobs.find((x) => x.id === Number(params.id))
  const mine = me && (me.role === 'admin' || j?.user_id === me.id)
  if (!j || (!isLive(j) && !mine && !['closed', 'paused'].includes(j.status))) fail(404, 'This job is no longer available.')
  return ok(jobOut(j, me))
})
route('get', 'companies', ({ me, query: q }) => {
  let rows = db().companies.filter((c) => me?.role === 'admin' || c.status === 'active')
  if (q.search) rows = rows.filter((c) => has(c.name, q.search) || has(c.industry, q.search) || has(c.location, q.search))
  if (q.status) rows = rows.filter((c) => c.status === q.status)
  return paginate([...rows].sort((a, b) => a.name.localeCompare(b.name)).map(companyOut), q)
})
route('get', 'job/categories', () => ({ status: true, data: db().categories.map((c) => ({ ...c, jobs_count: db().jobs.filter((j) => j.category_id === c.id && isLive(j)).length })) }))
route('post', 'job/categories', ({ me, body }) => {
  require(me, 'admin')
  const name = String(body.name || '').trim()
  if (!name) invalid({ name: 'The name field is required.' })
  if (db().categories.some((c) => lc(c.name) === lc(name))) invalid({ name: 'This category already exists.' })
  const c = { id: nextId('categories'), name, slug: lc(name).replace(/[^a-z]+/g, '-'), created_at: now() }
  db().categories.push(c); log(me, 'created', `Added the category “${name}”`, 'Category', c.id)
  return ok({ ...c, jobs_count: 0 }, 'Category created.')
})

/* ---- candidate ---- */
route('post', 'jobs/{id}/apply', ({ me, params, body }) => {
  require(me, 'candidate')
  const j = db().jobs.find((x) => x.id === Number(params.id))
  if (!j || !isLive(j)) fail(404, 'This job is no longer accepting applications.')
  if (db().applications.some((a) => a.job_id === j.id && a.user_id === me.id)) fail(409, 'You have already applied for this job.')
  const cv = db().cvs.find((c) => c.user_id === me.id && c.is_current)
  if (!cv) invalid({ cv: 'Upload a CV before applying.' })
  const t = now()
  const a = { id: nextId('applications'), job_id: j.id, user_id: me.id, cv_id: cv.id, cover_letter: body.cover_letter || null, status: 'applied', history: [{ id: nextId('history'), previous_status: null, new_status: 'applied', changed_by: { name: me.name }, created_at: t }], created_at: t, updated_at: t }
  db().applications.push(a); log(me, 'applied', `Applied for “${j.title}”`, 'Application', a.id)
  return ok(applicationOut(a, me), 'Application submitted.')
})
route('post', 'jobs/{id}/report', ({ me, params, body }) => {
  require(me, 'candidate')
  const j = db().jobs.find((x) => x.id === Number(params.id)) || fail(404, 'Job not found.')
  if (!String(body.reason || '').trim()) invalid({ reason: 'Please tell us what is wrong.' })
  const r = { id: nextId('reports'), job_id: j.id, user_id: me.id, reason: body.reason.trim(), status: 'pending', reviewer: null, reviewed_at: null, created_at: now() }
  db().reports.push(r); log(me, 'reported', `Reported the job “${j.title}”`, 'Report', r.id)
  return ok(r, 'Thanks — our team will review this job.')
})
route('get', 'candidate/profile', ({ me }) => {
  require(me, 'candidate')
  const p = db().profiles.find((x) => x.user_id === me.id)
  if (!p) fail(404, 'Profile not found.')
  return ok(profileOut(p))
})
route('post', 'candidate/profile', ({ me, body }) => {
  require(me, 'candidate')
  const e = {}
  if (!String(body.name || '').trim()) e.name = 'The name field is required.'
  if (body.linkedin && !/^https?:\/\/.+/.test(body.linkedin)) e.linkedin = 'The LinkedIn link must be a valid URL.'
  if (Object.keys(e).length) invalid(e)
  let p = db().profiles.find((x) => x.user_id === me.id)
  if (!p) { p = { id: nextId('profiles'), user_id: me.id, created_at: now() }; db().profiles.push(p) }
  Object.assign(p, { name: body.name.trim(), summary: body.summary || '', location: body.location || '', linkedin: body.linkedin || '', skills: body.skills || [], education: body.education || [], experience: body.experience || [], updated_at: now() })
  if (p.name !== me.name) me.name = p.name
  return ok(profileOut(p), 'Profile saved.')
})
route('delete', 'candidate/profile', ({ me }) => {
  require(me, 'candidate')
  db().profiles = db().profiles.filter((p) => p.user_id !== me.id)
  return { status: true, message: 'Profile deleted.' }
})
route('get', 'candidate/cvs', ({ me }) => { require(me, 'candidate'); return ok(db().cvs.filter((c) => c.user_id === me.id).sort(byNewest).map(cvOut)) })
route('post', 'candidate/cv', async ({ me, files }) => {
  require(me, 'candidate')
  const f = files.attachment
  if (!f) invalid({ attachment: 'Please choose a PDF file.' })
  if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) invalid({ attachment: 'The CV must be a PDF file.' })
  if (f.size > 5 * 1024 * 1024) invalid({ attachment: 'The CV must not be larger than 5 MB.' })
  const data = f.size < 900000 ? await toDataUrl(f) : null
  const mine = db().cvs.filter((c) => c.user_id === me.id)
  const cv = { id: nextId('cvs'), user_id: me.id, original_name: f.name, size: f.size, mime: 'application/pdf', is_current: !mine.some((c) => c.is_current), data, created_at: now() }
  db().cvs.push(cv)
  return ok(cvOut(cv), 'CV uploaded.')
})
route('get', 'candidate/cv/{id}', ({ me, params }) => {
  require(me, 'candidate')
  const cv = db().cvs.find((c) => c.id === Number(params.id) && c.user_id === me.id) || fail(404, 'CV not found.')
  return fileAnswer(cv)
})
route('delete', 'candidate/cv/{id}', ({ me, params }) => {
  require(me, 'candidate')
  const cv = db().cvs.find((c) => c.id === Number(params.id) && c.user_id === me.id) || fail(404, 'CV not found.')
  db().cvs = db().cvs.filter((c) => c !== cv)
  if (cv.is_current) { const next = db().cvs.filter((c) => c.user_id === me.id).sort(byNewest)[0]; if (next) next.is_current = true }
  return { status: true, message: 'CV deleted.' }
})
route('post', 'candidate/cv/current/{id}', ({ me, params }) => {
  require(me, 'candidate')
  const cv = db().cvs.find((c) => c.id === Number(params.id) && c.user_id === me.id) || fail(404, 'CV not found.')
  db().cvs.filter((c) => c.user_id === me.id).forEach((c) => { c.is_current = c === cv })
  return ok(cvOut(cv), 'Current CV updated.')
})
route('get', 'candidate/applications', ({ me, query: q }) => {
  require(me, 'candidate')
  const all = db().applications.filter((a) => a.user_id === me.id)
  const status_counts = Object.fromEntries(['applied', 'under_review', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'].map((s) => [s, all.filter((a) => a.status === s).length]))
  const rows = (q.status ? all.filter((a) => a.status === q.status) : all).sort(byNewest).map((a) => applicationOut(a, me))
  return paginate(rows, q, { status_counts })
})
route('get', 'candidate/applications/{id}', ({ me, params }) => {
  require(me, 'candidate')
  const a = db().applications.find((x) => x.id === Number(params.id) && x.user_id === me.id) || fail(404, 'Application not found.')
  return ok(applicationOut(a, me))
})
route('get', 'candidate/saved-jobs', ({ me, query: q }) => {
  require(me, 'candidate')
  const rows = db().saved.filter((s) => s.user_id === me.id).sort(byNewest).map((s) => db().jobs.find((j) => j.id === s.job_id)).filter(Boolean).map((j) => jobOut(j, me))
  return paginate(rows, q)
})
route('post', 'candidate/saved-jobs/{id}', ({ me, params }) => {
  require(me, 'candidate')
  const id = Number(params.id)
  if (!db().jobs.some((j) => j.id === id)) fail(404, 'Job not found.')
  if (!db().saved.some((s) => s.user_id === me.id && s.job_id === id)) db().saved.push({ user_id: me.id, job_id: id, created_at: now() })
  return { status: true, message: 'Job saved.' }
})
route('delete', 'candidate/saved-jobs/{id}', ({ me, params }) => {
  require(me, 'candidate')
  db().saved = db().saved.filter((s) => !(s.user_id === me.id && s.job_id === Number(params.id)))
  return { status: true, message: 'Job removed from saved.' }
})

/* ---- employer ---- */
const needCompany = (me) => myCompany(me) || fail(403, 'Create your company profile before managing jobs.')
const myJob = (me, id) => db().jobs.find((j) => j.id === Number(id) && j.user_id === me.id) || fail(404, 'Job not found.')
const myApplication = (me, id) => {
  const a = db().applications.find((x) => x.id === Number(id)) || fail(404, 'Application not found.')
  myJob(me, a.job_id); return a
}
route('get', 'employer/jobs', ({ me, query: q }) => {
  require(me, 'employer'); needCompany(me)
  let rows = db().jobs.filter((j) => j.user_id === me.id)
  if (q.search) rows = rows.filter((j) => has(j.title, q.search))
  return paginate(rows.sort(byNewest).map((j) => jobOut(j, me)), q)
})
route('post', 'employer/jobs', ({ me, body }) => {
  require(me, 'employer'); const c = needCompany(me)
  validateJob(body)
  const t = now()
  const j = { id: nextId('jobs'), company_id: c.id, user_id: me.id, ...body, status: 'pending', approved_at: null, rejection_reason: null, created_at: t, updated_at: t }
  db().jobs.push(j); log(me, 'created', `Posted the job “${j.title}”`, 'Job', j.id)
  return ok(jobOut(j, me), 'Job posted. It will go live after an admin approves it.')
})
route('put', 'employer/jobs/{id}', ({ me, params, body }) => {
  require(me, 'employer')
  const j = myJob(me, params.id); validateJob(body)
  Object.assign(j, body, { updated_at: now() })
  log(me, 'updated', `Edited the job “${j.title}”`, 'Job', j.id)
  return ok(jobOut(j, me), 'Job updated.')
})
route('delete', 'employer/jobs/{id}', ({ me, params }) => {
  require(me, 'employer')
  const j = myJob(me, params.id)
  db().jobs = db().jobs.filter((x) => x !== j)
  db().applications = db().applications.filter((a) => a.job_id !== j.id)
  db().saved = db().saved.filter((s) => s.job_id !== j.id)
  log(me, 'deleted', `Deleted the job “${j.title}”`, 'Job', j.id)
  return { status: true, message: 'Job deleted.' }
})
route('patch', 'employer/jobs/{id}/status', ({ me, params, body }) => {
  require(me, 'employer')
  const j = myJob(me, params.id)
  const to = body.status === 'open' ? 'approved' : body.status
  if (!['approved', 'paused', 'closed'].includes(to)) invalid({ status: 'Invalid status.' })
  if (j.status === 'pending' || j.status === 'rejected' || j.status === 'removed') fail(409, 'Only approved jobs can be paused or reopened.')
  j.status = to; j.updated_at = now()
  return ok(jobOut(j, me), 'Job status updated.')
})
route('patch', 'employer/jobs/{id}/close', ({ me, params }) => {
  require(me, 'employer')
  const j = myJob(me, params.id); j.status = 'closed'; j.updated_at = now()
  return ok(jobOut(j, me), 'Job closed.')
})
route('get', 'employer/jobs/{id}/applications', ({ me, params, query: q }) => {
  require(me, 'employer')
  const j = myJob(me, params.id)
  let rows = db().applications.filter((a) => a.job_id === j.id)
  if (q.status) rows = rows.filter((a) => a.status === q.status)
  return paginate(rows.sort(byNewest).map((a) => applicationOut(a, me)), q)
})
route('get', 'employer/applications/{id}', ({ me, params }) => { require(me, 'employer'); return ok(applicationOut(myApplication(me, params.id), me)) })
route('patch', 'employer/applications/{id}/status', ({ me, params, body }) => {
  require(me, 'employer')
  const a = myApplication(me, params.id)
  const STATUSES = ['applied', 'under_review', 'shortlisted', 'interview', 'offered', 'hired', 'rejected']
  if (!STATUSES.includes(body.status)) invalid({ status: 'Invalid status.' })
  if (a.status !== body.status) {
    const job = db().jobs.find((j) => j.id === a.job_id)
    a.history.push({ id: nextId('history'), previous_status: a.status, new_status: body.status, changed_by: { name: me.name }, created_at: now() })
    a.status = body.status; a.updated_at = now()
    notify(a.user_id, { application_id: a.id, job_title: job.title, status: body.status })
    log(me, 'updated', `Moved ${user(a.user_id).name} to ${body.status.replace('_', ' ')} for “${job.title}”`, 'Application', a.id)
  }
  return ok(applicationOut(a, me), 'Status updated.')
})
route('get', 'employer/applications/{id}/cv', ({ me, params }) => {
  require(me, 'employer')
  const a = myApplication(me, params.id)
  const cv = db().cvs.find((c) => c.id === a.cv_id) || fail(404, 'This applicant has no CV.')
  return fileAnswer(cv)
})
route('get', 'employer/statistics', ({ me }) => {
  require(me, 'employer')
  const jobs = db().jobs.filter((j) => j.user_id === me.id), ids = new Set(jobs.map((j) => j.id))
  const apps = db().applications.filter((a) => ids.has(a.job_id))
  return ok({ total_jobs: jobs.length, open_jobs: jobs.filter((j) => j.status === 'approved').length, pending_jobs: jobs.filter((j) => j.status === 'pending').length, total_applications: apps.length })
})

/* ---- company ---- */
route('get', 'company/profile', ({ me }) => {
  require(me, 'employer')
  const c = myCompany(me); if (!c) fail(404, 'Company profile not found.')
  return ok(companyOut(c))
})
route('post', 'company/profile', async ({ me, body, files }) => {
  require(me, 'employer')
  const e = {}
  if (!String(body.name || '').trim()) e.name = 'The company name is required.'
  if (body.website && !/^https?:\/\/.+\..+/.test(body.website)) e.website = 'The website must be a valid URL (https://…).'
  if (files.logo && !/^image\/(jpeg|png|webp)$/.test(files.logo.type)) e.logo = 'The logo must be a JPG, PNG or WEBP image.'
  if (files.logo && files.logo.size > 2 * 1024 * 1024) e.logo = 'The logo must not be larger than 2 MB.'
  if (Object.keys(e).length) invalid(e)
  let c = myCompany(me)
  if (!c) { c = { id: nextId('companies'), user_id: me.id, status: 'active', logo: null, created_at: now() }; db().companies.push(c) }
  Object.assign(c, { name: body.name.trim(), description: body.description || '', website: body.website || '', location: body.location || '', industry: body.industry || '' })
  if (files.logo) c.logo = await shrinkImage(files.logo)
  return ok(companyOut(c), 'Company profile saved.')
})
route('get', 'company/logo', ({ me }) => {
  require(me, 'employer')
  const c = myCompany(me)
  if (!c?.logo) fail(404, 'No logo.')
  return blobAnswer(dataUrlToBlob(c.logo))
})
route('delete', 'company/logo', ({ me }) => { require(me, 'employer'); const c = myCompany(me); if (c) c.logo = null; return { status: true, message: 'Logo removed.' } })
route('patch', 'company/{id}/status', ({ me, params, body }) => {
  require(me, 'admin')
  const c = companyOf(params.id) || fail(404, 'Company not found.')
  if (!['active', 'inactive', 'suspended'].includes(body.status)) invalid({ status: 'Invalid status.' })
  c.status = body.status; log(me, 'updated', `Set ${c.name} to ${body.status}`, 'Company', c.id)
  return ok(companyOut(c), 'Company status updated.')
})

/* ---- settings ---- */
route('get', 'users/avatar', ({ me }) => { require(me); if (!me.avatar) fail(404, 'No avatar.'); return blobAnswer(dataUrlToBlob(me.avatar)) })
route('post', 'users/avatar', async ({ me, files }) => {
  require(me)
  const f = files.avatar
  if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type)) invalid({ avatar: 'The avatar must be a JPG, PNG or WEBP image.' })
  if (f.size > 2 * 1024 * 1024) invalid({ avatar: 'The avatar must not be larger than 2 MB.' })
  me.avatar = await shrinkImage(f)
  return ok({ avatar_url: me.avatar }, 'Profile photo updated.')
})
route('delete', 'users/avatar/remove', ({ me }) => { require(me); me.avatar = null; return { status: true, message: 'Profile photo removed.' } })
route('post', 'change-password', ({ me, body }) => {
  require(me)
  if (body.old_password !== me.password) invalid({ old_password: 'Your current password is incorrect.' })
  if (!body.new_password || body.new_password.length < 8) invalid({ new_password: 'The new password must be at least 8 characters.' })
  if (body.new_password === body.old_password) invalid({ new_password: 'The new password must be different from the current one.' })
  me.password = body.new_password
  return { status: true, message: 'Password changed.' }
})

/* ---- notifications ---- */
route('get', 'notifications', ({ me, query: q }) => {
  require(me)
  const all = db().notifications.filter((n) => n.user_id === me.id).sort(byNewest)
  return paginate(all, q, { unread_count: all.filter((n) => !n.read_at).length })
})
route('patch', 'notifications/{id}/read', ({ me, params }) => {
  require(me)
  const n = db().notifications.find((x) => String(x.id) === params.id && x.user_id === me.id) || fail(404, 'Notification not found.')
  n.read_at ||= now()
  return ok(n, 'Marked as read.')
})

/* ---- admin ---- */
route('get', 'admin/statistics', ({ me }) => {
  require(me, 'admin')
  const d = db()
  return ok({ users: d.users.length, companies: d.companies.length, jobs: d.jobs.length, pending_jobs: d.jobs.filter((j) => j.status === 'pending').length, applications: d.applications.length, reports: d.reports.filter((r) => r.status === 'pending').length })
})
route('get', 'admin/users', ({ me, query: q }) => {
  require(me, 'admin')
  let rows = db().users
  if (q.search) rows = rows.filter((u) => has(u.name, q.search) || has(u.email, q.search))
  if (q.role) rows = rows.filter((u) => u.role === q.role)
  if (q.status) rows = rows.filter((u) => u.status === q.status)
  return paginate([...rows].sort(byNewest).map(userOut), q)
})
route('get', 'admin/users/{id}', ({ me, params }) => { require(me, 'admin'); return ok(userOut(user(params.id) || fail(404, 'User not found.'))) })
function saveUser(me, u, body, isNew) {
  const e = {}
  if (!String(body.name || '').trim()) e.name = 'The name field is required.'
  if (!emailOk(body.email)) e.email = 'The email must be a valid email address.'
  else if (db().users.some((x) => x.email === lc(body.email).trim() && x !== u)) e.email = 'The email has already been taken.'
  if (isNew && (!body.password || body.password.length < 8)) e.password = 'The password must be at least 8 characters.'
  if (!isNew && body.password && body.password.length < 8) e.password = 'The password must be at least 8 characters.'
  if (Object.keys(e).length) invalid(e)
}
route('post', 'admin/users', ({ me, body }) => {
  require(me, 'admin'); saveUser(me, null, body, true)
  const u = { id: nextId('users'), name: body.name.trim(), email: lc(body.email).trim(), phone: body.phone || '', role: body.role || 'candidate', status: body.status || 'active', password: body.password, avatar: null, created_at: now() }
  db().users.push(u); log(me, 'created', `Created the user ${u.name}`, 'User', u.id)
  return ok(userOut(u), 'User created.')
})
route('put', 'admin/users/{id}', ({ me, params, body }) => {
  require(me, 'admin')
  const u = user(params.id) || fail(404, 'User not found.')
  if (body.status && Object.keys(body).length === 1) { if (u.id === me.id) fail(409, 'You cannot suspend your own account.'); u.status = body.status }
  else {
    saveUser(me, u, body, false)
    Object.assign(u, { name: body.name.trim(), email: lc(body.email).trim(), phone: body.phone ?? u.phone, role: body.role || u.role, status: body.status || u.status })
    if (body.password) u.password = body.password
  }
  log(me, 'updated', `Updated the user ${u.name}`, 'User', u.id)
  return ok(userOut(u), 'User updated.')
})
route('delete', 'admin/users/{id}', ({ me, params }) => {
  require(me, 'admin')
  const u = user(params.id) || fail(404, 'User not found.')
  if (u.id === me.id) fail(409, 'You cannot delete your own account.')
  db().users = db().users.filter((x) => x !== u); log(me, 'deleted', `Deleted the user ${u.name}`, 'User', u.id)
  return { status: true, message: 'User deleted.' }
})
route('get', 'admin/jobs', ({ me, query: q }) => {
  require(me, 'admin')
  let rows = db().jobs
  if (q.status && q.status !== 'all') rows = rows.filter((j) => j.status === q.status)
  if (q.search) rows = rows.filter((j) => has(j.title, q.search) || has(companyOf(j.company_id)?.name, q.search))
  return paginate([...rows].sort(byNewest).map((j) => jobOut(j, me)), q)
})
route('get', 'admin/jobs/{id}', ({ me, params }) => { require(me, 'admin'); return ok(jobOut(db().jobs.find((j) => j.id === Number(params.id)) || fail(404, 'Job not found.'), me)) })
route('patch', 'admin/jobs/{id}/status', ({ me, params, body }) => {
  require(me, 'admin')
  const j = db().jobs.find((x) => x.id === Number(params.id)) || fail(404, 'Job not found.')
  if (!['approved', 'rejected', 'removed'].includes(body.status)) invalid({ status: 'Invalid status.' })
  if (body.status !== 'approved' && !String(body.reason || '').trim()) invalid({ reason: 'Please give a reason.' })
  j.status = body.status; j.rejection_reason = body.status === 'approved' ? null : body.reason; j.updated_at = now()
  if (body.status === 'approved') j.approved_at = now()
  log(me, body.status, `${body.status[0].toUpperCase() + body.status.slice(1)} the job “${j.title}”`, 'Job', j.id)
  return ok(jobOut(j, me), 'Job status updated.')
})
const reportOut = (r) => ({ ...r, job: (() => { const j = db().jobs.find((x) => x.id === r.job_id); return j ? { id: j.id, title: j.title, status: j.status, company: companyOut(companyOf(j.company_id)) } : null })(), reporter: (({ id, name, email }) => ({ id, name, email }))(user(r.user_id) || { name: 'Deleted user' }), reported_by: user(r.user_id)?.name })
route('get', 'admin/reports', ({ me, query: q }) => {
  require(me, 'admin')
  let rows = db().reports
  if (q.status && q.status !== 'all') rows = rows.filter((r) => r.status === q.status)
  return paginate([...rows].sort(byNewest).map(reportOut), q)
})
route('patch', 'admin/reports/{id}', ({ me, params, body }) => {
  require(me, 'admin')
  const r = db().reports.find((x) => x.id === Number(params.id)) || fail(404, 'Report not found.')
  if (body.action === 'remove_job') { const j = db().jobs.find((x) => x.id === r.job_id); if (j) { j.status = 'removed'; j.rejection_reason = r.reason } r.status = 'resolved' }
  else if (body.action === 'dismiss') r.status = 'dismissed'
  else invalid({ action: 'Invalid action.' })
  r.reviewer = { name: me.name }; r.reviewed_at = now()
  log(me, 'updated', `${r.status === 'resolved' ? 'Removed a reported job' : 'Dismissed a report'}`, 'Report', r.id)
  return ok(reportOut(r), 'Report updated.')
})
route('get', 'admin/activity', ({ me, query: q }) => {
  require(me, 'admin')
  let rows = db().activity
  if (q.search) rows = rows.filter((a) => has(a.description, q.search) || has(a.causer?.name, q.search))
  return paginate([...rows].sort(byNewest), q)
})

/* --------------------------------------------------------------- files -- */
function toDataUrl(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file) }) }
async function shrinkImage(file) {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 320 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.85)
  } catch { return toDataUrl(file) }
}
export function dataUrlToBlob(u) {
  const [head, body = ''] = u.split(','), type = (head.match(/^data:([^;,]+)/) || [])[1] || 'application/octet-stream'
  const bin = atob(body), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i)
  return new Blob([a], { type })
}
const blobAnswer = (blob, headers = {}) => ({ __blob: blob, headers })
function fileAnswer(cv) {
  const owner = user(cv.user_id)
  const blob = cv.data ? dataUrlToBlob(cv.data) : pdfBlob(owner, db().profiles.find((p) => p.user_id === cv.user_id))
  return blobAnswer(blob, { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="${cv.original_name}"` })
}

/* --------------------------------------------------------------- entry -- */
export async function handle({ method, path, query, body, files, token }) {
  const me = token ? user(db().tokens[token]) || null : null
  if (token && !me) throw new HttpError(401, 'Unauthenticated.')
  for (const [m, re, fn] of R) {
    if (m !== method) continue
    const hit = path.match(re)
    if (!hit) continue
    const out = await fn({ me, params: hit.groups || {}, query, body, files, token })
    save()
    return out
  }
  throw new HttpError(404, `The route api/v1/${path} could not be found.`)
}
