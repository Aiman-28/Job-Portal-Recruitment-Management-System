<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import FormField from '@/components/ui/FormField.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useConfirm } from '@/composables/useConfirm'
import { useHiringStore } from '@/stores/hiring'
import { useEmployerDataStore } from '@/stores/employerData'
import { useToastStore } from '@/stores/toast'
import { INTERVIEW_TABS } from '@/utils/employerTabs'
import { dayKey } from '@/utils/employer'
import { config } from '@/utils/config'
import { formatDate } from '@/utils/format'

/** Hiring events (e.g. a walk-in or campus drive): drafts and published events. */
const STATUS = {
  draft: { label: 'Draft', tone: 'slate' },
  upcoming: { label: 'Upcoming', tone: 'blue' },
  ongoing: { label: 'Ongoing', tone: 'green' },
  completed: { label: 'Completed', tone: 'violet' },
  cancelled: { label: 'Cancelled', tone: 'red' },
}
const route = useRoute()
const router = useRouter()
const hiring = useHiringStore()
const data = useEmployerDataStore()
const toast = useToastStore()
const confirm = useConfirm()
data.load()

const today = dayKey(new Date())
function statusOf(e) {
  if (e.cancelled) return 'cancelled'
  if (e.draft) return 'draft'
  if (e.endDate < today) return 'completed'
  return e.startDate > today ? 'upcoming' : 'ongoing'
}
const view = ref('events')
const filter = ref('')
const drafts = computed(() => hiring.events.filter((e) => e.draft))
const rows = computed(() => (view.value === 'drafts' ? drafts.value : hiring.events.filter((e) => !e.draft && (!filter.value || statusOf(e) === filter.value)))
  .slice().sort((a, b) => b.number - a.number))
const jobTitles = (e) => e.jobs.map((j) => j.title).join(', ') || '—'
const money = (v) => (v === '' || v == null ? '—' : `${config.currency} ${Number(v).toLocaleString('en-US')}`)

/* ---------- form ---------- */
const open = ref(false)
const error = ref('')
const form = reactive({ id: '', number: 0, name: '', startDate: '', endDate: '', format: 'in_person', location: '', budget: '', jobIds: [], candidateIds: [] })
function edit(e) {
  error.value = ''
  Object.assign(form, {
    id: e?.id || '', number: e?.number || 0, name: e?.name || '', startDate: e?.startDate || '', endDate: e?.endDate || '',
    format: e?.format || 'in_person', location: e?.location || '', budget: e?.budget == null ? '' : String(e.budget),
    jobIds: e ? e.jobs.map((j) => j.id) : [], candidateIds: e ? [...e.candidateIds] : [],
  })
  open.value = true
}
watch(() => route.query.new, (v) => { if (v) { edit(null); router.replace({ query: {} }) } }, { immediate: true })
const people = computed(() => data.candidates.filter((a) => form.jobIds.includes(a.job.id) && a.status !== 'rejected'))

function save(draft) {
  error.value = ''
  if (!form.name.trim()) { error.value = 'Give the event a name.'; return }
  if (!draft) {
    if (!form.startDate) { error.value = 'Choose the interview date.'; return }
    if (!form.location.trim()) { error.value = 'Add the venue or meeting link.'; return }
  }
  const endDate = form.endDate || form.startDate
  if (form.startDate && endDate < form.startDate) { error.value = 'The end date cannot be before the start date.'; return }
  if (form.budget !== '' && !(Number(form.budget) >= 0)) { error.value = 'Budget cannot be negative.'; return }
  const previous = hiring.events.find((e) => e.id === form.id)
  const jobs = form.jobIds.map((id) => ({ id, title: data.jobs.find((j) => j.id === id)?.title || previous?.jobs.find((j) => j.id === id)?.title || `Job ${id}` }))
  // Keep earlier picks when applicants could not be loaded this time.
  const candidateIds = data.loaded && !data.candidatesError ? form.candidateIds.filter((id) => people.value.some((a) => a.id === id)) : form.candidateIds
  hiring.saveEvent({
    id: form.id, number: form.number, name: form.name.trim(), startDate: form.startDate, endDate,
    format: form.format, location: form.location.trim(), budget: form.budget === '' ? null : Number(form.budget),
    jobs, candidateIds, draft, cancelled: false,
  })
  view.value = draft ? 'drafts' : 'events'
  filter.value = ''
  open.value = false
  toast.success(draft ? 'Draft saved.' : 'Event saved.')
}
async function cancel(e) {
  if (await confirm({ title: 'Cancel this event?', message: `“${e.name}” will be marked as cancelled. Remember to tell the invited candidates.`, confirmText: 'Cancel event', cancelText: 'Keep it', tone: 'danger' })) hiring.saveEvent({ ...e, cancelled: true })
}
async function remove(e) {
  if (await confirm({ title: 'Delete this event?', message: `“${e.name}” will be removed.`, confirmText: 'Delete', tone: 'danger' })) hiring.removeEvent(e.id)
}
const emails = (e) => data.candidates.filter((a) => e.candidateIds.includes(a.id)).map((a) => a.candidate?.email).filter(Boolean)
/** Recipients go in BCC so candidates cannot see each other's addresses. */
const invite = (e) => `mailto:?bcc=${emails(e).map((m) => encodeURIComponent(m).replace(/%40/g, '@')).join(',')}&subject=${encodeURIComponent(e.name)}&body=${encodeURIComponent(`Hello,\n\nYou are invited to ${e.name}.\nDate: ${formatDate(`${e.startDate}T00:00`)}${e.endDate !== e.startDate ? ` – ${formatDate(`${e.endDate}T00:00`)}` : ''}\nWhere: ${e.location}\n\nPlease reply to confirm.`)}`
</script>

<template>
  <div>
    <SubNav title="Interviews" :tabs="INTERVIEW_TABS">
      <AppButton icon="plus" @click="edit(null)">Create an event</AppButton>
    </SubNav>

    <div class="row-between mb-3">
      <div class="tabs" role="tablist">
        <button type="button" role="tab" class="tab" :class="{ active: view === 'events' }" :aria-selected="view === 'events'" @click="view = 'events'">Events<span class="count">{{ hiring.events.length - drafts.length }}</span></button>
        <button type="button" role="tab" class="tab" :class="{ active: view === 'drafts' }" :aria-selected="view === 'drafts'" @click="view = 'drafts'">Drafts<span class="count">{{ drafts.length }}</span></button>
      </div>
      <select v-if="view === 'events'" v-model="filter" class="select" style="width: auto" aria-label="Status">
        <option value="">Status: All</option>
        <option v-for="k in ['upcoming', 'ongoing', 'completed', 'cancelled']" :key="k" :value="k">{{ STATUS[k].label }}</option>
      </select>
    </div>

    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>Status</th><th>Event</th><th>Actions</th><th>ID</th><th>Interview dates</th><th>Location</th><th>Job titles</th><th>Candidates</th><th>Budget</th></tr></thead>
        <tbody>
          <tr v-for="e in rows" :key="e.id">
            <td><span class="badge" :class="`tone-${STATUS[statusOf(e)].tone}`">{{ STATUS[statusOf(e)].label }}</span></td>
            <td class="strong">{{ e.name }}</td>
            <td class="acts">
              <AppButton size="sm" variant="ghost" icon="edit" icon-only title="Edit" :aria-label="`Edit ${e.name}`" @click="edit(e)" />
              <a v-if="!e.draft && !e.cancelled && emails(e).length" class="btn btn-ghost btn-sm btn-icon" :href="invite(e)" title="Email candidates" :aria-label="`Email candidates of ${e.name}`"><AppIcon name="mail" :size="15" /></a>
              <AppButton v-if="['upcoming', 'ongoing'].includes(statusOf(e))" size="sm" variant="ghost" icon="ban" icon-only title="Cancel event" :aria-label="`Cancel ${e.name}`" @click="cancel(e)" />
              <AppButton size="sm" variant="ghost" icon="trash" icon-only title="Delete" :aria-label="`Delete ${e.name}`" @click="remove(e)" />
            </td>
            <td>EV-{{ String(e.number).padStart(3, '0') }}</td>
            <td class="nowrap">{{ e.startDate ? formatDate(`${e.startDate}T00:00`) : '—' }}<template v-if="e.endDate && e.endDate !== e.startDate"> – {{ formatDate(`${e.endDate}T00:00`) }}</template></td>
            <td>{{ e.location || '—' }}</td>
            <td>{{ jobTitles(e) }}</td>
            <td>{{ e.candidateIds.length }}</td>
            <td class="nowrap">{{ money(e.budget) }}</td>
          </tr>
        </tbody>
      </table>
      <EmptyState v-if="!rows.length" compact icon="calendar" :title="view === 'drafts' ? 'No drafts' : 'No hiring events'" message="Create an event to invite several candidates on the same day." />
    </div>
    <p class="xs muted mt-3">Hiring events are saved in this browser until the backend provides an events API.</p>

    <AppModal v-model:open="open" :title="form.id ? 'Edit event' : 'Create an event'" size="lg">
      <div class="form-grid">
        <div class="span-2"><FormField v-model="form.name" label="Event name" required maxlength="100" placeholder="e.g. Internship drive" /></div>
        <FormField v-model="form.startDate" type="date" label="First interview day" />
        <FormField v-model="form.endDate" type="date" label="Last interview day" :min="form.startDate" hint="Leave empty for a one-day event" />
        <FormField v-model="form.format" type="select" label="Format" :options="[{ value: 'in_person', label: 'In person' }, { value: 'virtual', label: 'Virtual' }]" />
        <FormField v-model="form.location" :label="form.format === 'virtual' ? 'Meeting link' : 'Venue'" maxlength="300" />
        <FormField v-model="form.budget" type="number" :label="`Budget (${config.currency}, optional)`" min="0" />
        <fieldset class="span-2">
          <legend class="field-label">Jobs</legend>
          <p v-if="data.loading && !data.jobs.length" class="small muted">Loading…</p>
          <p v-else-if="data.error" class="field-error">Jobs could not be loaded: {{ data.error.message }}</p>
          <p v-else-if="!data.jobs.length" class="small muted">You have no jobs yet.</p>
          <div class="picks"><label v-for="j in data.jobs" :key="j.id" class="checkbox"><input v-model="form.jobIds" type="checkbox" :value="j.id" />{{ j.title }}</label></div>
        </fieldset>
        <fieldset class="span-2">
          <legend class="field-label">Candidates to invite</legend>
          <p v-if="data.candidatesError" class="field-error">Applicants could not be loaded: {{ data.candidatesError.message }}</p>
          <p v-else-if="!people.length" class="small muted">Select a job that has applicants.</p>
          <div class="picks"><label v-for="a in people" :key="a.id" class="checkbox"><input v-model="form.candidateIds" type="checkbox" :value="a.id" />{{ a.candidate?.name }} <span class="xs muted">· {{ a.job.title }}</span></label></div>
        </fieldset>
      </div>
      <p v-if="error" class="field-error mt-3" role="alert">{{ error }}</p>
      <template #footer>
        <AppButton variant="secondary" @click="save(true)">Save as draft</AppButton>
        <AppButton @click="save(false)">Save event</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.tabs { border-bottom: 0; }
.acts, .nowrap { white-space: nowrap; }
fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
.picks { display: flex; flex-direction: column; gap: 6px; max-height: 150px; overflow-y: auto; margin-top: 6px; }
</style>
