<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useEmployerDataStore } from '@/stores/employerData'
import { useHiringStore } from '@/stores/hiring'
import { bucketOf } from '@/utils/interviews'
import { isJobClosed } from '@/utils/employer'
import { daysUntil, deadlineLabel, formatDateTime, timeAgo } from '@/utils/format'

/** Built from real data: new applications, interviews and closing jobs (there is no notifications API). */
const data = useEmployerDataStore()
const hiring = useHiringStore()
const route = useRoute()
const open = ref(false)
const root = ref(null)

const items = computed(() => {
  const list = []
  hiring.interviews.forEach((i) => {
    const bucket = bucketOf(i)
    const soon = new Date(i.start).getTime() - Date.now() < 86400000
    if (bucket === 'action') list.push({ key: `i${i.id}`, icon: 'alert-circle', title: `Record the outcome: ${i.candidateName}`, text: formatDateTime(i.start), to: { name: 'employer.interviews', query: { tab: 'action' } } })
    else if (bucket !== 'past' && soon) list.push({ key: `i${i.id}`, icon: 'calendar', title: `Interview with ${i.candidateName}`, text: formatDateTime(i.start), to: { name: 'employer.interviews', query: { tab: bucket } } })
  })
  data.toReview.slice(0, 8).forEach((a) => list.push({ key: `a${a.id}`, icon: 'user', title: `${a.candidate?.name || 'Someone'} applied`, text: `${a.job.title} · ${timeAgo(a.created_at)}`, to: { name: 'employer.application', params: { id: a.id } } }))
  data.jobs.forEach((j) => {
    const left = daysUntil(j.deadline)
    if (!isJobClosed(j) && left !== null && left >= 0 && left <= 3) list.push({ key: `j${j.id}`, icon: 'clock', title: j.title, text: deadlineLabel(j.deadline), to: { name: 'employer.jobs' } })
  })
  return list
})

function toggle() {
  open.value = !open.value
  if (open.value) data.load()
}
function onDoc(e) { if (root.value && !root.value.contains(e.target)) open.value = false }
function onKey(e) { if (e.key === 'Escape') open.value = false }
watch(() => route.fullPath, () => { open.value = false })
onMounted(() => { document.addEventListener('click', onDoc); document.addEventListener('keydown', onKey) })
onBeforeUnmount(() => { document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onKey) })
</script>

<template>
  <div ref="root" class="wrap">
    <button type="button" class="top-link" :aria-expanded="open" aria-haspopup="true" aria-label="Notifications" @click="toggle">
      <AppIcon name="bell" :size="18" /><span class="word">Notifications</span>
      <span v-if="items.length" class="badge-n">{{ items.length > 9 ? '9+' : items.length }}</span>
    </button>
    <div v-if="open" class="panel card">
      <p class="head strong">Notifications</p>
      <p v-if="data.loading && !items.length" class="empty small muted"><span class="spinner" /> Loading…</p>
      <p v-else-if="data.error && !items.length" class="empty small muted">Could not load: {{ data.error.message }}</p>
      <p v-else-if="!items.length" class="empty small muted">Nothing needs your attention.</p>
      <ul v-else>
        <li v-for="n in items" :key="n.key">
          <RouterLink :to="n.to" class="note"><AppIcon :name="n.icon" :size="16" /><span class="grow"><span class="strong small">{{ n.title }}</span><span class="xs muted">{{ n.text }}</span></span></RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.wrap { position: relative; }
.top-link { display: inline-flex; align-items: center; gap: 6px; background: none; border: 0; padding: 8px 10px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: .88rem; color: var(--text-2); position: relative; }
.top-link:hover { background: var(--surface-2); color: var(--text); }
.badge-n { background: #a3123a; color: #fff; font-size: .68rem; border-radius: 99px; padding: 0 6px; line-height: 16px; }
.panel { position: absolute; right: 0; top: calc(100% + 8px); width: min(340px, calc(100vw - 24px)); max-height: 70vh; overflow-y: auto; z-index: 70; box-shadow: var(--shadow-lg); }
.head { padding: 12px 14px; border-bottom: 1px solid var(--border); }
.empty { padding: 20px 14px; display: flex; gap: 8px; align-items: center; }
ul { list-style: none; margin: 0; padding: 4px; }
.note { display: flex; gap: 10px; padding: 9px 10px; border-radius: 8px; color: var(--text); text-decoration: none !important; align-items: flex-start; }
.note:hover { background: var(--surface-2); }
.note .grow { display: flex; flex-direction: column; }
@media (max-width: 720px) { .word { display: none; } .panel { position: fixed; right: 12px; top: 60px; } }
</style>
