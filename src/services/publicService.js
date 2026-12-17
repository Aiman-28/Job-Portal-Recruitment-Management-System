import http, { cleanParams, one, page } from './http'
import { normalizeCategories } from '@/utils/categories'
import { normalizeCompany } from './companyService'

/** Public data: jobs, companies and job categories (GET api/v1/job/categories). */
export const publicService = {
  async listJobs(params) {
    return page(await http.get('/jobs', { params: cleanParams(params) }))
  },
  async getJob(id) {
    return one(await http.get(`/jobs/${id}`))
  },
  async listCompanies(params) {
    return page(await http.get('/companies', { params: cleanParams(params) }))
  },
  /** There is no "show company" endpoint: the company is found in GET api/v1/companies (following pages). */
  async getCompany(id) {
    for (let p = 1; p <= 20; p++) {
      const { items, meta } = await this.listCompanies({ page: p, per_page: 100 })
      const found = items.find((c) => String(c.id) === String(id))
      if (found) return normalizeCompany(found)
      if (p >= meta.last_page) break
    }
    throw Object.assign(new Error('Company not found.'), { status: 404, errors: {} })
  },
  async listCategories() {
    const res = await http.get('/job/categories')
    return normalizeCategories(page(res).items)
  },
}
