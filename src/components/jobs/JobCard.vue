<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/ui/AppIcon.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import { daysUntil, deadlineLabel, formatSalary, jobTypeLabel, timeAgo } from '@/utils/format'

const props = defineProps({
  job: { type: Object, required: true },
  saving: Boolean,
  showSave: { type: Boolean, default: true },
})
defineEmits(['toggle-save'])
const auth = useAuthStore()
const urgent = computed(() => { const d = daysUntil(props.job.deadline); return d !== null && d >= 0 && d <= 3 })
</script>

<template>
  <article class="card hoverable job">
    <RouterLink :to="{ name: 'job-details', params: { id: job.id } }" class="cover" :aria-label="job.title" />
    <CompanyLogo :company="job.company" />
    <div class="grow body">
      <div class="row-between top">
        <div class="grow" style="min-width: 0">
          <h3 class="title">{{ job.title }}</h3>
          <RouterLink v-if="job.company?.id" :to="{ name: 'company', params: { id: job.company.id } }" class="company">{{ job.company.name }}</RouterLink>
        </div>
        <button
          v-if="showSave && (!auth.isAuthenticated || auth.isCandidate)" class="btn btn-ghost btn-icon btn-sm save" :class="{ saved: job.is_saved }" :disabled="saving"
          :aria-pressed="!!job.is_saved" :aria-label="job.is_saved ? 'Remove from saved jobs' : 'Save job'"
          @click.prevent="$emit('toggle-save', job)"
        ><AppIcon :name="job.is_saved ? 'bookmark-filled' : 'bookmark'" :size="18" /></button>
      </div>
      <div class="meta">
        <span><AppIcon name="map-pin" :size="15" />{{ job.location || 'Location not specified' }}</span>
        <span><AppIcon name="briefcase" :size="15" />{{ jobTypeLabel(job.job_type) }}</span>
        <span><AppIcon name="money" :size="15" />{{ formatSalary(job.salary_min, job.salary_max) }}</span>
      </div>
      <div class="row-between foot">
        <div class="row" style="--gap: 6px">
          <span v-if="job.category" class="chip">{{ job.category.name }}</span>
          <span class="chip" :class="{ urgent }"><AppIcon name="clock" :size="13" />{{ deadlineLabel(job.deadline) }}</span>
        </div>
        <span class="subtle xs">{{ timeAgo(job.approved_at || job.created_at) }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.job { position: relative; display: flex; gap: 16px; padding: 18px 20px; }
.cover { position: absolute; inset: 0; z-index: 0; border-radius: var(--radius); }
.job .company, .job .save { position: relative; z-index: 1; }
.title { font-size: 1.05rem; transition: color .2s; }
.job::before { content: ''; position: absolute; left: 0; top: 14px; bottom: 14px; width: 3px; border-radius: 0 3px 3px 0; background: var(--grad-primary); transform: scaleY(0); transition: transform .3s var(--ease-out); }
.job:hover::before { transform: scaleY(1); }
.job :deep(.logo-box) { transition: transform .35s var(--ease-spring); }
.job:hover :deep(.logo-box) { transform: scale(1.06) rotate(-3deg); }
.save { transition: transform .25s var(--ease-spring), color .2s; }
.save:hover { transform: scale(1.15); }
.job:hover .title { color: var(--primary); }
.company { color: var(--text-2); font-size: .88rem; font-weight: 500; }
.meta { display: flex; flex-wrap: wrap; gap: 6px 18px; margin-top: 10px; color: var(--text-2); font-size: .86rem; }
.meta span { display: inline-flex; gap: 6px; align-items: center; }
.foot { margin-top: 12px; }
.save.saved { color: var(--primary); }
.chip.urgent { background: var(--warning-bg); color: var(--warning); border-color: #f7dfae; }
.top { align-items: flex-start; }
@media (max-width: 640px) { .job { padding: 16px; gap: 12px; } }
</style>
