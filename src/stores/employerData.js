import { defineStore } from 'pinia'
import { employerService } from '@/services/employerService'
import { useAuthStore } from './auth'

/** Jobs + applicants shared by notifications, interviews, analytics and tools. */
let inFlight = null
let generation = 0 // a reset or account switch makes older responses stale

export const useEmployerDataStore = defineStore('employerData', {
  state: () => ({ owner: '', jobs: [], candidates: [], failed: 0, loaded: false, loading: false, error: null, candidatesError: null }),
  getters: {
    toReview: (s) => s.candidates.filter((a) => a.status === 'applied'),
  },
  actions: {
    reset() {
      inFlight = null
      generation++
      this.$reset()
    },
    /** Pass `jobs` when the page has just loaded them, so they are not fetched twice. */
    load({ jobs } = {}) {
      const owner = String(useAuthStore().user?.id ?? useAuthStore().user?.email ?? '')
      if (owner !== this.owner) { this.reset(); this.owner = owner }
      if (inFlight) return inFlight
      this.loading = true
      this.error = null
      this.candidatesError = null
      const mine = ++generation
      inFlight = (async () => {
        try {
          const list = jobs || (await employerService.listAllJobs())
          if (mine !== generation) return
          this.jobs = list
          try {
            const { items, failed } = await employerService.listAllCandidates(list)
            if (mine !== generation) return
            this.candidates = items
            this.failed = failed
          } catch (e) {
            this.candidates = []
            this.candidatesError = e
          }
          this.loaded = true
        } catch (e) {
          this.error = e
        } finally {
          if (mine === generation) { inFlight = null; this.loading = false }
        }
      })()
      return inFlight
    },
    publish(jobs, candidates) {
      this.jobs = jobs
      this.candidates = candidates
      this.candidatesError = null
      this.loaded = true
    },
    setStatus(applicationId, status) {
      const found = this.candidates.find((a) => a.id === applicationId)
      if (found) found.status = status
    },
  },
})
