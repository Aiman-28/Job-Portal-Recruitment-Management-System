import http, { cleanParams, one, page } from './http'
import { downloadFile } from './download'

/**
 * Employer area. Jobs use the agreed endpoints (GET/POST /employer/jobs, PUT/DELETE /employer/jobs/{job}).
 * Applicants, status pipeline and statistics endpoints are still to be confirmed with the backend team.
 */
/** Only these 9 fields are sent when creating/updating a job. */
export const JOB_FIELDS = ['title', 'description', 'requirements', 'category_id', 'job_type', 'location', 'salary_min', 'salary_max', 'deadline']
export function jobPayload(f) {
  return {
    title: String(f.title ?? '').trim(),
    description: String(f.description ?? '').trim(),
    requirements: String(f.requirements ?? '').trim(),
    category_id: f.category_id === '' || f.category_id == null ? null : Number(f.category_id),
    job_type: f.job_type,
    location: String(f.location ?? '').trim(),
    salary_min: f.salary_min === '' || f.salary_min == null ? null : Number(f.salary_min),
    salary_max: f.salary_max === '' || f.salary_max == null ? null : Number(f.salary_max),
    deadline: f.deadline,
  }
}

/** Accept "Under Review" / "under-review" and candidate data sent as `user`. */
function normalizeApplication(a) {
  if (!a || typeof a !== 'object') return a
  const status = String(a.status || 'applied').trim().toLowerCase().replace(/[\s-]+/g, '_')
  return { ...a, status, candidate: a.candidate || a.user || a.candidate_profile?.user }
}

export const employerService = {
  /** GET api/v1/employer/jobs */
  async listJobs(params) {
    return page(await http.get('/employer/jobs', { params: cleanParams(params) }))
  },
  /**
   * There is no "show one job" endpoint, so the job is found in GET /employer/jobs
   * (following pagination). Throws a 404-style error when it isn't one of yours.
   */
  async getJob(id) {
    for (let p = 1; p <= 20; p++) {
      const { items, meta } = await this.listJobs({ page: p, per_page: 100 })
      const job = items.find((j) => String(j.id) === String(id))
      if (job) return job
      if (p >= meta.last_page) break
    }
    throw Object.assign(new Error('Job not found.'), { status: 404, errors: {} })
  },
  /** Every job of this employer (follows pagination) — the Jobs page filters and sorts them. */
  async listAllJobs() {
    let all = []
    for (let p = 1; p <= 20; p++) {
      const { items, meta } = await this.listJobs({ page: p, per_page: 100 })
      all = all.concat(items)
      if (p >= meta.last_page) break
    }
    return all
  },
  /** Pause / reopen. Needs backend support: see config.features.jobPause. */
  async setJobStatus(id, status) {
    return one(await http.patch(`/employer/jobs/${id}/status`, { status }))
  },
  /**
   * There is no "all candidates" endpoint, so applications are collected job by job
   * (four jobs at a time). `failed` counts jobs whose applicants could not be loaded.
   */
  async listAllCandidates(jobs) {
    const items = []
    let failed = 0
    let firstError = null
    for (let i = 0; i < jobs.length; i += 4) {
      await Promise.all(jobs.slice(i, i + 4).map(async (job) => {
        try {
          for (let p = 1; p <= 20; p++) {
            const res = await this.listApplicants(job.id, { page: p, per_page: 100 })
            items.push(...res.items.map((a) => ({ ...a, job: { id: job.id, title: job.title } })))
            if (p >= res.meta.last_page) break
          }
        } catch (e) { failed++; firstError ??= e }
      }))
    }
    if (jobs.length && failed === jobs.length) throw firstError
    items.sort((x, y) => String(y.created_at || '').localeCompare(String(x.created_at || '')))
    return { items, failed }
  },
  /** POST api/v1/employer/jobs */
  async createJob(form) {
    return one(await http.post('/employer/jobs', jobPayload(form)))
  },
  /** PUT api/v1/employer/jobs/{job} */
  async updateJob(id, form) {
    return one(await http.put(`/employer/jobs/${id}`, jobPayload(form)))
  },
  /** DELETE api/v1/employer/jobs/{job} */
  deleteJob(id) {
    return http.delete(`/employer/jobs/${id}`)
  },

  /** PATCH api/v1/employer/jobs/{job}/close */
  async closeJob(id) {
    return one(await http.patch(`/employer/jobs/${id}/close`))
  },

  /** Applicants for one job (also feeds the Kanban board). */
  async listApplicants(jobId, params = {}) {
    const result = page(await http.get(`/employer/jobs/${jobId}/applications`, { params: cleanParams(params) }))
    return { ...result, items: result.items.map(normalizeApplication) }
  },
  async getApplication(id) {
    return normalizeApplication(one(await http.get(`/employer/applications/${id}`)))
  },
  /** Single status service used by both the dropdown and the Kanban board. */
  async updateApplicationStatus(id, status) {
    return one(await http.patch(`/employer/applications/${id}/status`, { status }))
  },
  downloadApplicantCv(applicationId, name) {
    return downloadFile(`/employer/applications/${applicationId}/cv`, name || 'candidate-cv.pdf')
  },

  async statistics() {
    return one(await http.get('/employer/statistics'))
  },
}
