<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useAsync } from '@/composables/useAsync'
import { candidateService } from '@/services/candidateService'
import { APPLICATION_STATUSES, APPLICATION_STATUS_MAP } from '@/utils/constants'
import { formatDate, timeAgo } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const status = computed(() => (APPLICATION_STATUS_MAP[route.query.status] ? route.query.status : ''))
const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
const apps = useAsync((p) => candidateService.listApplications(p))
const load = () => apps.run({ status: status.value, page: page.value, per_page: 10 })
watch(() => route.query, load, { immediate: true })

const counts = computed(() => apps.data.value?.extra?.status_counts || null)
function setStatus(s) { router.push({ query: s ? { status: s } : {} }) }
</script>

<template>
  <div>
    <PageHeader title="My applications" subtitle="Follow every application from submission to decision." />
    <div class="tabs mb-4" role="tablist">
      <button class="tab" :class="{ active: !status }" role="tab" :aria-selected="!status" @click="setStatus('')">All</button>
      <button v-for="s in APPLICATION_STATUSES" :key="s.value" class="tab" :class="{ active: status === s.value }" role="tab" :aria-selected="status === s.value" @click="setStatus(s.value)">
        {{ s.label }}<span v-if="counts && counts[s.value]" class="count">{{ counts[s.value] }}</span>
      </button>
    </div>

    <SkeletonBlock v-if="apps.loading.value" variant="table" :count="5" />
    <ErrorState v-else-if="apps.error.value" class="card" :error="apps.error.value" :retry="load" />
    <div v-else-if="!apps.data.value?.items.length" class="card">
      <EmptyState v-if="status" icon="filter" :title="`No ${APPLICATION_STATUS_MAP[status].label.toLowerCase()} applications`" message="Try another status tab.">
        <AppButton variant="secondary" @click="setStatus('')">Show all</AppButton>
      </EmptyState>
      <EmptyState v-else icon="send" title="You haven't applied anywhere yet" message="Find a role you like and apply with your CV in one step.">
        <AppButton to="/jobs" icon="search">Browse jobs</AppButton>
      </EmptyState>
    </div>
    <template v-else>
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>Job</th><th class="hide-sm">Applied</th><th class="hide-sm">Last update</th><th>Status</th><th /></tr></thead>
          <tbody>
            <tr v-for="a in apps.data.value.items" :key="a.id">
              <td>
                <div class="row" style="--gap: 12px; flex-wrap: nowrap">
                  <CompanyLogo :company="a.job?.company" size="sm" />
                  <div style="min-width: 0">
                    <RouterLink :to="{ name: 'candidate.application', params: { id: a.id } }" class="strong">{{ a.job?.title || 'Job unavailable' }}</RouterLink>
                    <p class="xs muted">{{ a.job?.company?.name }}<template v-if="a.job?.location"> · {{ a.job.location }}</template></p>
                  </div>
                </div>
              </td>
              <td class="hide-sm small">{{ formatDate(a.created_at) }}</td>
              <td class="hide-sm small muted">{{ timeAgo(a.updated_at) }}</td>
              <td><StatusBadge :status="a.status" /></td>
              <td class="actions"><AppButton size="sm" variant="ghost" icon-right="chevron-right" :to="{ name: 'candidate.application', params: { id: a.id } }">Details</AppButton></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar class="mt-3" :meta="apps.data.value.meta" @change="(p) => router.push({ query: { ...route.query, page: p } })" />
    </template>
  </div>
</template>

<style scoped>
@media (max-width: 640px) { .hide-sm { display: none; } }
</style>
