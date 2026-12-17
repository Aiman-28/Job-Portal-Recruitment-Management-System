<script setup>
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StatusSelect from '@/components/applications/StatusSelect.vue'
import StatusTimeline from '@/components/applications/StatusTimeline.vue'
import ScheduleModal from '@/components/employer/ScheduleModal.vue'
import { useHiringStore } from '@/stores/hiring'
import { useAsync } from '@/composables/useAsync'
import { useStatusUpdate } from '@/composables/useStatusUpdate'
import { useToastStore } from '@/stores/toast'
import { employerService } from '@/services/employerService'
import { formatBytes, formatDateTime } from '@/utils/format'

const props = defineProps({ id: { type: [String, Number], required: true } })
const toast = useToastStore()
const { changeStatus, pending } = useStatusUpdate()
const app = useAsync((id) => employerService.getApplication(id))
const downloading = ref(false)
const hiring = useHiringStore()
const scheduling = ref(false)
/** Automation (off by default): opening a new application marks it "Under Review". */
async function load() {
  const found = await app.run(props.id)
  if (found?.status === 'applied' && hiring.automations.reviewOnOpen) await onStatus('under_review')
}
watch(() => props.id, load, { immediate: true })

const a = computed(() => app.data.value)
const c = computed(() => a.value?.candidate || {})
const jobId = computed(() => a.value?.job?.id ?? a.value?.job_id)
const profile = computed(() => c.value.profile || c.value.candidate_profile || c.value)
const history = computed(() => a.value?.history || a.value?.status_history || a.value?.status_histories || [])
const list = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v ? (() => { try { const p = JSON.parse(v); return Array.isArray(p) ? p : v.split(',') } catch { return v.split(',') } })() : [])
const skills = computed(() => list(profile.value.skills).map((s) => String(s).trim()).filter(Boolean))
const education = computed(() => list(profile.value.education).filter((e) => typeof e === 'object'))
const experience = computed(() => list(profile.value.experience).filter((e) => typeof e === 'object'))

async function onStatus(next) {
  try {
    const updated = await changeStatus(a.value, next)
    // Refetch so the new history entry (with actor and timestamp) is shown.
    if (updated) await app.run(props.id)
  } catch { /* toast already shown */ }
}
async function download() {
  downloading.value = true
  try { await employerService.downloadApplicantCv(a.value.id, a.value.cv?.original_name || `${c.value.name || 'candidate'}-cv.pdf`) } catch (e) { toast.error(e.message, 'Download failed') } finally { downloading.value = false }
}
</script>

<template>
  <div>
    <SkeletonBlock v-if="app.loading.value && !a" variant="detail" :count="8" />
    <ErrorState v-else-if="app.error.value" class="card" :error="app.error.value" :retry="load" not-found-title="Application not found" not-found-message="It may belong to another employer or no longer exist." />
    <template v-else-if="a">
      <PageHeader
        :title="c.name || 'Applicant'"
        :crumbs="[{ label: 'My jobs', to: { name: 'employer.jobs' } }, { label: a.job?.title || 'Job', to: a.job?.id ? { name: 'employer.applicants', params: { id: a.job.id } } : null }, { label: 'Applicant' }]"
      >
        <AppButton v-if="jobId" variant="secondary" icon="kanban" :to="{ name: 'employer.board', params: { id: jobId } }">Board</AppButton>
        <AppButton variant="secondary" icon="calendar" @click="scheduling = true">Schedule interview</AppButton>
        <AppButton icon="download" :loading="downloading" @click="download">Download CV</AppButton>
      </PageHeader>

      <div class="cols">
        <div class="stack" style="--gap: 20px">
          <section class="card card-body">
            <div class="row" style="--gap: 16px; align-items: flex-start">
              <UserAvatar :user="c" size="lg" />
              <div class="grow">
                <h2>{{ c.name }}</h2>
                <p v-if="profile.headline" class="muted">{{ profile.headline }}</p>
                <a v-if="profile.linkedin" :href="profile.linkedin" target="_blank" rel="noopener noreferrer" class="small">LinkedIn profile</a>
                <div class="row small muted mt-2" style="--gap: 16px">
                  <a v-if="c.email" :href="`mailto:${c.email}`" class="row" style="--gap: 5px"><AppIcon name="mail" :size="14" />{{ c.email }}</a>
                  <span v-if="c.phone" class="row" style="--gap: 5px"><AppIcon name="user" :size="14" />{{ c.phone }}</span>
                  <span v-if="profile.location" class="row" style="--gap: 5px"><AppIcon name="map-pin" :size="14" />{{ profile.location }}</span>
                </div>
              </div>
            </div>
            <p v-if="profile.summary" class="prose mt-3">{{ profile.summary }}</p>
            <div v-if="skills.length" class="row mt-3" style="--gap: 6px"><span v-for="s in skills" :key="s" class="chip">{{ s }}</span></div>
          </section>

          <section class="card card-body">
            <h3>Experience</h3>
            <p v-if="!experience.length" class="subtle mt-2">No experience listed.</p>
            <ul v-else class="entries mt-3">
              <li v-for="(x, i) in experience" :key="i">
                <span class="dot"><AppIcon name="briefcase" :size="14" /></span>
                <div><p class="strong">{{ x.title }} · <span class="muted">{{ x.company }}</span></p><p class="xs muted">{{ x.start_date || '?' }} – {{ x.end_date || 'Present' }}</p><p v-if="x.description" class="small muted mt-1 prose">{{ x.description }}</p></div>
              </li>
            </ul>
          </section>

          <section class="card card-body">
            <h3>Education</h3>
            <p v-if="!education.length" class="subtle mt-2">No education listed.</p>
            <ul v-else class="entries mt-3">
              <li v-for="(e, i) in education" :key="i">
                <span class="dot"><AppIcon name="graduation" :size="14" /></span>
                <div><p class="strong">{{ e.degree || e.inter || e.matric || e.field_of_study }}</p><p class="small muted">{{ e.institute || e.institution }}<template v-if="!e.degree && (e.inter || e.matric)"> · {{ e.inter ? 'Intermediate' : 'Matric' }}</template></p><p class="xs muted">{{ e.start_year }} – {{ e.end_year || 'Present' }}</p></div>
              </li>
            </ul>
          </section>

          <section class="card card-body">
            <h3>Cover letter</h3>
            <p v-if="a.cover_letter" class="prose mt-2">{{ a.cover_letter }}</p>
            <p v-else class="subtle mt-2">No cover letter provided.</p>
          </section>
        </div>

        <div class="stack side" style="--gap: 20px">
          <section class="card card-body stack" style="--gap: 12px">
            <h3>Application</h3>
            <div class="row-between small"><span class="muted">Current status</span><StatusBadge :status="a.status" /></div>
            <div class="row-between small"><span class="muted">Applied</span><span class="strong">{{ formatDateTime(a.created_at) }}</span></div>
            <label class="field"><span class="field-label">Move to stage</span>
              <div class="row" style="--gap: 8px; flex-wrap: nowrap"><StatusSelect :model-value="a.status" :disabled="pending.has(a.id)" @change="onStatus" /><span v-if="pending.has(a.id)" class="spinner" style="color: var(--primary)" /></div>
            </label>
            <p class="xs muted">The candidate is notified by email and in-app for every change.</p>
          </section>

          <section class="card card-body">
            <h3>CV</h3>
            <div class="cvbox mt-3">
              <span class="pdf"><AppIcon name="file-text" /></span>
              <span class="grow" style="min-width: 0"><span class="strong small truncate" style="display: block">{{ a.cv?.original_name || 'CV.pdf' }}</span><span class="xs muted">{{ formatBytes(a.cv?.size) || 'PDF' }}</span></span>
              <AppButton size="sm" variant="ghost" icon="download" icon-only aria-label="Download CV" :loading="downloading" @click="download" />
            </div>
          </section>

          <section class="card">
            <div class="card-header"><h3>Status history</h3></div>
            <div class="card-body"><StatusTimeline :history="history" /></div>
          </section>
        </div>
      </div>
      <ScheduleModal :open="scheduling" :application="a" @close="scheduling = false" @saved="app.run(props.id)" />
    </template>
  </div>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; align-items: start; }
.side { position: sticky; top: 84px; }
.entries { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
.entries li { display: flex; gap: 12px; }
.entries .dot { width: 30px; height: 30px; border-radius: 9px; background: var(--primary-50); color: var(--primary); display: grid; place-items: center; flex: none; }
.cvbox { display: flex; gap: 12px; align-items: center; padding: 10px; border: 1px solid var(--border); border-radius: 10px; }
.pdf { width: 38px; height: 38px; border-radius: 10px; background: var(--danger-bg); color: var(--danger); display: grid; place-items: center; flex: none; }
@media (max-width: 1000px) { .cols { grid-template-columns: 1fr; } .side { position: static; } }
</style>
