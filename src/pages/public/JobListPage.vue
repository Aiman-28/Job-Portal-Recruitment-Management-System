<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import JobCard from '@/components/jobs/JobCard.vue'
import JobFilters from '@/components/jobs/JobFilters.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import { useAsync } from '@/composables/useAsync'
import { useJobActions } from '@/composables/useJobActions'
import { useCategoryStore } from '@/stores/categories'
import { publicService } from '@/services/publicService'
import { JOB_TYPE_MAP, POSTED_WITHIN, SORT_OPTIONS } from '@/utils/constants'
import { formatMoney } from '@/utils/format'
import { config } from '@/utils/config'

/**
 * The URL query string is the single source of truth for search, filters,
 * sort and page — so every result set is shareable and survives reloads.
 */
const DEFAULTS = { keyword: '', location: '', title: '', category: '', job_type: '', salary_min: '', salary_max: '', posted_within: '', sort: 'newest', page: 1 }
const FILTER_KEYS = ['title', 'category', 'job_type', 'salary_min', 'salary_max', 'posted_within']
const PER_PAGE = 10

const route = useRoute()
const router = useRouter()
const categories = useCategoryStore()
const { toggleSave, savingIds } = useJobActions()
const showFilters = ref(false)

function str(v) { return (Array.isArray(v) ? v[0] : v) ?? '' }
function fromQuery(q) {
  const f = {}
  for (const k of Object.keys(DEFAULTS)) f[k] = str(q[k]) || DEFAULTS[k]
  f.page = Math.max(1, parseInt(f.page, 10) || 1)
  if (!SORT_OPTIONS.some((s) => s.value === f.sort)) f.sort = 'newest'
  for (const k of ['salary_min', 'salary_max']) if (f[k] !== '' && !/^\d+$/.test(f[k])) f[k] = ''
  return f
}
function toQuery(f) {
  const q = {}
  for (const [k, v] of Object.entries(f)) {
    const val = typeof v === 'string' ? v.trim() : v
    if (val !== '' && val !== null && val !== undefined && String(val) !== String(DEFAULTS[k])) q[k] = String(val)
  }
  return q
}

const current = computed(() => fromQuery(route.query))
const search = reactive({ keyword: current.value.keyword, location: current.value.location })
const filterModel = computed(() => Object.fromEntries(FILTER_KEYS.map((k) => [k, current.value[k]])))

const jobs = useAsync((f) => publicService.listJobs({
  keyword: f.keyword, location: f.location, title: f.title, category_id: f.category, job_type: f.job_type,
  salary_min: f.salary_min, salary_max: f.salary_max, posted_within: f.posted_within, sort: f.sort,
  page: f.page, per_page: PER_PAGE,
}))

function update(patch, { resetPage = true } = {}) {
  const next = { ...current.value, ...patch }
  if (resetPage && !('page' in patch)) next.page = 1
  router.push({ name: 'jobs', query: toQuery(next) })
}
function submitSearch() { update({ keyword: search.keyword, location: search.location }) }
function applyFilters(f) { update(f); showFilters.value = false }
function resetAll() { search.keyword = ''; search.location = ''; router.push({ name: 'jobs' }) }

watch(() => route.query, () => {
  if (route.name !== 'jobs') return
  search.keyword = current.value.keyword
  search.location = current.value.location
  jobs.run(current.value)
}, { immediate: true })

/** If the requested page no longer exists (fewer results), jump to the last one. */
watch(() => jobs.data.value?.meta, (m) => {
  if (m && m.last_page >= 1 && current.value.page > m.last_page && m.total > 0) update({ page: m.last_page }, { resetPage: false })
})

const categoryName = (id) => categories.items.find((c) => String(c.id) === String(id))?.name || 'Category'
const activeChips = computed(() => {
  const f = current.value
  const chips = []
  if (f.keyword) chips.push({ key: 'keyword', label: `“${f.keyword}”` })
  if (f.location) chips.push({ key: 'location', label: f.location, icon: 'map-pin' })
  if (f.title) chips.push({ key: 'title', label: `Title: ${f.title}` })
  if (f.category) chips.push({ key: 'category', label: categoryName(f.category) })
  if (f.job_type) chips.push({ key: 'job_type', label: JOB_TYPE_MAP[f.job_type]?.label || f.job_type })
  if (f.salary_min || f.salary_max) chips.push({ key: ['salary_min', 'salary_max'], label: `${config.currency} ${formatMoney(f.salary_min) || '0'} – ${formatMoney(f.salary_max) || 'any'}` })
  if (f.posted_within) chips.push({ key: 'posted_within', label: POSTED_WITHIN.find((p) => p.value === f.posted_within)?.label || `${f.posted_within} days` })
  return chips
})
function removeChip(chip) {
  const keys = Array.isArray(chip.key) ? chip.key : [chip.key]
  update(Object.fromEntries(keys.map((k) => [k, ''])))
}

onMounted(() => categories.load())
</script>

<template>
  <section class="band">
    <div class="container">
      <h1>Find jobs</h1>
      <form class="searchbar mt-3" role="search" @submit.prevent="submitSearch">
        <label class="input-group grow"><AppIcon name="search" class="icon" /><input v-model="search.keyword" class="input" placeholder="Title, skill or keyword" aria-label="Keyword" /></label>
        <label class="input-group grow"><AppIcon name="map-pin" class="icon" /><input v-model="search.location" class="input" placeholder="Location" aria-label="Location" /></label>
        <AppButton type="submit" icon="search">Search</AppButton>
      </form>
    </div>
  </section>

  <div class="container layout">
    <aside class="side" :class="{ open: showFilters }">
      <JobFilters :model-value="filterModel" :categories="categories.items" @apply="applyFilters" @reset="resetAll" />
    </aside>

    <section class="results">
      <div class="row-between toolbar">
        <div>
          <p class="strong">
            <template v-if="jobs.loading.value && !jobs.data.value">Searching…</template>
            <template v-else>{{ jobs.data.value?.meta.total ?? 0 }} jobs found</template>
          </p>
        </div>
        <div class="row" style="--gap: 8px">
          <AppButton variant="secondary" size="sm" icon="filter" class="filters-toggle" @click="showFilters = !showFilters">Filters<span v-if="activeChips.length" class="count-dot">{{ activeChips.length }}</span></AppButton>
          <label class="row xs muted" style="--gap: 6px">Sort
            <select class="select sort" :value="current.sort" aria-label="Sort jobs" @change="update({ sort: $event.target.value })">
              <option v-for="s in SORT_OPTIONS" :key="s.value" :value="s.value">{{ s.label }}</option>
            </select>
          </label>
        </div>
      </div>

      <div v-if="activeChips.length" class="row chips">
        <button v-for="c in activeChips" :key="c.label" class="chip removable" @click="removeChip(c)">
          <AppIcon v-if="c.icon" :name="c.icon" :size="13" />{{ c.label }}<AppIcon name="x" :size="13" />
        </button>
        <button class="link" @click="resetAll">Clear all</button>
      </div>

      <SkeletonBlock v-if="jobs.loading.value" variant="list" :count="5" />
      <ErrorState v-else-if="jobs.error.value" :error="jobs.error.value" :retry="() => jobs.run(current)" />
      <EmptyState v-else-if="!jobs.data.value?.items.length" icon="search" title="No jobs match your search" message="Try fewer filters, a broader keyword or a different location.">
        <AppButton variant="secondary" @click="resetAll">Clear filters</AppButton>
      </EmptyState>
      <template v-else>
        <div class="stack stagger" style="--gap: 12px">
          <JobCard v-for="job in jobs.data.value.items" :key="job.id" :job="job" :saving="savingIds.has(job.id)" @toggle-save="toggleSave" />
        </div>
        <PaginationBar class="mt-4" :meta="jobs.data.value.meta" :disabled="jobs.loading.value" @change="(p) => update({ page: p }, { resetPage: false })" />
      </template>
    </section>
  </div>
</template>

<style scoped>
.band { background: var(--surface); border-bottom: 1px solid var(--border); padding: 32px 0 24px; }
.searchbar { display: flex; gap: 10px; flex-wrap: wrap; }
.searchbar .input-group { min-width: 220px; }
.layout { display: grid; grid-template-columns: 290px 1fr; gap: 24px; margin-top: 24px; align-items: start; }
.side { position: sticky; top: 86px; }
.toolbar { margin-bottom: 12px; }
.sort { height: 34px; width: auto; font-size: .85rem; }
.chips { --gap: 8px; margin-bottom: 14px; }
.chip.removable { cursor: pointer; background: var(--primary-50); color: var(--primary); border-color: var(--primary-100); }
.chip.removable:hover { background: var(--primary-100); }
.link { border: 0; background: none; color: var(--text-2); cursor: pointer; font-size: .82rem; text-decoration: underline; }
.filters-toggle { display: none; }
.count-dot { background: var(--primary); color: #fff; border-radius: 99px; font-size: .7rem; padding: 0 6px; }
@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; }
  .side { position: static; display: none; }
  .side.open { display: block; }
  .filters-toggle { display: inline-flex; }
}
</style>
