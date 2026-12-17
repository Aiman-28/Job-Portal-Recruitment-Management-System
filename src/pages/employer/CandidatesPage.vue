<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import ScheduleModal from '@/components/employer/ScheduleModal.vue'
import { useEmployerDataStore } from '@/stores/employerData'
import { saveCsv } from '@/utils/employer'
import StatusSelect from '@/components/applications/StatusSelect.vue'
import { useAsync } from '@/composables/useAsync'
import { useStatusUpdate } from '@/composables/useStatusUpdate'
import { useToastStore } from '@/stores/toast'
import { employerService } from '@/services/employerService'
import { APPLICATION_STATUSES, APPLICATION_STATUS_MAP } from '@/utils/constants'
import { formatDate } from '@/utils/format'

/** Every applicant across all of the employer's jobs, filtered by stage, job and name. */
const PER_PAGE = 15
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { changeStatus, pending } = useStatusUpdate()
const downloading = ref(null)
const jobs = ref([])
const shared = useEmployerDataStore()
const data = useAsync(async () => {
  jobs.value = await employerService.listAllJobs()
  const result = await employerService.listAllCandidates(jobs.value)
  shared.publish(jobs.value, result.items) // keeps notifications and scheduling up to date
  return result
})
const scheduling = ref(null) // application id
onMounted(data.run)

const q = (key) => String(route.query[key] || '')
const stage = computed(() => (APPLICATION_STATUS_MAP[q('stage')] ? q('stage') : ''))
const jobId = computed(() => q('job'))
const search = computed(() => q('search'))
function setQuery(patch) {
  const next = { ...route.query, page: undefined, ...patch }
  Object.keys(next).forEach((k) => { if (!next[k]) delete next[k] })
  router.replace({ query: next })
}

const version = ref(0) // bumps after a status change so counts and lists recompute
const all = computed(() => (version.value, data.data.value?.items || []))
const scoped = computed(() => {
  const term = search.value.trim().toLowerCase()
  return all.value.filter((a) => (!jobId.value || String(a.job.id) === jobId.value)
    && (!term || `${a.candidate?.name} ${a.candidate?.email}`.toLowerCase().includes(term)))
})
const stageCount = (s) => (version.value, s ? scoped.value.filter((a) => a.status === s).length : scoped.value.length)
const filtered = computed(() => (version.value, stage.value ? scoped.value.filter((a) => a.status === stage.value) : [...scoped.value]))
const meta = computed(() => {
  const total = filtered.value.length
  const last = Math.max(1, Math.ceil(total / PER_PAGE))
  const current = Math.min(last, Math.max(1, parseInt(q('page'), 10) || 1))
  return { current_page: current, last_page: last, per_page: PER_PAGE, total }
})
const rows = computed(() => (version.value, filtered.value.slice((meta.value.current_page - 1) * PER_PAGE, meta.value.current_page * PER_PAGE)))

async function move(app, next) {
  if (app.status === next) return
  try {
    const updated = await changeStatus(app, next)
    app.status = updated.status ? String(updated.status).toLowerCase().replace(/[\s-]+/g, '_') : next
    version.value++
    shared.setStatus(app.id, app.status)
  } catch { /* toast shown by useStatusUpdate */ }
}
async function download(app) {
  downloading.value = app.id
  try { await employerService.downloadApplicantCv(app.id, `${app.candidate?.name || 'candidate'}-cv.pdf`) } catch (e) { toast.error(e.message, 'Download failed') } finally { downloading.value = null }
}
function exportCsv() {
  saveCsv('candidates.csv', ['Name', 'Email', 'Job', 'Applied', 'Status'],
    filtered.value.map((a) => [a.candidate?.name, a.candidate?.email, a.job.title, formatDate(a.created_at), APPLICATION_STATUS_MAP[a.status]?.label || a.status]))
}
</script>

<template>
  <div>
    <PageHeader title="Candidates" subtitle="Everyone who applied to your jobs.">
      <AppButton variant="secondary" icon="download" :disabled="!filtered.length" @click="exportCsv">Export CSV</AppButton>
    </PageHeader>

    <div class="tabs mb-3" role="tablist">
      <button role="tab" class="tab" :aria-selected="!stage" :class="{ active: !stage }" @click="setQuery({ stage: '' })">All<span v-if="data.data.value" class="count">{{ stageCount('') }}</span></button>
      <button v-for="s in APPLICATION_STATUSES" :key="s.value" role="tab" class="tab" :aria-selected="stage === s.value" :class="{ active: stage === s.value }" @click="setQuery({ stage: s.value })">
        {{ s.label }}<span v-if="data.data.value" class="count">{{ stageCount(s.value) }}</span>
      </button>
    </div>

    <div class="filters mb-3">
      <label class="input-group search"><AppIcon name="search" class="icon" /><input class="input" :value="search" placeholder="Search by name or email" aria-label="Search candidates" @input="setQuery({ search: $event.target.value })" /></label>
      <select class="select" aria-label="Job" :value="jobId" @change="setQuery({ job: $event.target.value })">
        <option value="">All jobs</option>
        <option v-for="j in jobs" :key="j.id" :value="String(j.id)">{{ j.title }}</option>
      </select>
    </div>

    <SkeletonBlock v-if="data.loading.value" variant="table" :count="5" />
    <ErrorState v-else-if="data.error.value" class="card" :error="data.error.value" :retry="data.run" not-found-title="Applicants API not available" not-found-message="The server has no endpoint for job applications yet." />
    <template v-else>
      <div v-if="data.data.value?.failed" class="alert alert-warning mb-3"><AppIcon name="alert-triangle" />Applicants for {{ data.data.value.failed }} job(s) could not be loaded.</div>
      <div v-if="!rows.length" class="card">
        <EmptyState icon="users" :title="all.length ? 'No candidates match' : 'No applicants available'" :message="all.length ? 'Try another stage, job or search term.' : jobs.length ? 'Applications will appear here as candidates apply.' : 'Post a job to view and manage your applicants here.'">
          <AppButton v-if="!jobs.length" :to="{ name: 'employer.job-create' }" icon="plus">Post a job</AppButton>
        </EmptyState>
      </div>
      <template v-else>
        <div class="card table-wrap">
          <table class="table">
            <thead><tr><th>Name</th><th>Job</th><th class="hide-md">Date applied</th><th>Status</th><th>Interested?</th><th class="actions">Actions</th></tr></thead>
            <tbody>
              <tr v-for="a in rows" :key="`${a.job.id}-${a.id}`">
                <td>
                  <div class="row" style="--gap: 12px; flex-wrap: nowrap">
                    <UserAvatar :user="a.candidate" />
                    <div style="min-width: 0">
                      <RouterLink :to="{ name: 'employer.application', params: { id: a.id } }" class="strong">{{ a.candidate?.name || 'Applicant' }}</RouterLink>
                      <p class="xs muted truncate">{{ a.candidate?.email }}</p>
                    </div>
                  </div>
                </td>
                <td><RouterLink :to="{ name: 'employer.applicants', params: { id: a.job.id } }" class="small">{{ a.job.title }}</RouterLink></td>
                <td class="hide-md small">{{ formatDate(a.created_at) }}</td>
                <td style="min-width: 160px"><StatusSelect :model-value="a.status" size="sm" :disabled="pending.has(a.id)" @change="(s) => move(a, s)" /></td>
                <td>
                  <div class="row" style="--gap: 6px; flex-wrap: nowrap">
                    <button type="button" class="quick yes" :class="{ on: a.status === 'shortlisted' }" :disabled="pending.has(a.id)" title="Shortlist" :aria-label="`Shortlist ${a.candidate?.name}`" @click="move(a, 'shortlisted')"><AppIcon name="check" :size="16" /></button>
                    <button type="button" class="quick no" :class="{ on: a.status === 'rejected' }" :disabled="pending.has(a.id)" title="Reject" :aria-label="`Reject ${a.candidate?.name}`" @click="move(a, 'rejected')"><AppIcon name="x" :size="16" /></button>
                  </div>
                </td>
                <td class="actions"><AppButton size="sm" variant="ghost" icon="calendar" icon-only title="Schedule interview" :aria-label="`Schedule interview with ${a.candidate?.name}`" :disabled="a.status === 'rejected'" @click="scheduling = a.id" /><AppButton size="sm" variant="ghost" icon="download" icon-only title="Download CV" :aria-label="`Download CV of ${a.candidate?.name}`" :loading="downloading === a.id" @click="download(a)" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <PaginationBar class="mt-3" :meta="meta" @change="(p) => router.push({ query: { ...route.query, page: p } })" />
      </template>
    </template>
    <ScheduleModal :open="scheduling !== null" :application-id="scheduling" @close="scheduling = null" @saved="data.run()" />
  </div>
</template>

<style scoped>
.filters { display: flex; gap: 10px; flex-wrap: wrap; }
.filters .search { flex: 1 1 260px; }
.filters .search .input { width: 100%; }
.filters .select { width: auto; min-width: 220px; }
.quick { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; border: 1px solid var(--border-strong); background: var(--surface); cursor: pointer; }
.quick:disabled { opacity: .5; cursor: wait; }
.yes:hover, .yes.on { background: var(--success-bg); border-color: var(--success); color: var(--success); }
.no:hover, .no.on { background: var(--danger-bg); border-color: var(--danger); color: var(--danger); }
@media (max-width: 900px) { .hide-md { display: none; } }
@media (max-width: 720px) { .filters .select { width: 100%; min-width: 0; } }
</style>
