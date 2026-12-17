<script setup>
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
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
import { REPORT_STATUSES } from '@/utils/constants'
import { formatDateTime } from '@/utils/format'

const toast = useToastStore()
const confirm = useConfirm()
const { list, filters, load, set, goPage } = useUrlList((p) => adminService.listReports(p), { keys: ['status'], defaults: { status: 'pending' } })
const busy = ref(null)

async function resolve(r, action) {
  const removing = action === 'remove_job'
  const ok = await confirm({
    title: removing ? 'Remove the reported job?' : 'Dismiss this report?',
    message: removing ? `“${r.job?.title}” will be removed from the platform and the report marked as resolved.` : 'The job stays live and the report is closed.',
    confirmText: removing ? 'Remove job' : 'Dismiss', tone: removing ? 'danger' : 'primary',
  })
  if (!ok) return
  busy.value = r.id
  try {
    await adminService.resolveReport(r.id, action)
    toast.success(removing ? 'Job removed and report resolved.' : 'Report dismissed.')
    load()
  } catch (e) { toast.error(e.message) } finally { busy.value = null }
}
</script>

<template>
  <div>
    <PageHeader title="Reported jobs" subtitle="Reports submitted by candidates about suspicious or inappropriate listings." />
    <div class="tabs mb-4">
      <button v-for="s in REPORT_STATUSES" :key="s.value" class="tab" :class="{ active: filters.status === s.value }" @click="set({ status: s.value })">{{ s.label }}</button>
    </div>

    <SkeletonBlock v-if="list.loading.value" variant="list" :count="4" />
    <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="load" />
    <div v-else-if="!list.data.value?.items.length" class="card">
      <EmptyState icon="flag" :title="filters.status === 'pending' ? 'No pending reports' : 'Nothing here'" :message="filters.status === 'pending' ? 'Everything has been reviewed.' : ''" />
    </div>
    <template v-else>
      <div class="stack" style="--gap: 12px">
        <article v-for="r in list.data.value.items" :key="r.id" class="card card-body report">
          <div class="row-between">
            <div>
              <RouterLink v-if="r.job" :to="{ name: 'job-details', params: { id: r.job.id } }" target="_blank" class="strong">{{ r.job.title }}</RouterLink>
              <span v-else class="strong muted">Job unavailable</span>
              <p class="xs muted">{{ r.job?.company?.name }} · reported by {{ r.reporter?.name || r.reported_by?.name || 'a candidate' }} · {{ formatDateTime(r.created_at) }}</p>
            </div>
            <div class="row" style="--gap: 6px"><StatusBadge kind="report" :status="r.status" /><StatusBadge v-if="r.job?.status" kind="job" :status="r.job.status" /></div>
          </div>
          <blockquote class="reason">{{ r.reason }}</blockquote>
          <div v-if="r.status === 'pending'" class="row" style="justify-content: flex-end; --gap: 8px">
            <AppButton size="sm" variant="secondary" :disabled="busy === r.id" @click="resolve(r, 'dismiss')">Dismiss</AppButton>
            <AppButton size="sm" variant="danger" icon="trash" :loading="busy === r.id" :disabled="r.job?.status === 'removed'" @click="resolve(r, 'remove_job')">Remove job</AppButton>
          </div>
          <p v-else class="xs muted">Reviewed {{ r.reviewed_at ? formatDateTime(r.reviewed_at) : '' }}<template v-if="r.reviewer?.name"> by {{ r.reviewer.name }}</template></p>
        </article>
      </div>
      <PaginationBar class="mt-3" :meta="list.data.value.meta" @change="goPage" />
    </template>
  </div>
</template>

<style scoped>
.report { display: flex; flex-direction: column; gap: 12px; }
.reason { margin: 0; padding: 12px 14px; background: var(--surface-2); border-left: 3px solid var(--danger); border-radius: 8px; color: var(--text-2); font-size: .92rem; white-space: pre-line; }
</style>
