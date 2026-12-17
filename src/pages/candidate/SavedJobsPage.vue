<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import JobCard from '@/components/jobs/JobCard.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useAsync } from '@/composables/useAsync'
import { useToastStore } from '@/stores/toast'
import { candidateService } from '@/services/candidateService'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
const saved = useAsync((p) => candidateService.listSavedJobs(p))
const removing = ref(new Set())
const load = () => saved.run({ page: page.value, per_page: 10 })
watch(() => route.query, load, { immediate: true })

// Saved items can be { id, job, created_at } or the job itself.
const jobs = computed(() => (saved.data.value?.items || []).map((s) => ({ ...(s.job || s), is_saved: true })))

async function remove(job) {
  removing.value = new Set(removing.value).add(job.id)
  try {
    await candidateService.unsaveJob(job.id)
    toast.success(`Removed “${job.title}” from saved jobs.`)
    const meta = saved.data.value.meta
    if (jobs.value.length === 1 && meta.current_page > 1) router.push({ query: { page: meta.current_page - 1 } })
    else load()
  } catch (e) {
    toast.error(e.message, 'Could not remove job')
  } finally {
    const n = new Set(removing.value); n.delete(job.id); removing.value = n
  }
}
</script>

<template>
  <div>
    <PageHeader title="Saved jobs" subtitle="Jobs you bookmarked to revisit later." />
    <SkeletonBlock v-if="saved.loading.value" variant="list" :count="4" />
    <ErrorState v-else-if="saved.error.value" class="card" :error="saved.error.value" :retry="load" />
    <div v-else-if="!jobs.length" class="card">
      <EmptyState icon="bookmark" title="No saved jobs" message="Save interesting jobs while you browse and they'll appear here.">
        <AppButton to="/jobs" icon="search">Browse jobs</AppButton>
      </EmptyState>
    </div>
    <template v-else>
      <div class="stack" style="--gap: 12px">
        <div v-for="job in jobs" :key="job.id" class="wrap">
          <JobCard :job="job" :show-save="false" />
          <AppButton class="rm" variant="danger-soft" size="sm" icon="trash" :loading="removing.has(job.id)" @click="remove(job)">Remove</AppButton>
        </div>
      </div>
      <PaginationBar class="mt-3" :meta="saved.data.value.meta" @change="(p) => router.push({ query: { page: p } })" />
    </template>
  </div>
</template>

<style scoped>
.wrap { position: relative; }
.rm { position: absolute; top: 16px; right: 16px; z-index: 2; }
</style>
