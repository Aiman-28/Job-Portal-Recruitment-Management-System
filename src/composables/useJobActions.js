import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useIntendedStore } from '@/stores/intended'
import { useToastStore } from '@/stores/toast'
import { candidateService } from '@/services/candidateService'
import { titleCase } from '@/utils/format'

/**
 * Save / Apply / Report entry points shared by job cards and the job page.
 * Guests are sent to Login with their intent remembered; other roles get a clear message.
 */
export function useJobActions() {
  const auth = useAuthStore()
  const intended = useIntendedStore()
  const toast = useToastStore()
  const router = useRouter()
  const route = useRoute()
  const savingIds = ref(new Set())

  function requireCandidate(action, job) {
    if (!auth.isAuthenticated) {
      intended.remember({ path: route.fullPath, action, jobId: job.id, jobTitle: job.title })
      toast.info(`Sign in or create a candidate account to ${action === 'apply' ? 'apply for' : 'save'} this job.`)
      router.push({ name: 'login', query: { redirect: route.fullPath } })
      return false
    }
    if (!auth.isCandidate) {
      toast.warning(`Only candidate accounts can ${action === 'apply' ? 'apply for' : action} jobs. You are signed in as ${titleCase(auth.role)}.`, 'Not available')
      return false
    }
    return true
  }

  /** Toggle saved state. Returns the new saved state (or the old one on failure). */
  async function toggleSave(job) {
    if (!requireCandidate('save', job)) return job.is_saved
    if (savingIds.value.has(job.id)) return job.is_saved
    savingIds.value = new Set(savingIds.value).add(job.id)
    const wasSaved = !!job.is_saved
    job.is_saved = !wasSaved
    try {
      if (wasSaved) await candidateService.unsaveJob(job.id)
      else await candidateService.saveJob(job.id)
      toast.success(wasSaved ? 'Removed from saved jobs.' : 'Saved — find it under Saved Jobs.')
    } catch (e) {
      if (!wasSaved && e.status === 409) {
        job.is_saved = true
      } else {
        job.is_saved = wasSaved
        toast.error(e.message, 'Could not update saved jobs')
      }
    } finally {
      const next = new Set(savingIds.value)
      next.delete(job.id)
      savingIds.value = next
    }
    return job.is_saved
  }

  return { requireCandidate, toggleSave, savingIds }
}
