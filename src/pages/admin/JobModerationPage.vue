<script setup>
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useUrlList } from '@/composables/useUrlList'
import { useConfirm } from '@/composables/useConfirm'
import { useToastStore } from '@/stores/toast'
import { adminService } from '@/services/adminService'
import { JOB_STATUSES } from '@/utils/constants'
import { formatDate, formatSalary, jobTypeLabel } from '@/utils/format'

const toast = useToastStore()
const confirm = useConfirm()
const { list, filters, search, load, set, goPage } = useUrlList((p) => adminService.listJobs(p), { keys: ['status'], defaults: { status: 'pending' } })
const busy = ref(null)
const detail = ref(null)
const detailOpen = ref(false)
const detailLoading = ref(false)
const detailError = ref(null)

async function openDetail(job) {
  detail.value = job
  detailOpen.value = true
  detailLoading.value = true
  detailError.value = null
  try { detail.value = await adminService.getJob(job.id) } catch (e) { detailError.value = e } finally { detailLoading.value = false }
}

const ACTIONS = {
  approved: { title: 'Approve this job?', message: 'It will appear on the public job board immediately.', confirmText: 'Approve', tone: 'primary', done: 'Job approved and published.' },
  rejected: { title: 'Reject this job?', message: 'The employer will see it as rejected and can edit and resubmit it.', confirmText: 'Reject', tone: 'danger', input: { label: 'Reason for the employer', placeholder: 'e.g. Salary range missing, description too short…', required: true }, done: 'Job rejected.' },
  removed: { title: 'Remove this job?', message: 'Removed jobs are hidden everywhere and cannot be restored by the employer.', confirmText: 'Remove', tone: 'danger', input: { label: 'Reason (optional)', placeholder: 'Internal note' }, done: 'Job removed.' },
}

async function moderate(job, status) {
  const cfg = ACTIONS[status]
  const res = await confirm({ ...cfg, title: `${cfg.title.replace('this job', `“${job.title}”`)}` })
  if (!res) return
  busy.value = job.id
  try {
    const updated = await adminService.setJobStatus(job.id, status, res.value)
    Object.assign(job, updated && typeof updated === 'object' ? updated : { status })
    if (detail.value?.id === job.id) Object.assign(detail.value, { status })
    toast.success(cfg.done)
    if (filters.value.status && filters.value.status !== status) load()
    detailOpen.value = false
  } catch (e) { toast.error(e.message, 'Moderation failed') } finally { busy.value = null }
}
</script>

<template>
  <div>
    <PageHeader title="Job moderation" subtitle="Approve, reject or remove job postings." />
    <div class="row-between mb-3">
      <div class="tabs grow">
        <button v-for="s in JOB_STATUSES" :key="s.value" class="tab" :class="{ active: filters.status === s.value }" @click="set({ status: s.value })">{{ s.label.replace(' review', '') }}</button>
        <button class="tab" :class="{ active: filters.status === 'all' }" @click="set({ status: 'all' })">All</button>
      </div>
      <label class="input-group" style="width: 240px"><AppIcon name="search" class="icon" /><input v-model="search" class="input" placeholder="Search title or company" aria-label="Search jobs" /></label>
    </div>

    <SkeletonBlock v-if="list.loading.value" variant="table" :count="6" />
    <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="load" />
    <div v-else-if="!list.data.value?.items.length" class="card">
      <EmptyState :icon="filters.status === 'pending' ? 'check-circle' : 'briefcase'" :title="filters.status === 'pending' ? 'All caught up' : 'No jobs here'" :message="filters.status === 'pending' ? 'There are no jobs waiting for review.' : 'No jobs match this filter.'" />
    </div>
    <template v-else>
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>Job</th><th class="hide-md">Submitted</th><th>Status</th><th class="actions">Actions</th></tr></thead>
          <tbody>
            <tr v-for="job in list.data.value.items" :key="job.id">
              <td>
                <div class="row" style="--gap: 10px; flex-wrap: nowrap">
                  <CompanyLogo :company="job.company" size="sm" />
                  <div style="min-width: 0"><button class="linkish strong small" @click="openDetail(job)">{{ job.title }}</button><p class="xs muted">{{ job.company?.name }} · {{ job.category?.name || '—' }}</p></div>
                </div>
              </td>
              <td class="hide-md small">{{ formatDate(job.updated_at || job.created_at) }}</td>
              <td><StatusBadge kind="job" :status="job.status" /></td>
              <td class="actions">
                <div class="row" style="--gap: 4px; justify-content: flex-end; flex-wrap: nowrap">
                  <AppButton size="sm" variant="ghost" icon="eye" icon-only aria-label="Review" @click="openDetail(job)" />
                  <AppButton v-if="job.status !== 'approved' && job.status !== 'removed'" size="sm" variant="success" icon="check" :loading="busy === job.id" @click="moderate(job, 'approved')">Approve</AppButton>
                  <AppButton v-if="job.status === 'pending'" size="sm" variant="danger-soft" :disabled="busy === job.id" @click="moderate(job, 'rejected')">Reject</AppButton>
                  <AppButton v-if="job.status !== 'removed'" size="sm" variant="ghost" icon="trash" icon-only aria-label="Remove" :disabled="busy === job.id" @click="moderate(job, 'removed')" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar class="mt-3" :meta="list.data.value.meta" @change="goPage" />
    </template>

    <AppModal v-model:open="detailOpen" :title="detail?.title" :subtitle="detail?.company?.name" size="lg">
      <div v-if="detailLoading" class="stack"><div class="skeleton" style="height: 18px; width: 40%" /><div class="skeleton" style="height: 120px" /></div>
      <ErrorState v-else-if="detailError" :error="detailError" compact />
      <div v-else-if="detail" class="stack">
        <div class="row"><StatusBadge kind="job" :status="detail.status" /><span class="chip">{{ jobTypeLabel(detail.job_type) }}</span><span class="chip">{{ detail.location }}</span><span class="chip">{{ formatSalary(detail.salary_min, detail.salary_max) }}</span><span class="chip">Deadline {{ formatDate(detail.deadline) }}</span></div>
        <div><h3>Description</h3><p class="prose small mt-1">{{ detail.description }}</p></div>
        <div v-if="detail.requirements"><h3>Requirements</h3><p class="prose small mt-1">{{ Array.isArray(detail.requirements) ? detail.requirements.join('\n') : detail.requirements }}</p></div>
      </div>
      <template v-if="detail && !detailLoading" #footer>
        <AppButton v-if="detail.status !== 'removed'" variant="ghost" icon="trash" :disabled="busy === detail.id" @click="moderate(detail, 'removed')">Remove</AppButton>
        <AppButton v-if="detail.status === 'pending'" variant="danger-soft" :disabled="busy === detail.id" @click="moderate(detail, 'rejected')">Reject</AppButton>
        <AppButton v-if="detail.status !== 'approved' && detail.status !== 'removed'" variant="success" icon="check" :loading="busy === detail.id" @click="moderate(detail, 'approved')">Approve</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.linkish { border: 0; background: none; padding: 0; color: var(--primary); cursor: pointer; text-align: left; }
@media (max-width: 900px) { .hide-md { display: none; } }
</style>
