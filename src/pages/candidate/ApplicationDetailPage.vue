<script setup>
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StatusTimeline from '@/components/applications/StatusTimeline.vue'
import { useAsync } from '@/composables/useAsync'
import { useToastStore } from '@/stores/toast'
import { candidateService } from '@/services/candidateService'
import { APPLICATION_STATUSES } from '@/utils/constants'
import { formatBytes, formatDateTime, formatSalary, jobTypeLabel } from '@/utils/format'

const props = defineProps({ id: { type: [String, Number], required: true } })
const toast = useToastStore()
const app = useAsync((id) => candidateService.getApplication(id))
const downloading = ref(false)
const load = () => app.run(props.id)
watch(() => props.id, load, { immediate: true })

const a = computed(() => app.data.value)
const pipeline = APPLICATION_STATUSES.filter((s) => s.value !== 'rejected')
const stepIndex = computed(() => pipeline.findIndex((s) => s.value === a.value?.status))
const history = computed(() => a.value?.history || a.value?.status_history || a.value?.status_histories || [])

async function downloadCv() {
  const cv = a.value?.cv
  if (!cv?.id) return
  downloading.value = true
  try { await candidateService.downloadCv(cv.id, cv.original_name || cv.file_name) } catch (e) { toast.error(e.message, 'Download failed') } finally { downloading.value = false }
}
</script>

<template>
  <div>
    <SkeletonBlock v-if="app.loading.value" variant="detail" :count="6" />
    <ErrorState v-else-if="app.error.value" class="card" :error="app.error.value" :retry="load" not-found-title="Application not found" not-found-message="This application doesn't exist or isn't yours.">
      <AppButton variant="secondary" :to="{ name: 'candidate.applications' }">Back to applications</AppButton>
    </ErrorState>
    <template v-else-if="a">
      <PageHeader :title="a.job?.title || 'Application'" :crumbs="[{ label: 'Applications', to: { name: 'candidate.applications' } }, { label: `#${a.id}` }]">
        <template #meta><div class="row mt-2"><StatusBadge :status="a.status" /><span class="subtle">Applied {{ formatDateTime(a.created_at) }}</span></div></template>
        <AppButton v-if="a.job?.id" variant="secondary" icon="external" :to="{ name: 'job-details', params: { id: a.job.id } }">View job</AppButton>
      </PageHeader>

      <section class="card card-body mb-4">
        <div v-if="a.status === 'rejected'" class="alert alert-danger"><AppIcon name="info" />This application was not successful. Keep going — new roles are posted every day.</div>
        <ol v-else class="stepper" aria-label="Application progress">
          <li v-for="(s, i) in pipeline" :key="s.value" :class="{ done: i < stepIndex, current: i === stepIndex }">
            <span class="dot"><AppIcon v-if="i < stepIndex" name="check" :size="13" /><template v-else>{{ i + 1 }}</template></span>
            <span class="lbl">{{ s.label }}</span>
          </li>
        </ol>
      </section>

      <div class="cols">
        <div class="stack" style="--gap: 20px">
          <section class="card">
            <div class="card-header"><h3>Status history</h3><span class="xs muted">{{ history.length }} events</span></div>
            <div class="card-body"><StatusTimeline :history="history" /></div>
          </section>
          <section class="card card-body">
            <h3>Cover letter</h3>
            <p v-if="a.cover_letter" class="prose mt-2">{{ a.cover_letter }}</p>
            <p v-else class="subtle mt-2">No cover letter was included.</p>
          </section>
        </div>
        <div class="stack" style="--gap: 20px">
          <section v-if="a.job" class="card card-body">
            <div class="row"><CompanyLogo :company="a.job.company" /><div class="grow"><p class="strong">{{ a.job.title }}</p><p class="xs muted">{{ a.job.company?.name }}</p></div></div>
            <dl class="dl mt-3">
              <div><dt>Location</dt><dd>{{ a.job.location || '—' }}</dd></div>
              <div><dt>Type</dt><dd>{{ jobTypeLabel(a.job.job_type) }}</dd></div>
              <div><dt>Salary</dt><dd>{{ formatSalary(a.job.salary_min, a.job.salary_max) }}</dd></div>
            </dl>
          </section>
          <section class="card card-body">
            <h3>CV submitted</h3>
            <div v-if="a.cv" class="cvbox mt-3">
              <span class="pdf"><AppIcon name="file-text" /></span>
              <span class="grow" style="min-width: 0"><span class="strong small truncate" style="display: block">{{ a.cv.original_name }}</span><span class="xs muted">{{ formatBytes(a.cv.size) }}</span></span>
              <AppButton size="sm" variant="ghost" icon="download" icon-only :loading="downloading" aria-label="Download CV" @click="downloadCv" />
            </div>
            <p v-else class="subtle mt-2">CV details unavailable.</p>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; align-items: start; }
.stepper { list-style: none; margin: 0; padding: 0; display: flex; justify-content: space-between; position: relative; }
.stepper::before { content: ''; position: absolute; top: 14px; left: 14px; right: 14px; height: 2px; background: var(--border); }
.stepper li { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; flex: 1; text-align: center; }
.stepper .dot { width: 30px; height: 30px; border-radius: 50%; background: var(--surface); border: 2px solid var(--border-strong); display: grid; place-items: center; font-size: .78rem; font-weight: 700; color: var(--text-3); position: relative; z-index: 1; }
.stepper .done .dot { background: var(--success); border-color: var(--success); color: #fff; }
.stepper .current .dot { background: var(--primary); border-color: var(--primary); color: #fff; box-shadow: 0 0 0 4px var(--primary-100); }
.stepper .lbl { font-size: .78rem; color: var(--text-3); font-weight: 600; }
.stepper .current .lbl { color: var(--primary); }
.dl { margin: 0; display: flex; flex-direction: column; gap: 8px; font-size: .88rem; }
.dl div { display: flex; justify-content: space-between; gap: 8px; } .dl dt { color: var(--text-3); } .dl dd { margin: 0; font-weight: 600; text-align: right; }
.cvbox { display: flex; gap: 12px; align-items: center; padding: 10px; border: 1px solid var(--border); border-radius: 10px; }
.pdf { width: 38px; height: 38px; border-radius: 10px; background: var(--danger-bg); color: var(--danger); display: grid; place-items: center; flex: none; }
@media (max-width: 1000px) { .cols { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .stepper .lbl { display: none; } .stepper .current .lbl { display: block; position: absolute; top: 36px; white-space: nowrap; } .stepper { padding-bottom: 20px; } }
</style>
