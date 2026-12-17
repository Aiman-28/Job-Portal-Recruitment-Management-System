import { defineStore } from 'pinia'
import { publicService } from '@/services/publicService'
import { normalizeCategory } from '@/utils/categories'

export { normalizeCategory }

/** Job categories (GET api/v1/job/categories), cached for filters and the job form. */
export const useCategoryStore = defineStore('categories', {
  state: () => ({ items: [], loaded: false, loading: false, error: null }),
  actions: {
    async load(force = false) {
      if ((this.loaded && !force) || this.loading) return
      this.loading = true
      this.error = null
      try {
        this.items = await publicService.listCategories()
        this.loaded = true
      } catch (e) {
        this.error = e
      } finally {
        this.loading = false
      }
    },
    invalidate() { this.loaded = false },
  },
})
