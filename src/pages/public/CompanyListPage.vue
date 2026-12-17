<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import SignInPrompt from '@/components/ui/SignInPrompt.vue'
import { useAuthStore } from '@/stores/auth'
import { config } from '@/utils/config'
import { useAsync } from '@/composables/useAsync'
import { debounce } from '@/composables/useDebounce'
import { publicService } from '@/services/publicService'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
// The server refuses guests here, so do not send a request that is bound to fail.
const locked = computed(() => !auth.isAuthenticated && !config.features.publicCompanies)
const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
const term = ref(route.query.search || '')
const companies = useAsync((p) => publicService.listCompanies(p))

const pushSearch = debounce(() => router.replace({ query: { ...(term.value.trim() ? { search: term.value.trim() } : {}) } }), 350)
watch(term, pushSearch)
watch([() => route.query, locked], () => { if (!locked.value) companies.run({ search: route.query.search, page: page.value, per_page: 12 }) }, { immediate: true })
</script>

<template>
  <div class="container" style="padding-top: 32px">
    <PageHeader title="Companies" subtitle="Explore employers hiring on Kaamyab and see their open roles.">
      <label v-if="!locked" class="input-group" style="min-width: 260px"><AppIcon name="search" class="icon" /><input v-model="term" class="input" placeholder="Search companies" aria-label="Search companies" /></label>
    </PageHeader>
    <div v-if="locked" class="card"><SignInPrompt title="Sign in to see companies" message="Company profiles are shown to signed-in members. Sign in or create a free account." /></div>
    <SkeletonBlock v-else-if="companies.loading.value" variant="cards" :count="6" />
    <ErrorState v-else-if="companies.error.value" :error="companies.error.value" :retry="() => companies.run({ search: route.query.search, page })" />
    <EmptyState v-else-if="!companies.data.value?.items.length" icon="building" title="No companies found" message="Try a different name or browse all jobs instead." />
    <template v-else>
      <div class="grid grid-3">
        <RouterLink v-for="c in companies.data.value.items" :key="c.id" :to="{ name: 'company', params: { id: c.id } }" class="card hoverable card-body co">
          <div class="row"><CompanyLogo :company="c" /><div class="grow" style="min-width: 0"><h3 class="truncate">{{ c.name }}</h3><p class="xs muted truncate">{{ c.industry || 'Company' }}</p></div></div>
          <p class="small muted mt-3 clamp">{{ c.description || 'No description yet.' }}</p>
          <div class="row-between mt-3 xs muted">
            <span class="row" style="--gap: 4px"><AppIcon name="map-pin" :size="13" />{{ c.location || '—' }}</span>
            <span class="strong" style="color: var(--primary)">{{ c.open_jobs_count ?? c.jobs_count ?? 0 }} open jobs</span>
          </div>
        </RouterLink>
      </div>
      <PaginationBar class="mt-4" :meta="companies.data.value.meta" @change="(p) => router.push({ query: { ...route.query, page: p } })" />
    </template>
  </div>
</template>

<style scoped>
.co { color: inherit; text-decoration: none !important; display: flex; flex-direction: column; }
.clamp { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; flex: 1; }
</style>
