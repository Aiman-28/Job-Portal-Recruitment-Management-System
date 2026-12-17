<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SubNav from '@/components/employer/SubNav.vue'
import ScheduleModal from '@/components/employer/ScheduleModal.vue'
import { useConfirm } from '@/composables/useConfirm'
import { useHiringStore } from '@/stores/hiring'
import { INTERVIEW_TABS } from '@/utils/employerTabs'
import { INTERVIEW_STATUSES, bucketOf, inviteMailto, toIcs, typeLabel } from '@/utils/interviews'
import { saveText } from '@/utils/employer'
import { formatDateTime } from '@/utils/format'

const BUCKETS = [
  { value: 'upcoming', label: 'Upcoming', empty: "You don't have upcoming interviews", hint: 'Confirmed interviews show up here.' },
  { value: 'pending', label: 'Pending', empty: 'Nothing is waiting for a reply', hint: 'Interviews you have not marked as confirmed show up here.' },
  { value: 'action', label: 'Action needed', empty: 'No action needed', hint: 'Past interviews without an outcome show up here.' },
  { value: 'past', label: 'Past', empty: 'No past interviews', hint: 'Completed and cancelled interviews show up here.' },
]
const route = useRoute()
const router = useRouter()
const hiring = useHiringStore()
const confirm = useConfirm()
const tab = computed(() => (BUCKETS.some((b) => b.value === route.query.tab) ? route.query.tab : 'upcoming'))
const setTab = (value) => router.replace({ query: { tab: value } })

const grouped = computed(() => {
  const out = { upcoming: [], pending: [], action: [], past: [] }
  hiring.interviews.forEach((i) => out[bucketOf(i)].push(i))
  Object.entries(out).forEach(([k, list]) => list.sort((a, b) => (k === 'past' ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start))))
  return out
})
const list = computed(() => grouped.value[tab.value])
const selectedId = ref(null)
const selected = computed(() => list.value.find((i) => i.id === selectedId.value) || list.value[0] || null)
const bucket = computed(() => BUCKETS.find((b) => b.value === tab.value))

const modal = ref(false)
const editing = ref(null)
function openNew() { editing.value = null; modal.value = true }
function openEdit(i) { editing.value = i; modal.value = true }
// "Create new → Interview" in the sidebar.
watch(() => route.query.new, (v) => { if (v) { openNew(); router.replace({ query: {} }) } }, { immediate: true })
function onSaved(record) {
  selectedId.value = record.id
  setTab(bucketOf(record))
}
const setStatus = (i, status) => { hiring.setInterviewStatus(i.id, status); selectedId.value = i.id; setTab(bucketOf(i)) }
async function cancel(i) {
  if (await confirm({ title: 'Cancel this interview?', message: `Remember to tell ${i.candidateName} that it is cancelled.`, confirmText: 'Cancel interview', cancelText: 'Keep it', tone: 'danger' })) setStatus(i, 'cancelled')
}
async function remove(i) {
  if (await confirm({ title: 'Delete this interview?', message: 'It will be removed from your history.', confirmText: 'Delete', tone: 'danger' })) hiring.removeInterview(i.id)
}
const download = (i) => saveText('interview.ics', toIcs([i]), 'text/calendar')
</script>

<template>
  <div>
    <SubNav title="Interviews" :tabs="INTERVIEW_TABS">
      <AppButton icon="plus" @click="openNew">Schedule interview</AppButton>
    </SubNav>

    <div class="cols">
      <section class="card side">
        <div class="tabs" role="tablist">
          <button v-for="b in BUCKETS" :key="b.value" type="button" role="tab" class="tab" :class="{ active: tab === b.value }" :aria-selected="tab === b.value" @click="setTab(b.value)">{{ b.label }}<span class="count">{{ grouped[b.value].length }}</span></button>
        </div>
        <ul v-if="list.length">
          <li v-for="i in list" :key="i.id">
            <button type="button" class="entry" :class="{ on: selected?.id === i.id }" @click="selectedId = i.id">
              <span class="strong">{{ i.candidateName }}</span>
              <span class="xs muted">{{ i.jobTitle }}</span>
              <span class="xs">{{ formatDateTime(i.start) }}</span>
            </button>
          </li>
        </ul>
        <p v-else class="small muted none">No interviews in this list.</p>
      </section>

      <section class="card">
        <EmptyState v-if="!selected" icon="calendar" :title="bucket.empty" :message="bucket.hint">
          <AppButton v-if="tab !== 'past' && grouped.past.length" variant="secondary" @click="setTab('past')">View past interviews</AppButton>
          <AppButton icon="plus" @click="openNew">Schedule interview</AppButton>
        </EmptyState>
        <div v-else class="card-body stack" style="--gap: 14px">
          <div class="row-between">
            <div><h2>{{ selected.candidateName }}</h2><p class="muted small">{{ selected.candidateEmail }}</p></div>
            <span class="badge" :class="`tone-${INTERVIEW_STATUSES[selected.status].tone}`">{{ INTERVIEW_STATUSES[selected.status].label }}</span>
          </div>
          <dl>
            <dt>Job</dt><dd>{{ selected.jobTitle }}</dd>
            <dt>When</dt><dd>{{ formatDateTime(selected.start) }} · {{ selected.duration }} minutes</dd>
            <dt>Format</dt><dd>{{ typeLabel(selected.type) }}</dd>
            <dt>Link / place</dt><dd>{{ selected.location || '—' }}</dd>
            <dt v-if="selected.notes">Notes</dt><dd v-if="selected.notes" class="prose">{{ selected.notes }}</dd>
          </dl>
          <div class="row" style="--gap: 8px">
            <template v-if="['pending', 'confirmed'].includes(selected.status)">
              <template v-if="bucketOf(selected) === 'action'">
                <AppButton variant="success" icon="check" @click="setStatus(selected, 'completed')">Mark completed</AppButton>
                <AppButton variant="secondary" icon="user" @click="setStatus(selected, 'no_show')">No show</AppButton>
              </template>
              <AppButton v-else-if="selected.status === 'pending'" variant="success" icon="check" @click="setStatus(selected, 'confirmed')">Mark confirmed</AppButton>
              <a v-if="selected.candidateEmail" class="btn btn-secondary" :href="inviteMailto(selected)"><AppIcon name="mail" :size="17" />Email invite</a>
              <AppButton variant="secondary" icon="download" @click="download(selected)">Calendar file</AppButton>
              <AppButton variant="secondary" icon="edit" @click="openEdit(selected)">Reschedule</AppButton>
              <AppButton variant="danger-soft" icon="x" @click="cancel(selected)">Cancel</AppButton>
            </template>
            <AppButton v-else variant="danger-soft" icon="trash" @click="remove(selected)">Delete</AppButton>
            <AppButton variant="ghost" icon="eye" :to="{ name: 'employer.application', params: { id: selected.applicationId } }">View application</AppButton>
          </div>
        </div>
      </section>
    </div>
    <p class="xs muted mt-3">Interviews are saved in this browser until the backend provides an interviews API.</p>

    <ScheduleModal :open="modal" :interview="editing" @close="modal = false" @saved="onSaved" />
  </div>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: 390px minmax(0, 1fr); gap: 20px; align-items: start; }
.side { overflow: hidden; }
.side .tabs { gap: 0; justify-content: space-between; }
.side .tab { padding: 10px 6px; font-size: .8rem; }
.side .tab :deep(.count), .side .tab .count { margin-left: 3px; padding: 0 5px; }
ul { list-style: none; margin: 0; padding: 6px; max-height: 60vh; overflow-y: auto; }
.entry { width: 100%; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 10px 12px; border: 0; border-left: 3px solid transparent; border-radius: 8px; background: none; cursor: pointer; text-align: left; }
.entry:hover { background: var(--surface-2); }
.entry.on { background: var(--primary-50); border-left-color: var(--primary); }
.none { padding: 28px 16px; text-align: center; }
dl { display: grid; grid-template-columns: 120px 1fr; gap: 8px 14px; margin: 0; }
dt { color: var(--text-2); font-size: .85rem; }
dd { margin: 0; font-weight: 500; overflow-wrap: anywhere; }
@media (max-width: 960px) { .cols { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 520px) { dl { grid-template-columns: 1fr; gap: 2px; } dd { margin-bottom: 8px; } }
</style>
