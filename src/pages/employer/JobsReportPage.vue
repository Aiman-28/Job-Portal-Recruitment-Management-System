<script setup>
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useEmployerDataStore } from '@/stores/employerData'
import { ANALYTICS_TABS } from '@/utils/employerTabs'
import { JOB_STATE_LABEL, addDays, dayKey, jobState, saveCsv } from '@/utils/employer'
import { inRange, reached } from '@/utils/analytics'

/** How each job performs: applications and how far they moved through the pipeline. */
const METRICS = [
  { key: 'applications', label: 'Applications' },
  { key: 'shortlisted', label: 'Shortlisted' },
  { key: 'interviews', label: 'Interviews' },
  { key: 'hired', label: 'Hired' },
  { key: 'rate', label: 'Shortlist rate', suffix: '%' },
]
const data = useEmployerDataStore()
data.load()
const days = ref('90')
const state = ref('')
const rankBy = ref('applications')
const metric = computed(() => METRICS.find((m) => m.key === rankBy.value))

const rows = computed(() => {
  const apps = days.value ? inRange(data.candidates, dayKey(addDays(new Date(), 1 - Number(days.value))), dayKey(new Date())) : data.candidates
  return data.jobs.filter((j) => !state.value || jobState(j) === state.value).map((j) => {
    const mine = apps.filter((a) => a.job.id === j.id)
    const shortlisted = mine.filter((a) => reached(a, 'shortlisted')).length
    return {
      id: j.id, title: j.title, state: jobState(j), applications: mine.length, shortlisted,
      interviews: mine.filter((a) => reached(a, 'interview')).length,
      hired: mine.filter((a) => a.status === 'hired').length,
      rejected: mine.filter((a) => a.status === 'rejected').length,
      rate: mine.length ? Math.round((shortlisted / mine.length) * 100) : 0,
    }
  }).sort((a, b) => b[rankBy.value] - a[rankBy.value] || a.title.localeCompare(b.title))
})
const enough = computed(() => rows.value.some((r) => r.applications))
const highest = computed(() => rows.value.slice(0, 5))
const lowest = computed(() => [...rows.value].reverse().slice(0, 5))
const states = computed(() => [...new Set(data.jobs.map(jobState))])
const show = (r) => `${r[rankBy.value]}${metric.value.suffix || ''}`
function exportCsv() {
  saveCsv('jobs-performance.csv', ['Job', 'Status', 'Applications', 'Shortlisted', 'Interviews', 'Hired', 'Rejected', 'Shortlist rate %'],
    rows.value.map((r) => [r.title, JOB_STATE_LABEL[r.state] || r.state, r.applications, r.shortlisted, r.interviews, r.hired, r.rejected, r.rate]))
}
</script>

<template>
  <div>
    <SubNav title="Analytics" :tabs="ANALYTICS_TABS" />
    <SkeletonBlock v-if="data.loading && !data.loaded" variant="table" :count="5" />
    <ErrorState v-else-if="data.error || data.candidatesError" class="card" :error="data.error || data.candidatesError" :retry="() => data.load()" />
    <div v-else-if="!data.jobs.length" class="card"><EmptyState icon="briefcase" title="No jobs yet" message="Post a job to see how it performs."><AppButton :to="{ name: 'employer.job-create' }" icon="plus">Post a job</AppButton></EmptyState></div>
    <template v-else>
      <div v-if="data.failed" class="alert alert-warning mb-3"><AppIcon name="alert-triangle" />Applicants for {{ data.failed }} job(s) could not be loaded.</div>
      <div class="row mb-3" style="--gap: 10px">
        <select v-model="days" class="select" style="width: auto" aria-label="Period">
          <option value="30">Applied in last 30 days</option><option value="90">Applied in last 90 days</option><option value="365">Applied in last year</option><option value="">All applications</option>
        </select>
        <select v-model="state" class="select" style="width: auto" aria-label="Job status">
          <option value="">All job statuses</option>
          <option v-for="s in states" :key="s" :value="s">{{ JOB_STATE_LABEL[s] || s }}</option>
        </select>
        <select v-model="rankBy" class="select" style="width: auto" aria-label="Rank by">
          <option v-for="m in METRICS" :key="m.key" :value="m.key">Rank by: {{ m.label }}</option>
        </select>
        <span class="small muted">{{ rows.length }} job(s) shown</span>
        <span class="grow" />
        <AppButton variant="secondary" icon="download" :disabled="!rows.length" @click="exportCsv">Export CSV</AppButton>
      </div>

      <div class="grid grid-2 mb-3">
        <section v-for="panel in [{ title: 'Your highest-ranked jobs', list: highest }, { title: 'Your lowest-ranked jobs', list: lowest }]" :key="panel.title" class="card">
          <div class="card-header"><h3>{{ panel.title }}</h3><span class="xs muted">{{ metric.label }}</span></div>
          <p v-if="!enough" class="card-body small muted">You don't have enough data to display.</p>
          <ol v-else>
            <li v-for="r in panel.list" :key="r.id"><RouterLink :to="{ name: 'employer.applicants', params: { id: r.id } }" class="truncate">{{ r.title }}</RouterLink><strong>{{ show(r) }}</strong></li>
          </ol>
        </section>
      </div>

      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>Job</th><th>Status</th><th>Applications</th><th>Shortlisted</th><th>Interviews</th><th>Hired</th><th>Rejected</th><th>Shortlist rate</th></tr></thead>
          <tbody>
            <tr v-for="r in rows" :key="r.id">
              <td><RouterLink :to="{ name: 'employer.applicants', params: { id: r.id } }" class="strong">{{ r.title }}</RouterLink></td>
              <td class="small">{{ JOB_STATE_LABEL[r.state] || r.state }}</td>
              <td>{{ r.applications }}</td><td>{{ r.shortlisted }}</td><td>{{ r.interviews }}</td><td>{{ r.hired }}</td><td>{{ r.rejected }}</td><td>{{ r.rate }}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
ol { margin: 0; padding: 6px 20px 12px; list-style: none; }
li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; }
li + li { border-top: 1px solid var(--border); }
li a { min-width: 0; }
</style>
