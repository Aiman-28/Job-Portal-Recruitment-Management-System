<script setup>
import { computed, reactive, ref, watch } from 'vue'
import draggable from 'vuedraggable'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StatusSelect from '@/components/applications/StatusSelect.vue'
import { useStatusUpdate } from '@/composables/useStatusUpdate'
import { employerService } from '@/services/employerService'
import { APPLICATION_STATUSES, APPLICATION_STATUS_MAP } from '@/utils/constants'
import { timeAgo } from '@/utils/format'

/**
 * Kanban board: 7 columns, drag-and-drop (incl. backwards) and a per-card dropdown.
 * Both paths use the same optimistic move -> API -> rollback-on-failure flow.
 */
const props = defineProps({ id: { type: [String, Number], required: true } })
const { changeStatus, pending } = useStatusUpdate()
const job = ref(null)
const loading = ref(true)
const error = ref(null)
const lastError = ref('')
const search = ref('')
const columns = reactive(Object.fromEntries(APPLICATION_STATUSES.map((s) => [s.value, []])))
let dragOrigin = null

async function load() {
  loading.value = true
  error.value = null
  try {
    const [j, first] = await Promise.all([employerService.getJob(props.id), employerService.listApplicants(props.id, { per_page: 100 })])
    job.value = j
    let items = first.items
    // Board needs every applicant: follow pagination (bounded).
    for (let p = 2; p <= Math.min(first.meta.last_page, 20); p++) {
      items = items.concat((await employerService.listApplicants(props.id, { per_page: 100, page: p })).items)
    }
    APPLICATION_STATUSES.forEach((s) => { columns[s.value] = [] })
    items.forEach((a) => {
      if (!columns[a.status]) a.status = 'applied' // unknown stage: keep card and column in step
      columns[a.status].push(a)
    })
  } catch (e) { error.value = e } finally { loading.value = false }
}
watch(() => props.id, load, { immediate: true })

const total = computed(() => APPLICATION_STATUSES.reduce((n, s) => n + columns[s.value].length, 0))
const visible = (a) => !search.value.trim() || `${a.candidate?.name} ${a.candidate?.email}`.toLowerCase().includes(search.value.trim().toLowerCase())

/** Persist a move that is already shown on screen; undo it if the API refuses. */
async function commitMove(app, fromStatus, fromIndex, toStatus) {
  if (fromStatus === toStatus) return
  lastError.value = ''
  app.status = toStatus
  try {
    const updated = await changeStatus({ ...app, status: fromStatus }, toStatus)
    if (updated && typeof updated === 'object') Object.assign(app, updated, { status: toStatus })
  } catch (e) {
    const idx = columns[toStatus].findIndex((x) => x.id === app.id)
    if (idx !== -1) columns[toStatus].splice(idx, 1)
    app.status = fromStatus
    columns[fromStatus].splice(Math.min(fromIndex, columns[fromStatus].length), 0, app)
    lastError.value = `Could not move ${app.candidate?.name || 'applicant'} to ${APPLICATION_STATUS_MAP[toStatus].label}: ${e.message} The card was returned to ${APPLICATION_STATUS_MAP[fromStatus].label}.`
  }
}

function onStart(status, evt) { dragOrigin = { status, index: evt.oldIndex } }
function onChange(status, evt) {
  if (evt.added && dragOrigin) commitMove(evt.added.element, dragOrigin.status, dragOrigin.index, status)
}
function onEnd() { setTimeout(() => { dragOrigin = null }, 0) }

/** Dropdown path: move the card ourselves, then reuse the same commit flow. */
function moveViaSelect(app, toStatus) {
  const from = app.status
  if (from === toStatus) return
  const idx = columns[from].findIndex((x) => x.id === app.id)
  if (idx === -1) return
  columns[from].splice(idx, 1)
  columns[toStatus].unshift(app)
  commitMove(app, from, idx, toStatus)
}
</script>

<template>
  <div class="board-page">
    <PageHeader :title="job?.title ? `Hiring board · ${job.title}` : 'Hiring board'" :crumbs="[{ label: 'My jobs', to: { name: 'employer.jobs' } }, { label: 'Board' }]">
      <template #meta><p class="subtle mt-1">Drag cards between stages or use the dropdown on a card. Candidates are notified of every change.</p></template>
      <label class="input-group" style="width: 220px"><AppIcon name="search" class="icon" /><input v-model="search" class="input" placeholder="Filter candidates" aria-label="Filter candidates" /></label>
      <AppButton variant="secondary" icon="list" :to="{ name: 'employer.applicants', params: { id } }">List view</AppButton>
      <AppButton variant="ghost" icon="refresh" icon-only aria-label="Reload board" :loading="loading" @click="load" />
    </PageHeader>

    <Transition name="fade">
      <div v-if="lastError" class="alert alert-danger mb-3" role="alert">
        <AppIcon name="alert-triangle" /><span class="grow">{{ lastError }}</span>
        <button class="btn btn-ghost btn-icon btn-sm" aria-label="Dismiss" @click="lastError = ''"><AppIcon name="x" :size="16" /></button>
      </div>
    </Transition>

    <ErrorState v-if="error" class="card" :error="error" :retry="load" not-found-title="Job not found" />

    <div v-else-if="loading" class="board">
      <div v-for="s in APPLICATION_STATUSES" :key="s.value" class="col"><div class="col-head"><div class="skeleton" style="height: 14px; width: 60%" /></div><div class="col-body"><div v-for="i in 2" :key="i" class="skeleton" style="height: 92px; border-radius: 12px" /></div></div>
    </div>

    <template v-else>
      <p v-if="!total" class="alert alert-info mb-3"><AppIcon name="info" />No applicants yet. Cards appear in “Applied” as candidates apply.</p>
      <div class="board" role="list">
        <section v-for="s in APPLICATION_STATUSES" :key="s.value" class="col" :class="`accent-${s.tone}`" role="listitem" :aria-label="s.label">
          <header class="col-head"><span class="strong small">{{ s.label }}</span><span class="cnt">{{ columns[s.value].length }}</span></header>
          <draggable
            v-model="columns[s.value]" class="col-body" group="applications" item-key="id" :animation="180"
            ghost-class="ghost" chosen-class="chosen" drag-class="dragging" filter=".is-pending, select, a, button" :prevent-on-filter="false"
            :delay="120" :delay-on-touch-only="true"
            @start="(e) => onStart(s.value, e)" @change="(e) => onChange(s.value, e)" @end="onEnd"
          >
            <template #item="{ element: a }">
              <article v-show="visible(a)" class="kcard" :class="{ 'is-pending': pending.has(a.id) }">
                <div class="row" style="--gap: 10px; flex-wrap: nowrap">
                  <UserAvatar :user="a.candidate" />
                  <div class="grow" style="min-width: 0">
                    <RouterLink :to="{ name: 'employer.application', params: { id: a.id } }" class="strong small truncate" style="display: block">{{ a.candidate?.name }}</RouterLink>
                    <p class="xs muted truncate">{{ a.candidate?.profile?.headline || a.candidate?.headline || a.candidate?.email }}</p>
                  </div>
                  <span v-if="pending.has(a.id)" class="spinner" style="color: var(--primary); width: 14px; height: 14px" />
                  <AppIcon v-else name="grip" :size="16" class="grip" />
                </div>
                <div class="row-between mt-2" style="--gap: 6px">
                  <span class="xs muted">Applied {{ timeAgo(a.created_at) }}</span>
                </div>
                <StatusSelect class="mt-2" :model-value="a.status" size="sm" :disabled="pending.has(a.id)" @change="(st) => moveViaSelect(a, st)" />
              </article>
            </template>
            <template #footer>
              <p v-if="!columns[s.value].length" class="drop-hint xs">Drop here</p>
            </template>
          </draggable>
        </section>
      </div>
      <div class="legend row mt-3 xs muted"><StatusBadge status="applied" /> → … → <StatusBadge status="hired" /> · cards can also move backwards to correct mistakes.</div>
    </template>
  </div>
</template>

<style scoped>
.board { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(250px, 1fr); gap: 14px; overflow-x: auto; padding-bottom: 12px; scroll-snap-type: x proximity; min-height: 60vh; }
.col { background: var(--surface-2); border: 1px solid var(--border); border-radius: 14px; display: flex; flex-direction: column; min-width: 250px; scroll-snap-align: start; border-top-width: 3px; }
.accent-slate { border-top-color: #94a3b8; } .accent-blue { border-top-color: #3b82f6; } .accent-violet { border-top-color: #6366f1; } .accent-amber { border-top-color: #f59e0b; }
.accent-teal { border-top-color: #14b8a6; } .accent-green { border-top-color: #10b981; } .accent-red { border-top-color: #ef4444; }
.col-head { display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; }
.cnt { background: var(--surface); border: 1px solid var(--border); border-radius: 99px; font-size: .72rem; font-weight: 700; padding: 1px 8px; color: var(--text-2); }
.col-body { flex: 1; padding: 0 10px 12px; display: flex; flex-direction: column; gap: 10px; min-height: 120px; }
.kcard { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px; box-shadow: var(--shadow-sm); cursor: grab; transition: box-shadow .15s, border-color .15s; }
.kcard:hover { border-color: var(--border-strong); box-shadow: var(--shadow); }
.kcard.is-pending { opacity: .7; cursor: progress; }
.grip { color: var(--text-3); flex: none; }
.ghost { opacity: .35; border: 2px dashed var(--primary); background: var(--primary-50); }
.chosen { box-shadow: var(--shadow-lg); }
.dragging { transform: rotate(2deg); }
.drop-hint { text-align: center; color: var(--text-3); border: 2px dashed var(--border-strong); border-radius: 12px; padding: 22px 8px; }
.legend { --gap: 6px; }
</style>
