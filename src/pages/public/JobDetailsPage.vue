<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import ApplyModal from '@/components/jobs/ApplyModal.vue'
import ReportModal from '@/components/jobs/ReportModal.vue'
import { config } from '@/utils/config'
import { useAsync } from '@/composables/useAsync'
import { useJobActions } from '@/composables/useJobActions'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { publicService } from '@/services/publicService'
import { daysUntil, deadlineLabel, formatDate, formatSalary, jobTypeLabel, timeAgo } from '@/utils/format'

const props = defineProps({ id: { type: [String, Number], required: true } })
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()
const { requireCandidate, toggleSave, savingIds } = useJobActions()

const job = useAsync((id) => publicService.getJob(id))
const applyOpen = ref(false)
const reportOpen = ref(false)

const j = computed(() => job.data.value)
const isOpen = computed(() => j.value && (!j.value.status || j.value.status === 'approved') && (daysUntil(j.value.deadline) ?? 1) >= 0)
const requirements = computed(() => {
  const r = j.value?.requirements
  if (Array.isArray(r)) return r
  return typeof r === 'string' ? r.split(/\r?\n/).map((s) => s.replace(/^[-*•]\s*/, '').trim()).filter(Boolean) : []
})

function startApply() {
  if (!requireCandidate('apply', j.value)) return
  if (j.value.has_applied) return toast.info('You have already applied for this job.')
  applyOpen.value = true
}
function startReport() {
  if (!requireCandidate('report', j.value)) return
  reportOpen.value = true
}
function onApplied() {
  j.value.has_applied = true
  toast.push({ type: 'success', title: 'Application sent', message: `Your application for ${j.value.title} was submitted. Track it under My Applications.` })
}

async function load() {
  await job.run(props.id)
  if (!j.value) return
  document.title = `${j.value.title} · ${j.value.company?.name || 'Kaamyab'}`
  // Resume the guest's intended "Apply" action after login: open the form to confirm.
  if (route.query.action === 'apply') {
    const { action, ...rest } = route.query
    router.replace({ query: rest })
    if (auth.isCandidate && isOpen.value && !j.value.has_applied) applyOpen.value = true
    else if (j.value.has_applied) toast.info('You have already applied for this job.')
    else if (!isOpen.value) toast.warning('This job is no longer accepting applications.')
  }
}
watch(() => props.id, load, { immediate: true })
</script>

<template>
  <div class="container page">
    <RouterLink :to="auth.isEmployer ? { name: 'employer.jobs' } : '/jobs'" class="back small"><AppIcon name="arrow-left" :size="15" />{{ auth.isEmployer ? 'Back to my jobs' : 'Back to jobs' }}</RouterLink>

    <SkeletonBlock v-if="job.loading.value" variant="detail" :count="8" class="mt-3" />
    <div v-else-if="job.error.value" class="card mt-3">
      <ErrorState :error="job.error.value" :retry="load" not-found-title="Job not found" not-found-message="This job may have been closed, removed or never existed.">
        <AppButton variant="secondary" to="/jobs">Browse other jobs</AppButton>
      </ErrorState>
    </div>

    <template v-else-if="j">
      <div class="grid-main mt-3">
        <div class="stack" style="--gap: 20px">
          <section class="card card-body head">
            <div class="row" style="align-items: flex-start; --gap: 16px">
              <CompanyLogo :company="j.company" size="lg" />
              <div class="grow">
                <h1>{{ j.title }}</h1>
                <RouterLink v-if="j.company" :to="{ name: 'company', params: { id: j.company.id } }" class="strong">{{ j.company.name }}</RouterLink>
                <div class="meta mt-2">
                  <span><AppIcon name="map-pin" :size="15" />{{ j.location || '—' }}</span>
                  <span><AppIcon name="briefcase" :size="15" />{{ jobTypeLabel(j.job_type) }}</span>
                  <span><AppIcon name="money" :size="15" />{{ formatSalary(j.salary_min, j.salary_max) }}</span>
                  <span><AppIcon name="clock" :size="15" />Posted {{ timeAgo(j.approved_at || j.created_at) }}</span>
                </div>
              </div>
            </div>

            <div v-if="!isOpen" class="alert alert-warning mt-3"><AppIcon name="info" />This job is no longer accepting applications.</div>
            <div v-else-if="j.has_applied" class="alert alert-success mt-3">
              <AppIcon name="check-circle" /><span>You applied for this job. <RouterLink :to="{ name: 'candidate.applications' }">Track your application →</RouterLink></span>
            </div>

            <div v-if="!auth.isAuthenticated || auth.isCandidate" class="row actions mt-3">
              <AppButton size="lg" icon="send" :disabled="!isOpen || j.has_applied" @click="startApply">{{ j.has_applied ? 'Applied' : 'Apply now' }}</AppButton>
              <AppButton
                size="lg" variant="secondary" :icon="j.is_saved ? 'bookmark-filled' : 'bookmark'" :loading="savingIds.has(j.id)"
                @click="toggleSave(j)"
              >{{ j.is_saved ? 'Saved' : 'Save job' }}</AppButton>
              <AppButton v-if="config.features.reportJobs && (!auth.isAuthenticated || auth.isCandidate)" variant="ghost" icon="flag" class="report" @click="startReport">Report</AppButton>
            </div>
          </section>

          <section class="card card-body">
            <h2>Job description</h2>
            <div class="prose mt-3">{{ j.description }}</div>
          </section>

          <section v-if="requirements.length" class="card card-body">
            <h2>Requirements</h2>
            <ul class="reqs mt-3">
              <li v-for="(r, i) in requirements" :key="i"><AppIcon name="check" :size="16" />{{ r }}</li>
            </ul>
          </section>
        </div>

        <aside class="stack side" style="--gap: 20px">
          <section class="card card-body">
            <h3>Job overview</h3>
            <dl class="overview mt-3">
              <div><dt>Salary</dt><dd>{{ formatSalary(j.salary_min, j.salary_max) }}</dd></div>
              <div><dt>Job type</dt><dd>{{ jobTypeLabel(j.job_type) }}</dd></div>
              <div><dt>Category</dt><dd>{{ j.category?.name || '—' }}</dd></div>
              <div><dt>Location</dt><dd>{{ j.location || '—' }}</dd></div>
              <div><dt>Deadline</dt><dd>{{ formatDate(j.deadline) }} <span class="xs muted">({{ deadlineLabel(j.deadline) }})</span></dd></div>
              <div><dt>Posted</dt><dd>{{ formatDate(j.approved_at || j.created_at) }}</dd></div>
            </dl>
          </section>

          <section v-if="j.company" class="card card-body">
            <div class="row"><CompanyLogo :company="j.company" /><div class="grow"><h3>{{ j.company.name }}</h3><p class="xs muted">{{ j.company.industry || 'Company' }}</p></div></div>
            <p v-if="j.company.description" class="small muted mt-3 clamp">{{ j.company.description }}</p>
            <div class="stack mt-3" style="--gap: 6px">
              <span v-if="j.company.location" class="small row" style="--gap: 6px"><AppIcon name="map-pin" :size="14" />{{ j.company.location }}</span>
              <a v-if="j.company.website" :href="j.company.website" target="_blank" rel="noopener noreferrer nofollow" class="small row" style="--gap: 6px"><AppIcon name="globe" :size="14" />Website</a>
            </div>
            <AppButton v-if="!auth.isEmployer" variant="secondary" block class="mt-3" :to="{ name: 'company', params: { id: j.company.id } }">View company profile</AppButton>
          </section>
        </aside>
      </div>

      <ApplyModal v-if="auth.isCandidate" v-model:open="applyOpen" :job="j" @applied="onApplied" />
      <ReportModal v-if="auth.isCandidate" v-model:open="reportOpen" :job="j" />
    </template>
  </div>
</template>

<style scoped>
.page { padding-top: 24px; }
.back { display: inline-flex; gap: 6px; align-items: center; color: var(--text-2); font-weight: 600; }
.grid-main { display: grid; grid-template-columns: 1fr 340px; gap: 20px; align-items: start; }
.head h1 { font-size: 1.65rem; }
.meta { display: flex; flex-wrap: wrap; gap: 6px 18px; color: var(--text-2); font-size: .9rem; }
.meta span { display: inline-flex; gap: 6px; align-items: center; }
.actions { --gap: 10px; }
.report { margin-left: auto; }
.reqs { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
.reqs li { display: flex; gap: 10px; color: var(--text-2); }
.reqs li .icon { color: var(--success); flex: none; margin-top: 3px; }
.overview { margin: 0; display: flex; flex-direction: column; gap: 12px; }
.overview div { display: flex; justify-content: space-between; gap: 12px; font-size: .9rem; }
.overview dt { color: var(--text-3); }
.overview dd { margin: 0; font-weight: 600; text-align: right; }
.side { position: sticky; top: 86px; }
.clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
@media (max-width: 900px) { .grid-main { grid-template-columns: 1fr; } .side { position: static; } .report { margin-left: 0; } }
</style>
