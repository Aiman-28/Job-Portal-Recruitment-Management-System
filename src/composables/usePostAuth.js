import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useIntendedStore } from '@/stores/intended'
import { useToastStore } from '@/stores/toast'
import { candidateService } from '@/services/candidateService'
import { isAuthPath, safeRedirect } from '@/utils/redirect'
import { titleCase } from '@/utils/format'

/**
 * Decides where a user goes after login / registration / email verification,
 * and resumes a guest's intended Save or Apply action.
 */
export function usePostAuth() {
  const router = useRouter()
  const auth = useAuthStore()
  const intended = useIntendedStore()
  const toast = useToastStore()

  async function resume(redirectQuery) {
    intended.reload()
    const intent = intended.intent

    // 2) A pending Save / Apply action from guest mode.
    if (intent?.action && intent.jobId) {
      const back = safeRedirect(intent.path, '/jobs')
      intended.clear()

      if (!auth.isCandidate) {
        toast.warning(
          `You are signed in as ${titleCase(auth.role)}. Only candidate accounts can ${intent.action === 'apply' ? 'apply for' : 'save'} jobs.`,
          'Action not available',
        )
        return router.replace(back)
      }

      if (intent.action === 'save') {
        try {
          await candidateService.saveJob(intent.jobId)
          toast.success(`${intent.jobTitle || 'Job'} saved to your list.`, 'Job saved')
        } catch (e) {
          if (e.status === 409 || e.status === 422) toast.info('This job is already in your saved list.')
          else toast.error(e.message, 'Could not save job')
        }
        return router.replace(back)
      }

      if (intent.action === 'apply') {
        // The job page opens the apply form so the candidate can confirm and submit.
        const target = router.resolve(back)
        return router.replace({ path: target.path, query: { ...target.query, action: 'apply' } })
      }
    }

    // 3) A plain return path (?redirect=/...) or the role's home.
    const redirect = Array.isArray(redirectQuery) ? redirectQuery[0] : redirectQuery
    if (redirect && !isAuthPath(redirect)) {
      const safe = safeRedirect(redirect, null)
      if (safe) {
        const resolved = router.resolve(safe)
        const roles = resolved.meta?.roles
        if (resolved.name !== 'not-found' && (!roles || roles.includes(auth.role))) {
          return router.replace(safe)
        }
      }
    }
    return router.replace(auth.homeRoute)
  }

  return { resume }
}
