<script setup>
import { computed, reactive } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import FormField from '@/components/ui/FormField.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useAsync } from '@/composables/useAsync'
import { publicService } from '@/services/publicService'
import { ANALYTICS_TABS } from '@/utils/employerTabs'
import { config } from '@/utils/config'
import { jobTypeLabel } from '@/utils/format'

/** Market data for similar roles, taken from the openings published on Kaamyab (GET /jobs). */
const query = reactive({ title: '', location: '' })
const has = (text, part) => String(text || '').toLowerCase().includes(part.toLowerCase())

const report = useAsync(async (title, location) => {
  let all = []
  let more = false
  for (let p = 1; p <= 5; p++) {
    const { items, meta } = await publicService.listJobs({ keyword: title, location, page: p, per_page: 100 })
    all = all.concat(items)
    more = p < meta.last_page
    if (!more) break
  }
  // Filtered again here so the figures stay right even if the server ignores a filter.
  const jobs = all.filter((j) => (!title || title.split(/\s+/).every((w) => has(`${j.title} ${j.category?.name} ${j.description} ${j.requirements}`, w)))
    && (!location || has(j.location, location)))
  return { jobs, title, location, partial: more }
})
function run() {
  if (!query.title.trim()) return
  report.run(query.title.trim(), query.location.trim())
}

const jobs = computed(() => report.data.value?.jobs || [])
const average = (key) => {
  const values = jobs.value.map((j) => Number(j[key])).filter((n) => n > 0)
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null
}
const money = (n) => (n === null ? 'Not disclosed' : `${config.currency} ${n.toLocaleString('en-US')}`)
function tally(pick) {
  const counts = new Map()
  jobs.value.forEach((j) => { const key = pick(j); if (key) counts.set(key, (counts.get(key) || 0) + 1) })
  return [...counts].sort((a, b) => b[1] - a[1])
}
const companies = computed(() => tally((j) => j.company?.name || j.company_name))
const types = computed(() => tally((j) => j.job_type && jobTypeLabel(j.job_type)))
const places = computed(() => tally((j) => j.location))
const priced = computed(() => jobs.value.filter((j) => Number(j.salary_min) > 0 || Number(j.salary_max) > 0).length)
</script>

<template>
  <div>
    <SubNav title="Analytics" :tabs="ANALYTICS_TABS" />
    <form class="card card-body form mb-3" @submit.prevent="run">
      <FormField v-model="query.title" label="Job title or keyword" required placeholder="e.g. Laravel developer" />
      <FormField v-model="query.location" label="Job location" placeholder="e.g. Lahore" />
      <AppButton type="submit" :loading="report.loading.value" :disabled="!query.title.trim()">Generate report</AppButton>
    </form>

    <SkeletonBlock v-if="report.loading.value" variant="stats" />
    <ErrorState v-else-if="report.error.value" class="card" :error="report.error.value" :retry="run" />
    <div v-else-if="!report.data.value" class="card"><EmptyState icon="trending-up" title="Get market data relevant to your jobs" message="See average salaries and which companies are hiring for similar roles on Kaamyab." /></div>
    <div v-else-if="!jobs.length" class="card"><EmptyState icon="search" title="No similar openings found" message="Try a broader title or remove the location." /></div>
    <template v-else>
      <p class="small muted mb-3">“{{ report.data.value.title }}”<template v-if="report.data.value.location"> in {{ report.data.value.location }}</template> · from openings published on Kaamyab<template v-if="report.data.value.partial"> (first 500 results)</template></p>
      <div class="grid grid-4 mb-3">
        <div class="card card-body"><p class="subtle strong">Similar openings</p><p class="big">{{ jobs.length }}</p></div>
        <div class="card card-body"><p class="subtle strong">Companies hiring</p><p class="big">{{ companies.length || '—' }}</p></div>
        <div class="card card-body"><p class="subtle strong">Average minimum salary</p><p class="mid">{{ money(average('salary_min')) }}</p><p class="xs muted">{{ priced }} of {{ jobs.length }} show pay</p></div>
        <div class="card card-body"><p class="subtle strong">Average maximum salary</p><p class="mid">{{ money(average('salary_max')) }}</p><p class="xs muted">per month</p></div>
      </div>
      <div class="grid grid-3">
        <section v-for="panel in [{ title: 'Competing employers', list: companies }, { title: 'Job types', list: types }, { title: 'Locations', list: places }]" :key="panel.title" class="card">
          <div class="card-header"><h3>{{ panel.title }}</h3></div>
          <ul>
            <li v-if="!panel.list.length" class="muted">Not provided</li>
            <li v-for="[name, n] in panel.list.slice(0, 8)" :key="name"><span class="truncate">{{ name }}</span><strong>{{ n }}</strong></li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.form { display: grid; grid-template-columns: 1fr 1fr auto; gap: 14px; align-items: end; }
.big { font-size: 1.8rem; font-weight: 800; }
.mid { font-size: 1.2rem; font-weight: 800; margin-top: 4px; }
ul { list-style: none; margin: 0; padding: 4px 20px 12px; }
li { display: flex; justify-content: space-between; gap: 10px; padding: 7px 0; font-size: .88rem; }
li + li { border-top: 1px solid var(--border); }
@media (max-width: 720px) { .form { grid-template-columns: 1fr; } }
</style>
