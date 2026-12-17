/**
 * Job-related calls grouped by audience. Public search lives in publicService,
 * employer CRUD in employerService and moderation in adminService; this module
 * re-exports them so pages can import job operations from one place.
 */
import { publicService } from './publicService'
import { employerService } from './employerService'
import { adminService } from './adminService'
import { candidateService } from './candidateService'

export const jobService = {
  search: publicService.listJobs,
  get: publicService.getJob,
  save: candidateService.saveJob,
  unsave: candidateService.unsaveJob,
  apply: candidateService.apply,
  report: candidateService.reportJob,
  employer: {
    list: employerService.listJobs,
    get: employerService.getJob,
    create: employerService.createJob,
    update: employerService.updateJob,
    remove: employerService.deleteJob,
  },
  admin: {
    list: adminService.listJobs,
    get: adminService.getJob,
    setStatus: adminService.setJobStatus,
  },
}
