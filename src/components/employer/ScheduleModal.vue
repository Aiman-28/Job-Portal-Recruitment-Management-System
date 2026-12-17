<script setup>
import { computed, reactive, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import FormField from '@/components/ui/FormField.vue'
import { useStatusUpdate } from '@/composables/useStatusUpdate'
import { useEmployerDataStore } from '@/stores/employerData'
import { useHiringStore } from '@/stores/hiring'
import { useToastStore } from '@/stores/toast'
import { addDays, dayKey, timeKey } from '@/utils/employer'
import { INTERVIEW_TYPES, scheduleWarnings } from '@/utils/interviews'

/** Create or edit an interview. Pass `interview` to edit, or `application(Id)` to preselect. */
const props = defineProps({
  open: Boolean,
  interview: { type: Object, default: null },
  application: { type: Object, default: null },
  applicationId: { type: [String, Number], default: null },
})
const emit = defineEmits(['close', 'saved'])
const data = useEmployerDataStore()
const hiring = useHiringStore()
const toast = useToastStore()
const { changeStatus } = useStatusUpdate()
const saving = ref(false)
const error = ref('')
const moveStage = ref(true)
const form = reactive({ applicationId: '', date: '', time: '', duration: '30', type: 'video', location: '', notes: '', status: 'pending' })

function reset() {
  error.value = ''
  const i = props.interview
  const start = i ? new Date(i.start) : addDays(new Date(), 2)
  Object.assign(form, {
    applicationId: String(i?.applicationId ?? props.application?.id ?? props.applicationId ?? ''),
    date: dayKey(start),
    time: i ? timeKey(start) : '10:00',
    duration: String(i?.duration ?? 30),
    type: i?.type || 'video',
    location: i?.location || '',
    notes: i?.notes || '',
    status: i?.status === 'confirmed' ? 'confirmed' : 'pending',
  })
  moveStage.value = hiring.automations.stageOnSchedule
}
watch(() => props.open, (v) => { if (v) { reset(); if (!props.application && !props.interview) data.load() } }, { immediate: true })

const choices = computed(() => data.candidates.filter((a) => a.status !== 'rejected' || String(a.id) === form.applicationId))
const chosen = computed(() => {
  const found = data.candidates.find((a) => String(a.id) === form.applicationId)
  return found || (props.application && String(props.application.id) === form.applicationId ? props.application : null)
})
const canMove = computed(() => ['applied', 'under_review', 'shortlisted'].includes(chosen.value?.status))
const start = computed(() => (form.date && form.time ? new Date(`${form.date}T${form.time}`) : null))
const draft = computed(() => ({ id: props.interview?.id, start: start.value?.toISOString?.() || '', duration: Number(form.duration) }))
const warnings = computed(() => (start.value && !Number.isNaN(start.value.getTime()) ? scheduleWarnings(draft.value, hiring.availability, hiring.interviews) : []))

async function save() {
  error.value = ''
  const app = chosen.value
  const old = props.interview
  if (!app && !old) { error.value = 'Choose a candidate.'; return }
  if (!start.value || Number.isNaN(start.value.getTime())) { error.value = 'Choose a date and time.'; return }
  saving.value = true
  const jobId = app?.job?.id ?? app?.job_id ?? old?.jobId
  const record = hiring.saveInterview({
    id: old?.id,
    applicationId: app?.id ?? old.applicationId,
    jobId,
    jobTitle: app?.job?.title || data.jobs.find((j) => j.id === jobId)?.title || old?.jobTitle || 'Job',
    candidateName: app?.candidate?.name || old?.candidateName || 'Candidate',
    candidateEmail: app?.candidate?.email || old?.candidateEmail || '',
    start: start.value.toISOString(),
    duration: Number(form.duration),
    type: form.type,
    location: form.location.trim(),
    notes: form.notes.trim(),
    status: form.status,
  })
  if (!old && canMove.value && moveStage.value) {
    try {
      await changeStatus(app, 'interview', { silent: true })
      data.setStatus(app.id, 'interview')
    } catch { /* the interview is saved; useStatusUpdate has shown why the stage did not change */ }
  }
  saving.value = false
  toast.success(`${old ? 'Interview updated' : 'Interview saved'}. Use “Email invite” to tell ${record.candidateName}.`)
  emit('saved', record)
  emit('close')
}
</script>

<template>
  <AppModal :open="open" :title="interview ? 'Edit interview' : 'Schedule interview'" :persistent="saving" @update:open="(v) => { if (!v) emit('close') }">
    <form id="schedule-form" class="form-grid" @submit.prevent="save">
      <div class="span-2">
        <p v-if="interview || application" class="strong">{{ interview?.candidateName || application?.candidate?.name }}<span class="muted"> · {{ interview?.jobTitle || application?.job?.title }}</span></p>
        <template v-else>
          <label class="field"><span class="field-label">Candidate<span class="req">*</span></span>
            <select v-model="form.applicationId" class="select" :disabled="data.loading && !choices.length">
              <option value="">{{ data.loading && !choices.length ? 'Loading candidates…' : 'Choose a candidate' }}</option>
              <option v-for="a in choices" :key="a.id" :value="String(a.id)">{{ a.candidate?.name || 'Applicant' }} — {{ a.job.title }}</option>
            </select>
          </label>
          <p v-if="data.error || data.candidatesError" class="field-error mt-1">Candidates could not be loaded: {{ (data.error || data.candidatesError).message }}</p>
          <p v-else-if="data.loaded && !choices.length" class="field-hint mt-1">No candidates yet. Interviews can be scheduled once someone applies.</p>
        </template>
      </div>
      <FormField v-model="form.date" type="date" label="Date" required />
      <FormField v-model="form.time" type="time" label="Start time" required />
      <FormField v-model="form.duration" type="select" label="Length" :options="['15', '30', '45', '60', '90'].map((v) => ({ value: v, label: `${v} minutes` }))" />
      <FormField v-model="form.type" type="select" label="Format" :options="INTERVIEW_TYPES" />
      <div class="span-2"><FormField v-model="form.location" label="Meeting link, phone or address" maxlength="300" /></div>
      <FormField v-model="form.status" type="select" label="Candidate reply" :options="[{ value: 'pending', label: 'Awaiting reply' }, { value: 'confirmed', label: 'Confirmed' }]" />
      <div class="span-2"><FormField v-model="form.notes" type="textarea" :rows="3" label="Private notes" maxlength="1000" /></div>
    </form>
    <label v-if="!interview && canMove" class="checkbox mt-3"><input v-model="moveStage" type="checkbox" />Also move the application to the “Interview” stage</label>
    <div v-if="warnings.length" class="alert alert-warning mt-3"><AppIcon name="alert-triangle" /><div><p v-for="w in warnings" :key="w">{{ w }}</p></div></div>
    <p v-if="error" class="field-error mt-3" role="alert">{{ error }}</p>
    <p class="xs muted mt-3">Interviews are saved in this browser. The candidate does not see them in Kaamyab, so send the email invite.</p>
    <template #footer>
      <AppButton variant="secondary" :disabled="saving" @click="emit('close')">Cancel</AppButton>
      <AppButton type="submit" form="schedule-form" :loading="saving">{{ interview ? 'Save changes' : 'Save interview' }}</AppButton>
    </template>
  </AppModal>
</template>
