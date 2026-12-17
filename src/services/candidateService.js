import http, { cleanParams, one, page, toFormData } from './http'
import { filenameFromDisposition, saveBlob } from '@/utils/files'
import { unwrapEntity } from '@/utils/entity'

/** CANDIDATE — profile, CVs, applications, saved jobs, reports. */
export const candidateService = {
  /** GET api/v1/candidate/profile -> profile object or null when not created yet */
  async getProfile() {
    try {
      return unwrapEntity((await http.get('/candidate/profile')).data, ['profile', 'candidate_profile', 'candidate'])
    } catch (e) {
      if (e.status === 404) return null
      throw e
    }
  },
  /** POST api/v1/candidate/profile — payload must match the agreed schema exactly */
  async saveProfile(payload) {
    return unwrapEntity((await http.post('/candidate/profile', payload)).data, ['profile', 'candidate_profile', 'candidate'])
  },
  /** DELETE api/v1/candidate/profile */
  deleteProfile() {
    return http.delete('/candidate/profile')
  },

  /** GET api/v1/candidate/cvs */
  async listCvs() {
    return page(await http.get('/candidate/cvs')).items
  },
  /** POST api/v1/candidate/cv (multipart: attachment, PDF ≤ 5 MB) */
  async uploadCv(file, onUploadProgress) {
    return one(await http.post('/candidate/cv', toFormData({ attachment: file }), { onUploadProgress }))
  },
  /** GET api/v1/candidate/cv/{id} as a blob (no public file URLs) */
  async getCvBlob(id) {
    const res = await http.get(`/candidate/cv/${id}`, { responseType: 'blob' })
    let blob = res.data
    if (blob && blob.type && !blob.type.includes('pdf') && blob.type !== 'application/octet-stream') {
      // Some APIs answer with JSON containing a URL; refuse to treat that as the file.
      throw Object.assign(new Error('The server did not return a PDF file.'), { status: 0 })
    }
    if (blob && blob.type !== 'application/pdf') blob = new Blob([blob], { type: 'application/pdf' })
    return { blob, filename: filenameFromDisposition(res.headers?.['content-disposition'], `cv-${id}.pdf`) }
  },
  async downloadCv(id, name) {
    const { blob, filename } = await this.getCvBlob(id)
    saveBlob(blob, name || filename)
  },
  /** Open the PDF in a new tab for preview. */
  async previewCv(id) {
    const tab = window.open('', '_blank')
    try {
      const { blob } = await this.getCvBlob(id)
      const url = URL.createObjectURL(blob)
      if (tab) tab.location.href = url
      else window.location.assign(url)
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (e) {
      tab?.close()
      throw e
    }
  },
  /** DELETE api/v1/candidate/cv/{id} */
  deleteCv(id) {
    return http.delete(`/candidate/cv/${id}`)
  },
  /** POST api/v1/candidate/cv/current/{id} */
  setCurrentCv(id) {
    return http.post(`/candidate/cv/current/${id}`)
  },

  /* ---- Applications / saved jobs / reports (endpoints to be confirmed with backend) ---- */
  async apply(jobId, { cover_letter }) {
    return one(await http.post(`/jobs/${jobId}/apply`, { cover_letter: cover_letter || null }))
  },
  async listApplications(params) {
    return page(await http.get('/candidate/applications', { params: cleanParams(params) }))
  },
  async getApplication(id) {
    return one(await http.get(`/candidate/applications/${id}`))
  },
  async listSavedJobs(params) {
    return page(await http.get('/candidate/saved-jobs', { params: cleanParams(params) }))
  },
  saveJob(jobId) {
    return http.post(`/candidate/saved-jobs/${jobId}`)
  },
  unsaveJob(jobId) {
    return http.delete(`/candidate/saved-jobs/${jobId}`)
  },
  reportJob(jobId, reason) {
    return http.post(`/jobs/${jobId}/report`, { reason })
  },
}

/* ---------- helpers shared by pages ---------- */
export const cvName = (cv) => cv?.original_name || cv?.file_name || cv?.name || cv?.title || (cv?.id ? `CV #${cv.id}` : 'CV')
export const cvIsCurrent = (cv) => cv?.is_current === true || cv?.is_current === 1 || cv?.is_current === '1' || cv?.current === true
export const cvDate = (cv) => cv?.uploaded_at || cv?.created_at || cv?.updated_at
