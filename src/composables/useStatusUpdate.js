import { ref } from 'vue'
import { employerService } from '@/services/employerService'
import { useToastStore } from '@/stores/toast'
import { APPLICATION_STATUS_MAP } from '@/utils/constants'

/**
 * One status-change flow for every UI (dropdown, Kanban drag, detail page).
 * Resolves with the updated application, or throws so callers can roll back.
 */
export function useStatusUpdate() {
  const toast = useToastStore()
  const pending = ref(new Set())

  async function changeStatus(application, nextStatus, { silent = false } = {}) {
    if (!application || application.status === nextStatus) return application // same status: no request, no history
    pending.value = new Set(pending.value).add(application.id)
    try {
      const updated = await employerService.updateApplicationStatus(application.id, nextStatus)
      if (!silent) toast.success(`${application.candidate?.name || 'Applicant'} moved to ${APPLICATION_STATUS_MAP[nextStatus]?.label}. The candidate has been notified.`, 'Status updated')
      return updated && typeof updated === 'object' ? updated : { ...application, status: nextStatus }
    } catch (e) {
      toast.error(e.message, 'Status not changed')
      throw e
    } finally {
      const next = new Set(pending.value)
      next.delete(application.id)
      pending.value = next
    }
  }

  return { changeStatus, pending }
}
