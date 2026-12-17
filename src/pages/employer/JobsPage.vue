<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useAsync } from '@/composables/useAsync'
import { useConfirm } from '@/composables/useConfirm'
import { useToastStore } from '@/stores/toast'
import { employerService } from '@/services/employerService'
import { companyService } from '@/services/companyService'
import { config } from '@/utils/config'
import { useHiringStore } from '@/stores/hiring'
import { useEmployerDataStore } from '@/stores/employerData'
import { JOB_TABS } from '@/utils/employerTabs'
import { jobState as stateOf, isJobClosed as isClosed, JOB_STATE_LABEL as STATE_LABEL } from '@/utils/employer'
import { deadlineLabel, formatDate, jobTypeLabel } from '@/utils/format'

/**
 * Jobs page: filter chips (needs review, status, title, location, date, tag), sortable columns,
 * a status menu per job, a ⋮ actions menu and bulk actions. Filters and page live in the URL
 * (/employer/jobs?status=open,paused).
 */
const PER_PAGE = 10
const STATUS_FILTERS = [
  { value: 'open,paused', label: 'Open and paused' },
  { value: 'open', label: 'Open' },
  { value: 'pending', label: 'Pending review' },
  { value: 'closed', label: 'Closed' },
  { value: 'all', label: 'All statuses' },
]

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const confirm = useConfirm()
const jobs = useAsync(() => employerService.listAllJobs())
const company = useAsync(() => companyService.getProfile())
const selected = ref(new Set())
const busy = ref(new Set())
const menu = ref(null) // { job, top, left }

const hiring = useHiringStore()
const data = useEmployerDataStore()
const inTab = (job, tab) => (tab === 'all' ? true : tab === 'closed' ? isClosed(job) : tab === 'open,paused' ? !isClosed(job) : stateOf(job) === tab)
/** New applications (still "Applied") per job. */
const reviewByJob = computed(() => data.toReview.reduce((m, a) => ({ ...m, [a.job.id]: (m[a.job.id] || 0) + 1 }), {}))
const tagsOf = (job) => hiring.jobTags[job.id] || []

const q = (key) => String(route.query[key] || '')
const tab = computed(() => {
  const s = q('status')
  if (['closed', 'all', 'open', 'pending'].includes(s)) return s
  return 'open,paused'
})
const search = computed(() => q('search'))
const place = computed(() => q('location'))
const posted = computed(() => q('posted'))
const tag = computed(() => q('tag'))
const review = computed(() => q('review') === '1')
const sortKey = computed(() => (['title', 'status'].includes(q('sort')) ? q('sort') : 'date'))
const sortDir = computed(() => (q('dir') === 'asc' || q('dir') === 'desc' ? q('dir') : sortKey.value === 'date' ? 'desc' : 'asc'))

function setQuery(patch) {
  const next = { ...route.query, page: undefined, ...patch }
  Object.keys(next).forEach((k) => { if (!next[k]) delete next[k] })
  router.replace({ query: next })
}
function sortBy(key) {
  const dir = sortKey.value === key ? (sortDir.value === 'asc' ? 'desc' : 'asc') : key === 'date' ? 'desc' : 'asc'
  setQuery({ sort: key, dir })
}
const ariaSort = (key) => (sortKey.value === key ? (sortDir.value === 'asc' ? 'ascending' : 'descending') : 'none')

const all = computed(() => jobs.data.value || [])
const locations = computed(() => [...new Set(all.value.map((j) => j.location).filter(Boolean))].sort())
const count = (t) => all.value.filter((j) => inTab(j, t)).length
const reviewJobs = computed(() => all.value.filter((j) => reviewByJob.value[j.id]).length)

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  const since = posted.value ? Date.now() - Number(posted.value) * 86400000 : null
  const list = all.value.filter((j) => {
    if (!inTab(j, tab.value)) return false
    if (review.value && !reviewByJob.value[j.id]) return false
    if (tag.value && !tagsOf(j).includes(tag.value)) return false
    if (term && !`${j.title} ${j.location}`.toLowerCase().includes(term)) return false
    if (place.value && j.location !== place.value) return false
    if (since && !(new Date(j.created_at).getTime() >= since)) return false
    return true
  })
  const value = { date: (j) => String(j.created_at || ''), title: (j) => String(j.title || '').toLowerCase(), status: stateOf }[sortKey.value]
  const way = sortDir.value === 'asc' ? 1 : -1
  return list.sort((a, b) => value(a).localeCompare(value(b)) * way)
})
const meta = computed(() => {
  const total = filtered.value.length
  const last = Math.max(1, Math.ceil(total / PER_PAGE))
  const current = Math.min(last, Math.max(1, parseInt(q('page'), 10) || 1))
  return { current_page: current, last_page: last, per_page: PER_PAGE, total }
})
const rows = computed(() => filtered.value.slice((meta.value.current_page - 1) * PER_PAGE, meta.value.current_page * PER_PAGE))
const applied = computed(() => [search.value, place.value, posted.value, tag.value, review.value, tab.value !== 'all'].filter(Boolean).length)
const clearFilters = () => setQuery({ search: '', location: '', posted: '', tag: '', review: '', status: 'all' })

// A selection never carries over to rows the user can no longer see.
watch(() => route.query, () => { selected.value = new Set(); menu.value = null })
const allChecked = computed(() => rows.value.length > 0 && rows.value.every((j) => selected.value.has(j.id)))
function toggleAll() { selected.value = allChecked.value ? new Set() : new Set(rows.value.map((j) => j.id)) }
function toggle(id) { const n = new Set(selected.value); n.has(id) ? n.delete(id) : n.add(id); selected.value = n }
function mark(id, on) { const n = new Set(busy.value); on ? n.add(id) : n.delete(id); busy.value = n }

/* ---------- status, delete ---------- */
const canPause = config.features.jobPause
function options(job) {
  const now = stateOf(job)
  if (now === 'removed') return [{ value: 'removed', label: 'Removed' }]
  const list = [
    { value: 'open', label: 'Open', off: !canPause },
    { value: 'paused', label: 'Paused', off: !canPause },
    { value: 'closed', label: 'Closed' },
  ]
  if (!list.some((o) => o.value === now)) list.unshift({ value: now, label: STATE_LABEL[now] || now })
  return list.map((o) => ({ ...o, off: o.off && o.value !== now }))
}
async function applyStatus(job, next) {
  mark(job.id, true)
  try {
    if (next === 'closed') await employerService.closeJob(job.id)
    else await employerService.setJobStatus(job.id, next)
    job.status = next
    jobs.data.value = [...jobs.data.value]
    return true
  } catch (e) {
    toast.error(e.message, `Could not update “${job.title}”`)
    return false
  } finally { mark(job.id, false) }
}
async function onStatus(job, event) {
  const next = event.target.value
  event.target.value = stateOf(job) // keep showing the real status until the API agrees
  if (next === stateOf(job)) return
  if (next === 'closed' && !(await confirm({ title: 'Close this job?', message: `“${job.title}” will stop accepting applications.`, confirmText: 'Close job', tone: 'danger' }))) return
  if (await applyStatus(job, next)) toast.success(`Job status: ${STATE_LABEL[next]}.`)
}
async function removeJobs(list) {
  const one = list.length === 1
  const ok = await confirm({ title: one ? 'Delete this job?' : `Delete ${list.length} jobs?`, message: one ? `“${list[0].title}” will be removed from your list and the public board.` : 'These jobs will be removed from your list and the public board.', confirmText: 'Delete', tone: 'danger' })
  if (!ok) return
  let done = 0
  for (const job of list) {
    mark(job.id, true)
    try {
      await employerService.deleteJob(job.id)
      jobs.data.value = jobs.data.value.filter((j) => j.id !== job.id)
      data.jobs = data.jobs.filter((j) => j.id !== job.id)
      data.candidates = data.candidates.filter((a) => a.job.id !== job.id)
      done++
    } catch (e) { toast.error(e.message, `Could not delete “${job.title}”`) } finally { mark(job.id, false) }
  }
  selected.value = new Set()
  if (done) toast.success(done === 1 ? 'Job deleted.' : `${done} jobs deleted.`)
}
const chosen = () => all.value.filter((j) => selected.value.has(j.id))
async function closeSelected() {
  const list = chosen().filter((j) => !isClosed(j))
  if (!list.length) return toast.info('The selected jobs are already closed.')
  if (!(await confirm({ title: `Close ${list.length} job(s)?`, message: 'They will stop accepting applications.', confirmText: 'Close', tone: 'danger' }))) return
  let done = 0
  for (const job of list) if (await applyStatus(job, 'closed')) done++
  selected.value = new Set()
  if (done) toast.success(`${done} job(s) closed.`)
}

/* ---------- tags ---------- */
const tagging = ref(null) // job being tagged
const picked = ref([])
const newTag = ref('')
function openTags(job) { tagging.value = job; picked.value = [...tagsOf(job)]; newTag.value = '' }
function addTag() {
  const name = hiring.addTag(newTag.value)
  if (name && !picked.value.includes(name)) picked.value.push(name)
  newTag.value = ''
}
function saveTags() {
  if (newTag.value.trim()) addTag()
  hiring.setJobTags(tagging.value.id, picked.value)
  tagging.value = null
}

/* ---------- ⋮ menu (fixed position so the table's scroll area cannot clip it) ---------- */
function openMenu(job, event) {
  if (menu.value?.job.id === job.id) { menu.value = null; return }
  const box = event.currentTarget.getBoundingClientRect()
  const height = 270
  const top = box.bottom + height > window.innerHeight ? Math.max(8, box.top - height) : box.bottom + 4
  menu.value = { job, top, left: Math.max(8, box.right - 210) }
}
const closeMenu = () => { menu.value = null }
const onKey = (e) => { if (e.key === 'Escape') closeMenu() }
onMounted(() => {
  jobs.run().then((list) => { if (list) data.load({ jobs: list }) })
  company.run()
  document.addEventListener('click', closeMenu)
  document.addEventListener('keydown', onKey)
  window.addEventListener('scroll', closeMenu, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', closeMenu)
  document.removeEventListener('keydown', onKey)
  window.removeEventListener('scroll', closeMenu, true)
})
const needsCompany = computed(() => !company.loading.value && !company.error.value && company.data.value === null)
const applicants = (j) => j.applications_count ?? j.applicants_count ?? j.applications?.length ?? null
</script>

<template>
  <div>
    <SubNav title="Jobs" :tabs="JOB_TABS">
      <AppButton :to="{ name: 'employer.job-create' }" icon="plus">Post a job</AppButton>
    </SubNav>

    <div v-if="needsCompany" class="alert alert-warning mb-3">
      <AppIcon name="building" />
      <div class="row-between grow"><span><strong>Set up your company profile first.</strong> It is required before you can post jobs.</span><AppButton size="sm" :to="{ name: 'employer.company' }">Create company profile</AppButton></div>
    </div>

    <div class="filters mb-3">
      <button type="button" class="chipf review" :class="{ on: review }" :aria-pressed="review" :title="data.candidatesError ? 'Applications could not be loaded' : 'Jobs with applications you have not reviewed'" @click="setQuery({ review: review ? '' : '1' })">
        Needs review<span class="n">{{ data.loading && !data.loaded ? '…' : data.candidatesError ? '!' : reviewJobs }}</span>
      </button>
      <span class="divide" />
      <select class="select chipf" aria-label="Status" :value="tab" @change="setQuery({ status: $event.target.value })">
        <option v-for="t in STATUS_FILTERS" :key="t.value" :value="t.value">{{ t.label }}{{ jobs.data.value ? ` (${count(t.value)})` : '' }}</option>
      </select>
      <label class="input-group search"><AppIcon name="search" class="icon" /><input class="input chipf" :value="search" placeholder="Title or location" aria-label="Search jobs" @input="setQuery({ search: $event.target.value })" /></label>
      <select class="select chipf" aria-label="Location" :value="place" @change="setQuery({ location: $event.target.value })">
        <option value="">Location</option>
        <option v-for="l in locations" :key="l" :value="l">{{ l }}</option>
      </select>
      <select class="select chipf" aria-label="Date posted" :value="posted" @change="setQuery({ posted: $event.target.value })">
        <option value="">Posted any time</option>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last 90 days</option>
      </select>
      <select v-if="hiring.tags.length" class="select chipf" aria-label="Tag" :value="tag" @change="setQuery({ tag: $event.target.value })">
        <option value="">Tag</option>
        <option v-for="t in hiring.tags" :key="t" :value="t">{{ t }}</option>
      </select>
      <AppButton v-if="applied" variant="ghost" icon="x" @click="clearFilters">{{ applied }} filter{{ applied > 1 ? 's' : '' }} applied · Clear</AppButton>
      <span v-if="jobs.data.value" class="small muted results">{{ filtered.length }} result{{ filtered.length === 1 ? '' : 's' }}</span>
    </div>

    <SkeletonBlock v-if="jobs.loading.value" variant="table" :count="5" />
    <ErrorState v-else-if="jobs.error.value" class="card" :error="jobs.error.value" :retry="jobs.run">
      <AppButton v-if="jobs.error.value.status === 403" :to="{ name: 'employer.company' }">Set up company profile</AppButton>
    </ErrorState>
    <div v-else-if="!all.length" class="card">
      <EmptyState icon="briefcase" title="You haven't posted any jobs" message="Create your first posting. It will go live after a quick admin review.">
        <AppButton :to="{ name: 'employer.job-create' }" icon="plus">Post a job</AppButton>
      </EmptyState>
    </div>
    <div v-else-if="!rows.length" class="card">
      <EmptyState icon="filter" title="No jobs match" message="Try another status, search term or filter."><AppButton variant="secondary" @click="clearFilters">Show all jobs</AppButton></EmptyState>
    </div>
    <template v-else>
      <div v-if="selected.size" class="bulk mb-2">
        <span class="strong small">{{ selected.size }} selected</span>
        <AppButton size="sm" variant="secondary" icon="x-circle" @click="closeSelected">Close jobs</AppButton>
        <AppButton size="sm" variant="danger-soft" icon="trash" @click="removeJobs(chosen())">Delete</AppButton>
      </div>

      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th class="check"><input type="checkbox" :checked="allChecked" aria-label="Select all jobs on this page" @change="toggleAll" /></th>
              <th :aria-sort="ariaSort('title')"><button type="button" class="sort" @click="sortBy('title')">Job title<AppIcon name="chevron-down" :size="14" :class="{ on: sortKey === 'title', up: sortKey === 'title' && sortDir === 'asc' }" /></button></th>
              <th>Candidates</th>
              <th class="hide-md" :aria-sort="ariaSort('date')"><button type="button" class="sort" @click="sortBy('date')">Date posted<AppIcon name="chevron-down" :size="14" :class="{ on: sortKey === 'date', up: sortKey === 'date' && sortDir === 'asc' }" /></button></th>
              <th :aria-sort="ariaSort('status')"><button type="button" class="sort" @click="sortBy('status')">Job status<AppIcon name="chevron-down" :size="14" :class="{ on: sortKey === 'status', up: sortKey === 'status' && sortDir === 'asc' }" /></button></th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="job in rows" :key="job.id" :class="{ picked: selected.has(job.id) }">
              <td class="check"><input type="checkbox" :checked="selected.has(job.id)" :aria-label="`Select ${job.title}`" @change="toggle(job.id)" /></td>
              <td class="main-cell">
                <RouterLink :to="{ name: 'employer.applicants', params: { id: job.id } }" class="strong title">{{ job.title }}</RouterLink>
                <p class="small muted">{{ job.location || '—' }}</p>
                <p class="xs muted">{{ jobTypeLabel(job.job_type) }}<template v-if="job.deadline"> · {{ deadlineLabel(job.deadline) }}</template></p>
                <p v-if="tagsOf(job).length" class="tags"><span v-for="t in tagsOf(job)" :key="t" class="chip">{{ t }}</span></p>
                <p v-if="stateOf(job) === 'rejected' && job.rejection_reason" class="xs mt-1" style="color: var(--danger)">Reason: {{ job.rejection_reason }}</p>
              </td>
              <td>
                <RouterLink :to="{ name: 'employer.applicants', params: { id: job.id } }" class="cands">
                  <template v-if="applicants(job) !== null"><span class="num">{{ applicants(job) }}</span><span class="xs muted">applied</span></template>
                  <span v-else class="small strong">View</span>
                  <span v-if="reviewByJob[job.id]" class="new">{{ reviewByJob[job.id] }} new</span>
                </RouterLink>
              </td>
              <td class="hide-md small">{{ formatDate(job.created_at) }}</td>
              <td>
                <div class="status" :class="`st-${stateOf(job)}`">
                  <span class="dot" />
                  <select class="select" :value="stateOf(job)" :disabled="busy.has(job.id) || stateOf(job) === 'removed'" :aria-label="`Status of ${job.title}`" :title="canPause ? undefined : 'Open and Paused need a backend API that is not available yet'" @change="onStatus(job, $event)">
                    <option v-for="o in options(job)" :key="o.value" :value="o.value" :disabled="o.off">{{ o.label }}</option>
                  </select>
                </div>
              </td>
              <td class="actions">
                <button type="button" class="btn btn-ghost btn-icon btn-sm" :aria-label="`Actions for ${job.title}`" aria-haspopup="menu" :aria-expanded="menu?.job.id === job.id" :disabled="busy.has(job.id)" @click.stop="openMenu(job, $event)">
                  <span v-if="busy.has(job.id)" class="spinner" /><AppIcon v-else name="more" :size="18" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar class="mt-3" :meta="meta" @change="(p) => router.push({ query: { ...route.query, page: p } })" />
    </template>

    <Teleport to="body">
      <div v-if="menu" class="row-menu card" role="menu" :style="{ top: `${menu.top}px`, left: `${menu.left}px` }">
        <RouterLink role="menuitem" :to="{ name: 'employer.applicants', params: { id: menu.job.id } }"><AppIcon name="users" :size="16" />View candidates</RouterLink>
        <RouterLink role="menuitem" :to="{ name: 'employer.board', params: { id: menu.job.id } }"><AppIcon name="kanban" :size="16" />Hiring board</RouterLink>
        <RouterLink v-if="stateOf(menu.job) !== 'removed'" role="menuitem" :to="{ name: 'employer.job-edit', params: { id: menu.job.id } }"><AppIcon name="edit" :size="16" />Edit job</RouterLink>
        <RouterLink v-if="stateOf(menu.job) === 'open'" role="menuitem" :to="{ name: 'job-details', params: { id: menu.job.id } }"><AppIcon name="eye" :size="16" />View public job page</RouterLink>
        <button type="button" role="menuitem" @click="openTags(menu.job)"><AppIcon name="tag" :size="16" />Edit tags</button>
        <button type="button" role="menuitem" class="danger" @click="removeJobs([menu.job])"><AppIcon name="trash" :size="16" />Delete job</button>
      </div>
    </Teleport>

    <AppModal :open="!!tagging" title="Job tags" :subtitle="tagging?.title" size="sm" @update:open="(v) => { if (!v) tagging = null }">
      <p v-if="!hiring.tags.length" class="small muted mb-2">No tags yet. Type one below.</p>
      <div class="stack mb-3" style="--gap: 8px">
        <label v-for="t in hiring.tags" :key="t" class="checkbox"><input v-model="picked" type="checkbox" :value="t" />{{ t }}</label>
      </div>
      <form class="row" style="--gap: 8px; flex-wrap: nowrap" @submit.prevent="addTag">
        <input v-model="newTag" class="input" maxlength="30" placeholder="New tag, e.g. Urgent" aria-label="New tag" />
        <AppButton type="submit" variant="secondary">Add</AppButton>
      </form>
      <template #footer>
        <AppButton variant="secondary" @click="tagging = null">Cancel</AppButton>
        <AppButton @click="saveTags">Save tags</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.filters { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.filters .search { flex: 1 1 200px; max-width: 280px; }
.filters .search .input { width: 100%; }
.filters .select { width: auto; }
.chipf { height: 38px; border-radius: 10px; font-weight: 600; font-size: .86rem; }
.review { display: inline-flex; align-items: center; gap: 8px; padding: 0 14px; border: 1px solid var(--border-strong); background: var(--surface); cursor: pointer; }
.review.on { border-color: var(--primary); background: var(--primary-50); color: var(--primary); }
.review .n { background: #a3123a; color: #fff; border-radius: 99px; font-size: .7rem; padding: 0 7px; line-height: 17px; }
.divide { width: 1px; height: 24px; background: var(--border-strong); }
.results { margin-left: auto; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.new { font-size: .72rem; font-weight: 700; color: var(--primary); }
.bulk { display: flex; gap: 10px; align-items: center; padding: 8px 14px; border: 1px solid var(--primary-100); background: var(--primary-50); border-radius: var(--radius); }
.table-wrap { position: relative; } /* keeps the hidden "Actions" label inside the scroll area */
.check { width: 44px; }
.check input { width: 17px; height: 17px; accent-color: var(--primary); cursor: pointer; }
.picked { background: var(--primary-50); }
.main-cell { min-width: 220px; }
.title { font-size: .98rem; }
.sort { display: inline-flex; gap: 4px; align-items: center; background: none; border: 0; padding: 0; font: inherit; color: inherit; cursor: pointer; }
.sort .icon { opacity: .3; transition: transform .15s; }
.sort .icon.on { opacity: 1; }
.sort .icon.up { transform: rotate(180deg); }
.cands { display: inline-flex; flex-direction: column; line-height: 1.25; }
.num { font-size: 1.2rem; font-weight: 800; }
.status { display: flex; align-items: center; gap: 8px; }
.status .dot { width: 10px; height: 10px; border-radius: 50%; flex: none; background: var(--text-3); }
.st-open .dot { background: var(--success); }
.st-paused .dot, .st-pending .dot { background: #e0a100; }
.st-rejected .dot, .st-removed .dot { background: var(--danger); }
.status .select { min-width: 150px; height: 36px; }
.row-menu { position: fixed; z-index: 120; width: 210px; padding: 6px; box-shadow: var(--shadow-lg); display: flex; flex-direction: column; }
.row-menu > * { display: flex; gap: 10px; align-items: center; padding: 9px 10px; border: 0; background: none; border-radius: 8px; font-size: .88rem; font-weight: 600; color: var(--text); text-align: left; cursor: pointer; text-decoration: none; }
.row-menu > *:hover { background: var(--surface-2); }
.row-menu .danger { color: var(--danger); }
@media (max-width: 900px) { .hide-md { display: none; } }
@media (max-width: 720px) { .filters .select { flex: 1 1 140px; min-width: 0; } .filters .search { max-width: none; flex-basis: 100%; } .divide { display: none; } }
</style>
