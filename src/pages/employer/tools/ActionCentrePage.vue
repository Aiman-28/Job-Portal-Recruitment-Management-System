<script setup>
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useAsync } from '@/composables/useAsync'
import { companyService } from '@/services/companyService'
import { useEmployerDataStore } from '@/stores/employerData'
import { useHiringStore } from '@/stores/hiring'
import { TOOL_TABS } from '@/utils/employerTabs'
import { jobState } from '@/utils/employer'
import { bucketOf } from '@/utils/interviews'
import { appliedOn } from '@/utils/analytics'
import { daysUntil, deadlineLabel } from '@/utils/format'

/** Next steps worked out from the employer's own jobs, applications and interviews. */
const data = useEmployerDataStore()
const hiring = useHiringStore()
data.load()
const company = useAsync(() => companyService.getProfile(), { immediate: true })

const actions = computed(() => {
  const list = []
  if (!company.loading.value && !company.error.value && company.data.value === null) list.push({ key: 'company', icon: 'building', title: 'Create your company profile', text: 'It is required before you can post jobs.', to: { name: 'employer.company' }, button: 'Set up' })
  const waiting = data.toReview.length
  if (waiting) {
    const oldest = Math.max(0, ...data.toReview.map((a) => Math.floor((Date.now() - new Date(appliedOn(a)).getTime()) / 86400000) || 0))
    list.push({ key: 'review', icon: 'users', title: `Review ${waiting} new application(s)`, text: oldest ? `The oldest has waited ${oldest} day(s).` : 'Received today.', to: { name: 'employer.candidates', query: { stage: 'applied' } }, button: 'Review' })
  }
  const outcomes = hiring.interviews.filter((i) => bucketOf(i) === 'action').length
  if (outcomes) list.push({ key: 'outcome', icon: 'calendar', title: `Record ${outcomes} interview outcome(s)`, text: 'These interviews are over but still open.', to: { name: 'employer.interviews', query: { tab: 'action' } }, button: 'Open' })
  data.jobs.forEach((j) => {
    if (jobState(j) !== 'open') return
    const left = daysUntil(j.deadline)
    const edit = { name: 'employer.job-edit', params: { id: j.id } }
    if (left !== null && left < 0) list.push({ key: `late${j.id}`, icon: 'alert-triangle', title: `“${j.title}” is past its deadline`, text: 'Extend the deadline or close the job.', to: edit, button: 'Edit job' })
    else if (left !== null && left <= 3) list.push({ key: `soon${j.id}`, icon: 'clock', title: `“${j.title}” closes soon`, text: deadlineLabel(j.deadline), to: edit, button: 'Extend' })
    else if (!data.candidatesError && Date.now() - new Date(j.created_at).getTime() > 7 * 86400000 && !data.candidates.some((a) => a.job.id === j.id)) {
      list.push({ key: `quiet${j.id}`, icon: 'search', title: `“${j.title}” has no applications yet`, text: 'Posted over a week ago. A clearer description or salary range can help.', to: edit, button: 'Improve' })
    }
  })
  return list
})
</script>

<template>
  <div>
    <SubNav title="Tools" :tabs="TOOL_TABS" />
    <SkeletonBlock v-if="data.loading && !data.loaded" variant="list" :count="3" />
    <ErrorState v-else-if="data.error" class="card" :error="data.error" :retry="() => data.load()" />
    <template v-else>
      <div v-if="data.candidatesError" class="alert alert-warning mb-3"><AppIcon name="alert-triangle" />Applications could not be loaded: {{ data.candidatesError.message }}</div>
      <div v-if="!actions.length" class="card"><EmptyState icon="check-circle" title="You're all caught up" message="Nothing needs your attention right now." /></div>
      <div v-else class="stack" style="--gap: 10px">
        <div v-for="a in actions" :key="a.key" class="card item">
          <AppIcon :name="a.icon" :size="22" />
          <div class="grow"><p class="strong">{{ a.title }}</p><p class="small muted">{{ a.text }}</p></div>
          <AppButton size="sm" variant="secondary" :to="a.to">{{ a.button }}</AppButton>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.item { display: flex; gap: 14px; align-items: center; padding: 14px 18px; }
.item > .icon { color: var(--primary); flex: none; }
</style>
