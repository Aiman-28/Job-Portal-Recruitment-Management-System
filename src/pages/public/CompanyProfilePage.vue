<script setup>
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import JobCard from '@/components/jobs/JobCard.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import SignInPrompt from '@/components/ui/SignInPrompt.vue'
import { useAuthStore } from '@/stores/auth'
import { config } from '@/utils/config'
import { useAsync } from '@/composables/useAsync'
import { useJobActions } from '@/composables/useJobActions'
import { publicService } from '@/services/publicService'

const props = defineProps({ id: { type: [String, Number], required: true } })
const { toggleSave, savingIds } = useJobActions()
const auth = useAuthStore()
const locked = computed(() => !auth.isAuthenticated && !config.features.publicCompanies)
const company = useAsync((id) => publicService.getCompany(id))
const jobs = useAsync((p) => publicService.listJobs(p))
const jobPage = ref(1)
const c = computed(() => company.data.value)

const websiteHost = computed(() => { try { return new URL(c.value.website).host } catch { return c.value?.website } })
const safeWebsite = computed(() => (/^https?:\/\//i.test(c.value?.website || '') ? c.value.website : null))

function loadJobs() { jobs.run({ company_id: props.id, page: jobPage.value, per_page: 8, sort: 'newest' }) }
async function load() {
  if (locked.value) return
  await company.run(props.id)
  if (c.value) { document.title = `${c.value.name} · Kaamyab`; loadJobs() }
}
watch(() => props.id, () => { jobPage.value = 1; load() }, { immediate: true })
watch(jobPage, loadJobs)
</script>

<template>
  <div class="container" style="padding-top: 24px">
    <RouterLink to="/companies" class="small muted row" style="--gap: 6px"><AppIcon name="arrow-left" :size="15" />All companies</RouterLink>
    <div v-if="locked" class="card mt-3"><SignInPrompt title="Sign in to see this company" message="Company profiles are shown to signed-in members." /></div>
    <SkeletonBlock v-else-if="company.loading.value" variant="detail" class="mt-3" />
    <div v-else-if="company.error.value" class="card mt-3">
      <ErrorState :error="company.error.value" :retry="load" not-found-title="Company not found" not-found-message="This company profile is unavailable or no longer active." />
    </div>
    <template v-else-if="c">
      <section class="card hero mt-3">
        <div class="cover" />
        <div class="card-body row info" style="align-items: flex-end; --gap: 18px">
          <CompanyLogo :company="c" size="lg" class="lg-logo" />
          <div class="grow">
            <h1>{{ c.name }}</h1>
            <div class="row muted small mt-1" style="--gap: 16px">
              <span v-if="c.industry" class="row" style="--gap: 5px"><AppIcon name="layers" :size="14" />{{ c.industry }}</span>
              <span v-if="c.location" class="row" style="--gap: 5px"><AppIcon name="map-pin" :size="14" />{{ c.location }}</span>
              <a v-if="safeWebsite" :href="safeWebsite" target="_blank" rel="noopener noreferrer nofollow" class="row" style="--gap: 5px"><AppIcon name="globe" :size="14" />{{ websiteHost }}</a>
            </div>
          </div>
        </div>
      </section>

      <div class="cols mt-4">
        <section class="card card-body about">
          <h2>About</h2>
          <p class="prose mt-3">{{ c.description || 'This company has not added a description yet.' }}</p>
        </section>
        <section>
          <div class="row-between mb-3"><h2>Open positions</h2><span v-if="jobs.data.value" class="chip">{{ jobs.data.value.meta.total }}</span></div>
          <SkeletonBlock v-if="jobs.loading.value" variant="list" :count="3" />
          <ErrorState v-else-if="jobs.error.value" :error="jobs.error.value" :retry="loadJobs" compact />
          <div v-else-if="!jobs.data.value?.items.length" class="card"><EmptyState icon="briefcase" title="No open positions" message="This company isn't hiring right now." compact><AppButton variant="secondary" to="/jobs">Browse all jobs</AppButton></EmptyState></div>
          <template v-else>
            <div class="stack" style="--gap: 12px"><JobCard v-for="job in jobs.data.value.items" :key="job.id" :job="job" :saving="savingIds.has(job.id)" @toggle-save="toggleSave" /></div>
            <PaginationBar class="mt-3" :meta="jobs.data.value.meta" @change="(p) => (jobPage = p)" />
          </template>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hero { overflow: hidden; }
.cover { height: 120px; background: linear-gradient(120deg, #1e3a8a, #2563eb 55%, #4f46e5); }
.info { margin-top: -48px; }
.lg-logo { border: 4px solid var(--surface); background: var(--surface); width: 96px; height: 96px; }
.cols { display: grid; grid-template-columns: 1fr 1.4fr; gap: 24px; align-items: start; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } }
</style>
