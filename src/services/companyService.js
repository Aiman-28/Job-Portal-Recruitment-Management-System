import http, { toFormData } from './http'
import { unwrapEntity } from '@/utils/entity'
import { fetchImage } from './media'

/** Accept company_name / about / company_website style fields too. */
export function normalizeCompany(c) {
  if (!c) return null
  return {
    ...c,
    name: c.name ?? c.company_name ?? '',
    description: c.description ?? c.about ?? c.company_description ?? '',
    website: c.website ?? c.company_website ?? c.url ?? '',
    location: c.location ?? c.address ?? c.city ?? '',
    industry: c.industry ?? c.sector ?? '',
  }
}

/** COMPANY — employer's own company profile and logo. */
export const companyService = {
  /** GET api/v1/company/profile -> company or null when not created yet */
  async getProfile() {
    try {
      return normalizeCompany(unwrapEntity((await http.get('/company/profile')).data, ['company', 'profile']))
    } catch (e) {
      if (e.status === 404) return null
      throw e
    }
  },
  /**
   * POST api/v1/company/profile — create or update. Sent as multipart/form-data
   * so the logo can travel in the same request when one is chosen.
   */
  async saveProfile({ name, description, website, location, industry, logo }, onUploadProgress) {
    const fd = toFormData({ name, description: description ?? '', website: website ?? '', location: location ?? '', industry: industry ?? '' })
    if (logo instanceof File) fd.append('logo', logo)
    return normalizeCompany(unwrapEntity((await http.post('/company/profile', fd, { onUploadProgress })).data, ['company', 'profile']))
  },
  /** GET api/v1/company/logo -> image URL or null */
  getLogo() {
    return fetchImage('/company/logo')
  },
  /** DELETE api/v1/company/logo */
  removeLogo() {
    return http.delete('/company/logo')
  },
}
