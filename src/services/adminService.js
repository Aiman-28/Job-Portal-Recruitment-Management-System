import http, { cleanParams, one, page } from './http'
import { normalizeCategories, normalizeCategory } from '@/utils/categories'

/** Admin panel. */
export const adminService = {
  async statistics() {
    return one(await http.get('/admin/statistics'))
  },

  async listUsers(params) {
    return page(await http.get('/admin/users', { params: cleanParams(params) }))
  },
  async getUser(id) {
    return one(await http.get(`/admin/users/${id}`))
  },
  async createUser(payload) {
    return one(await http.post('/admin/users', payload))
  },
  async updateUser(id, payload) {
    return one(await http.put(`/admin/users/${id}`, payload))
  },
  deleteUser(id) {
    return http.delete(`/admin/users/${id}`)
  },

  /** GET api/v1/companies — all companies */
  async listCompanies(params) {
    return page(await http.get('/companies', { params: cleanParams(params) }))
  },
  /** PATCH api/v1/company/{company}/status  body: { status } */
  async updateCompany(id, payload) {
    return one(await http.patch(`/company/${id}/status`, { status: payload.status }))
  },

  /** GET api/v1/job/categories */
  async listCategories() {
    return normalizeCategories(page(await http.get('/job/categories')).items)
  },
  /** POST api/v1/job/categories (admin only) */
  async createCategory(payload) {
    return normalizeCategory(one(await http.post('/job/categories', payload)))
  },

  async listJobs(params) {
    return page(await http.get('/admin/jobs', { params: cleanParams(params) }))
  },
  async getJob(id) {
    return one(await http.get(`/admin/jobs/${id}`))
  },
  /** status: approved | rejected | removed */
  async setJobStatus(id, status, reason) {
    return one(await http.patch(`/admin/jobs/${id}/status`, cleanParams({ status, reason })))
  },

  async listReports(params) {
    return page(await http.get('/admin/reports', { params: cleanParams(params) }))
  },
  /** action: dismiss | remove_job */
  async resolveReport(id, action) {
    return one(await http.patch(`/admin/reports/${id}`, { action }))
  },

  async listActivity(params) {
    return page(await http.get('/admin/activity', { params: cleanParams(params) }))
  },
}
