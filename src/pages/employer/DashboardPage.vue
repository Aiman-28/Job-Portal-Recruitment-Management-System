<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import StatCard from '@/components/ui/StatCard.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import SubNav from '@/components/employer/SubNav.vue'
import BarChart from '@/components/employer/BarChart.vue'
import { useAsync } from '@/composables/useAsync'
import { companyService } from '@/services/companyService'
import { useEmployerDataStore } from '@/stores/employerData'
import { useToastStore } from '@/stores/toast'
import { APPLICATION_STATUSES } from '@/utils/constants'
import { ANALYTICS_TABS } from '@/utils/employerTabs'
import { addDays, copyText, dayKey, jobState, saveCsv } from '@/utils/employer'
import { appliedOn, funnelOf, inRange, previousRange, reached, timeline } from '@/utils/analytics'
import { formatDate } from '@/utils/format'

/**
 * Analytics overview, calculated from the employer's jobs and their applications
 * (there is no statistics endpoint). Date range and chart unit live in the URL.
 */
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const data = useEmployerDataStore()

const valid = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(new Date(`${v}T00:00`).getTime())
const to = computed(() => (valid(route.query.to) ? route.query.to : dayKey(new Date())))
const from = computed(() => {
  const earliest = dayKey(addDays(new Date(`${to.value}T00:00`), -365))
  const wanted = valid(route.query.from) ? route.query.from : dayKey(addDays(new Date(`${to.value}T00:00`), -29))
  return wanted > to.value ? to.value : wanted < earliest ? earliest : wanted
})
const unit = computed(() => (['week', 'month'].includes(route.query.unit) ? route.query.unit : 'day'))
const compare = computed(() => route.query.compare === '1')
const setQuery = (patch) => router.replace({ query: { ...route.query, ...patch } })

const jobCount = (j) => Number(j.applications_count ?? j.applicants_count ?? j.applications?.length ?? 0) || 0
const haveApps = computed(() => data.loaded && !data.candidatesError)
const apps = computed(() => (haveApps.value ? data.candidates : []))
const s = computed(() => ({
  total_jobs: data.jobs.length,
  open_jobs: data.jobs.filter((j) => jobState(j) === 'open').length,
  pending_jobs: data.jobs.filter((j) => jobState(j) === 'pending').length,
  total_applications: haveApps.value ? apps.value.length : data.jobs.reduce((n, j) => n + jobCount(j), 0),
}))

const current = computed(() => inRange(apps.value, from.value, to.value))
const prevRange = computed(() => previousRange(from.value, to.value))
const previous = computed(() => inRange(apps.value, prevRange.value.from, prevRange.value.to))
const MEASURES = [
  { label: 'Applications', of: (l) => l.length },
  { label: 'Shortlisted or further', of: (l) => l.filter((a) => reached(a, 'shortlisted')).length },
  { label: 'Interview or further', of: (l) => l.filter((a) => reached(a, 'interview')).length },
  { label: 'Hired', of: (l) => l.filter((a) => a.status === 'hired').length },
]
const measures = computed(() => MEASURES.map((m) => {
  const now = m.of(current.value)
  const before = m.of(previous.value)
  return { label: m.label, now, before, diff: now - before }
}))
const series = computed(() => timeline(current.value, from.value, to.value, unit.value))
const funnel = computed(() => funnelOf(current.value))
const perStatus = computed(() => APPLICATION_STATUSES.map((st) => ({ ...st, count: current.value.filter((a) => a.status === st.value).length })))
const perJob = computed(() => data.jobs
  .map((j) => ({ id: j.id, title: j.title, count: haveApps.value ? current.value.filter((a) => a.job.id === j.id).length : jobCount(j) }))
  .sort((a, b) => b.count - a.count).slice(0, 8))
const maxJob = computed(() => Math.max(1, ...perJob.value.map((j) => j.count)))
const share = (n) => (current.value.length ? Math.round((n / current.value.length) * 100) : 0)

async function copyLink() {
  const href = new URL(router.resolve({ query: { ...route.query, from: from.value, to: to.value } }).href, window.location.origin).href
  if (await copyText(href)) toast.success('Link copied.')
  else toast.error('Could not copy the link.')
}
function exportCsv() {
  saveCsv(`applications_${from.value}_${to.value}.csv`, ['Applied', 'Candidate', 'Job', 'Status'],
    current.value.map((a) => [formatDate(appliedOn(a)), a.candidate?.name, a.job.title, a.status]))
}
const company = useAsync(() => companyService.getProfile())
const logo = useAsync(() => companyService.getLogo().catch(() => null))
onMounted(async () => { data.load(); await company.run(); if (company.data.value) logo.run() })

const needsCompany = computed(() => !company.loading.value && !company.error.value && company.data.value === null)
</script>

<template>
  <div>
    <SubNav title="Analytics" :tabs="ANALYTICS_TABS">
      <AppButton :to="{ name: 'employer.job-create' }" icon="plus">Post a job</AppButton>
    </SubNav>

    <RouterLink v-if="company.data.value" :to="{ name: 'employer.company' }" class="card hoverable co-card mb-4">
      <CompanyLogo :company="{ name: company.data.value.name, logo_url: logo.data.value }" />
      <span class="grow" style="min-width: 0"><span class="strong truncate" style="display: block">{{ company.data.value.name }}</span><span class="xs muted">{{ [company.data.value.industry, company.data.value.location].filter(Boolean).join(' · ') || 'Company profile' }}</span></span>
      <span class="small strong" style="color: var(--primary)">Edit profile</span>
    </RouterLink>

    <div v-if="needsCompany" class="alert alert-warning mb-4">
      <AppIcon name="building" />
      <div class="row-between grow"><span><strong>Set up your company profile first.</strong> A company profile is required before you can post jobs.</span><AppButton size="sm" :to="{ name: 'employer.company' }">Create company profile</AppButton></div>
    </div>

    <SkeletonBlock v-if="data.loading && !data.loaded" variant="stats" />
    <ErrorState v-else-if="data.error" class="card" :error="data.error" :retry="() => data.load()" />
    <template v-else>
      <div class="grid grid-4 stagger">
        <StatCard label="Total jobs" :value="s.total_jobs" icon="briefcase" tone="violet" :to="{ name: 'employer.jobs', query: { status: 'all' } }" />
        <StatCard label="Open jobs" :value="s.open_jobs" icon="check-circle" tone="green" :to="{ name: 'employer.jobs', query: { status: 'open' } }" />
        <StatCard label="Pending review" :value="s.pending_jobs" icon="clock" tone="amber" :to="{ name: 'employer.jobs', query: { status: 'pending' } }" />
        <StatCard label="Total applications" :value="s.total_applications" icon="users" tone="blue" :to="{ name: 'employer.candidates' }" />
      </div>

      <div v-if="data.candidatesError" class="alert alert-warning mt-4"><AppIcon name="alert-triangle" />Applications could not be loaded ({{ data.candidatesError.message }}), so the charts below are not available.</div>
      <template v-else>
        <div v-if="data.failed" class="alert alert-warning mt-4"><AppIcon name="alert-triangle" />Applicants for {{ data.failed }} job(s) could not be loaded, so these figures are incomplete.</div>

        <div class="toolbar mt-4">
          <label class="field"><span class="field-label">From</span><input type="date" class="input" :value="from" :max="to" @change="setQuery({ from: $event.target.value })" /></label>
          <label class="field"><span class="field-label">To</span><input type="date" class="input" :value="to" :min="from" @change="setQuery({ to: $event.target.value })" /></label>
          <label class="checkbox"><input type="checkbox" :checked="compare" @change="setQuery({ compare: $event.target.checked ? '1' : undefined })" />Compare to previous period</label>
          <span class="grow" />
          <AppButton variant="ghost" icon="copy" @click="copyLink">Copy link</AppButton>
          <AppButton variant="secondary" icon="download" :disabled="!current.length" @click="exportCsv">Export CSV</AppButton>
        </div>

        <div class="grid grid-4 mt-3">
          <div v-for="m in measures" :key="m.label" class="card card-body">
            <p class="subtle strong">{{ m.label }}</p>
            <p class="big">{{ m.now }}</p>
            <p v-if="compare" class="xs muted">{{ m.diff > 0 ? `▲ ${m.diff} more than` : m.diff < 0 ? `▼ ${-m.diff} fewer than` : 'Same as' }} {{ m.before }} ({{ formatDate(`${prevRange.from}T00:00`) }} – {{ formatDate(`${prevRange.to}T00:00`) }})</p>
          </div>
        </div>

        <section class="card mt-3">
          <div class="card-header">
            <h3>Applications over time</h3>
            <div class="seg" role="group" aria-label="Group by">
              <button v-for="u in ['day', 'week', 'month']" :key="u" type="button" :class="{ on: unit === u }" :aria-pressed="unit === u" @click="setQuery({ unit: u })">{{ u[0].toUpperCase() + u.slice(1) }}</button>
            </div>
          </div>
          <div class="card-body"><BarChart :data="series" /></div>
        </section>

        <div class="cols mt-3">
          <section class="card">
            <div class="card-header"><h3>Hiring funnel</h3></div>
            <div class="card-body">
              <EmptyState v-if="!current.length" icon="users" title="No applications in this period" message="Choose a wider date range to see your pipeline." compact />
              <template v-else>
                <ul class="bars">
                  <li v-for="f in funnel" :key="f.value">
                    <span class="small">{{ f.label }}</span>
                    <span class="track"><span v-if="f.count" class="fill" :style="{ width: `${share(f.count)}%` }" /></span>
                    <span class="num small"><strong>{{ f.count }}</strong> <span class="muted">{{ share(f.count) }}%</span></span>
                  </li>
                </ul>
                <p class="xs muted mt-3">Based on each application's current stage. Rejected applications count only as received.</p>
              </template>
            </div>
          </section>

          <section class="card">
            <div class="card-header"><h3>Applications by status</h3></div>
            <ul class="jobs">
              <li v-for="p in perStatus" :key="p.value"><span class="grow small"><span class="badge" :class="`tone-${p.tone}`">{{ p.label }}</span></span><strong>{{ p.count }}</strong></li>
            </ul>
          </section>
        </div>
      </template>

      <section class="card mt-3">
        <div class="card-header"><h3>Applications per job</h3><RouterLink :to="{ name: 'employer.report-jobs' }" class="small strong">Full report</RouterLink></div>
        <EmptyState v-if="!perJob.length" icon="briefcase" title="No jobs yet" message="Post your first job to start receiving applications." compact>
          <AppButton size="sm" :to="{ name: 'employer.job-create' }">Post a job</AppButton>
        </EmptyState>
        <ul v-else class="jobs">
          <li v-for="j in perJob" :key="j.id">
            <div class="grow" style="min-width: 0">
              <RouterLink :to="{ name: 'employer.applicants', params: { id: j.id } }" class="strong small truncate" style="display: block">{{ j.title }}</RouterLink>
              <span class="track mt-1"><span v-if="j.count" class="fill" :style="{ width: `${(j.count / maxJob) * 100}%` }" /></span>
            </div>
            <span class="strong">{{ j.count }}</span>
            <AppButton size="sm" variant="ghost" icon="kanban" icon-only :aria-label="`Open board for ${j.title}`" :to="{ name: 'employer.board', params: { id: j.id } }" />
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.co-card { display: flex; gap: 14px; align-items: center; padding: 14px 18px; color: inherit; text-decoration: none !important; }
.cols { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; align-items: start; }
.toolbar { display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; }
.toolbar .input { width: auto; }
.toolbar .checkbox { height: 42px; }
.big { font-size: 1.8rem; font-weight: 800; line-height: 1.2; }
.seg { display: inline-flex; background: var(--surface-2); border-radius: 9px; padding: 3px; }
.seg button { border: 0; background: none; padding: 5px 12px; border-radius: 7px; font-weight: 600; font-size: .82rem; cursor: pointer; }
.seg button.on { background: var(--surface); box-shadow: var(--shadow-sm); }
.bars { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.bars li { display: grid; grid-template-columns: 96px 1fr 70px; gap: 12px; align-items: center; }
.num { text-align: right; }
.track { display: block; height: 10px; border-radius: 4px; background: var(--surface-2); overflow: hidden; }
.fill { display: block; height: 100%; border-radius: 0 4px 4px 0; background: var(--primary); min-width: 3px; }
.jobs { list-style: none; margin: 0; padding: 0; }
.jobs li { display: flex; gap: 14px; align-items: center; padding: 10px 20px; }
.jobs li + li { border-top: 1px solid var(--border); }
@media (max-width: 1000px) { .cols { grid-template-columns: 1fr; } }
</style>
