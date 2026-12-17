<script setup>
import { computed, onMounted } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import StatCard from '@/components/ui/StatCard.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { useAsync } from '@/composables/useAsync'
import { adminService } from '@/services/adminService'
import { publicService } from '@/services/publicService'

/**
 * No statistics endpoint exists, so the numbers are calculated from the agreed endpoints:
 *   GET api/v1/companies · GET api/v1/job/categories · GET api/v1/jobs
 */
const stats = useAsync(async () => {
  const [companies, categories, jobs] = await Promise.all([
    adminService.listCompanies({ page: 1, per_page: 100 }),
    adminService.listCategories(),
    publicService.listJobs({ page: 1, per_page: 1 }),
  ])
  const list = companies.items
  const by = (st) => list.filter((c) => c.status === st).length
  return {
    companies: companies.meta.total,
    active: by('active'),
    blocked: list.filter((c) => c.status && c.status !== 'active').length,
    categories: categories.length,
    jobs: jobs.meta.total,
    recent: [...list].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 6),
  }
})
onMounted(stats.run)
const s = computed(() => stats.data.value || {})
</script>

<template>
  <div>
    <PageHeader title="Platform overview" subtitle="Key numbers across Kaamyab at a glance." />
    <SkeletonBlock v-if="stats.loading.value || (!stats.data.value && !stats.error.value)" variant="stats" :count="5" />
    <ErrorState v-else-if="stats.error.value" class="card" :error="stats.error.value" :retry="stats.run" />
    <template v-else>
      <div class="grid stats stagger">
        <StatCard label="Companies" :value="s.companies" icon="building" tone="blue" :to="{ name: 'admin.companies' }" />
        <StatCard label="Active companies" :value="s.active" icon="check-circle" tone="green" :to="{ name: 'admin.companies', query: { status: 'active' } }" />
        <StatCard label="Inactive" :value="s.blocked" icon="shield-x" tone="red" />
        <StatCard label="Categories" :value="s.categories" icon="tag" tone="violet" :to="{ name: 'admin.categories' }" />
        <StatCard label="Public jobs" :value="s.jobs" icon="briefcase" tone="teal" />
      </div>

      <div class="cols mt-4">
        <section class="card">
          <div class="card-header"><h3>Newest companies</h3><RouterLink :to="{ name: 'admin.companies' }" class="small strong">View all</RouterLink></div>
          <p v-if="!s.recent?.length" class="card-body subtle">No companies yet.</p>
          <ul v-else class="feed">
            <li v-for="c in s.recent" :key="c.id">
              <CompanyLogo :company="c" size="sm" />
              <div class="grow"><p class="small strong">{{ c.name }}</p><p class="xs muted">{{ [c.industry, c.location].filter(Boolean).join(' · ') || '—' }}</p></div>
              <StatusBadge v-if="c.status" kind="company" :status="c.status" />
            </li>
          </ul>
        </section>
        <section class="card card-body stack" style="--gap: 10px">
          <h3>Quick actions</h3>
          <AppButton variant="secondary" block icon="building" :to="{ name: 'admin.companies' }">Manage companies</AppButton>
          <AppButton variant="secondary" block icon="tag" :to="{ name: 'admin.categories' }">Edit categories</AppButton>
          <AppButton variant="secondary" block icon="briefcase" to="/jobs">Browse public jobs</AppButton>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.stats { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.cols { display: grid; grid-template-columns: 1.6fr 1fr; gap: 20px; align-items: start; }
.feed { list-style: none; margin: 0; padding: 0; }
.feed li { display: flex; gap: 12px; padding: 12px 20px; align-items: center; }
.feed li + li { border-top: 1px solid var(--border); }
@media (max-width: 1280px) { .stats { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 1100px) { .cols { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .stats { grid-template-columns: 1fr 1fr; } }
</style>
