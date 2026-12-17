<script setup>
import { computed, onMounted } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import StatCard from '@/components/ui/StatCard.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useAsync } from '@/composables/useAsync'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notifications'
import { candidateService, cvDate, cvIsCurrent, cvName } from '@/services/candidateService'
import { formatBytes, formatDate, timeAgo } from '@/utils/format'
import { notificationText, notificationLink } from '@/utils/notifications'

const auth = useAuthStore()
const notifications = useNotificationStore()
const profile = useAsync(() => candidateService.getProfile())
const apps = useAsync(() => candidateService.listApplications({ per_page: 5 }))
const saved = useAsync(() => candidateService.listSavedJobs({ per_page: 3 }))
const cvs = useAsync(() => candidateService.listCvs(), { initial: [] })

function loadAll() { profile.run(); apps.run(); saved.run(); cvs.run() }
onMounted(loadAll)

const p = computed(() => profile.data.value || {})
const cv = computed(() => (cvs.data.value || []).find(cvIsCurrent) || null)
const list = (v) => (Array.isArray(v) ? v : [])
const checklist = computed(() => [
  { label: 'Write a short summary', done: !!p.value.summary, to: { name: 'candidate.profile' } },
  { label: 'Set your location', done: !!p.value.location, to: { name: 'candidate.profile' } },
  { label: 'Add your LinkedIn', done: !!p.value.linkedin, to: { name: 'candidate.profile' } },
  { label: 'List at least 3 skills', done: list(p.value.skills).length >= 3, to: { name: 'candidate.profile' } },
  { label: 'Add education', done: list(p.value.education).length > 0, to: { name: 'candidate.profile' } },
  { label: 'Add work experience', done: list(p.value.experience).length > 0, to: { name: 'candidate.profile' } },
  { label: 'Upload and activate a CV', done: !!cv.value, to: { name: 'candidate.cv' } },
])
const readiness = computed(() => Math.round((checklist.value.filter((c) => c.done).length / checklist.value.length) * 100))
const counts = computed(() => apps.data.value?.extra?.status_counts || {})
const firstName = computed(() => auth.user?.name?.split(' ')[0] || 'there')
const unwrapJob = (s) => s.job || s
</script>

<template>
  <div>
    <PageHeader :title="`Hi, ${firstName} 👋`" subtitle="Here's what's happening with your job search.">
      <AppButton to="/jobs" icon="search">Find jobs</AppButton>
    </PageHeader>

    <div class="grid grid-4 mb-4 stagger">
      <StatCard label="Applications" :value="apps.data.value?.meta.total ?? '—'" icon="send" tone="violet" :to="{ name: 'candidate.applications' }" />
      <StatCard label="Interviews" :value="counts.interview ?? '—'" icon="calendar" tone="amber" :to="{ name: 'candidate.applications', query: { status: 'interview' } }" />
      <StatCard label="Saved jobs" :value="saved.data.value?.meta.total ?? '—'" icon="bookmark" tone="blue" :to="{ name: 'candidate.saved' }" />
      <StatCard label="Unread alerts" :value="notifications.unreadCount" icon="bell" tone="red" :to="{ name: 'candidate.notifications' }" />
    </div>

    <div class="cols">
      <div class="stack" style="--gap: 20px">
        <section class="card">
          <div class="card-header"><h3>Recent applications</h3><RouterLink :to="{ name: 'candidate.applications' }" class="small strong">View all</RouterLink></div>
          <SkeletonBlock v-if="apps.loading.value" variant="table" :count="3" />
          <ErrorState v-else-if="apps.error.value" :error="apps.error.value" :retry="apps.run" compact />
          <EmptyState v-else-if="!apps.data.value?.items.length" icon="send" title="No applications yet" message="When you apply for jobs, you'll track their progress here." compact>
            <AppButton to="/jobs" size="sm">Browse jobs</AppButton>
          </EmptyState>
          <ul v-else class="list">
            <li v-for="a in apps.data.value.items" :key="a.id">
              <RouterLink :to="{ name: 'candidate.application', params: { id: a.id } }" class="li">
                <CompanyLogo :company="a.job?.company" size="sm" />
                <span class="grow" style="min-width: 0"><span class="strong small truncate d-block">{{ a.job?.title }}</span><span class="xs muted">{{ a.job?.company?.name }} · applied {{ timeAgo(a.created_at) }}</span></span>
                <StatusBadge :status="a.status" />
              </RouterLink>
            </li>
          </ul>
        </section>

        <section class="card">
          <div class="card-header"><h3>Saved jobs</h3><RouterLink :to="{ name: 'candidate.saved' }" class="small strong">View all</RouterLink></div>
          <SkeletonBlock v-if="saved.loading.value" variant="table" :count="2" />
          <ErrorState v-else-if="saved.error.value" :error="saved.error.value" :retry="saved.run" compact />
          <EmptyState v-else-if="!saved.data.value?.items.length" icon="bookmark" title="Nothing saved yet" message="Tap the bookmark on any job to keep it for later." compact />
          <ul v-else class="list">
            <li v-for="s in saved.data.value.items" :key="unwrapJob(s).id">
              <RouterLink :to="{ name: 'job-details', params: { id: unwrapJob(s).id } }" class="li">
                <CompanyLogo :company="unwrapJob(s).company" size="sm" />
                <span class="grow" style="min-width: 0"><span class="strong small truncate d-block">{{ unwrapJob(s).title }}</span><span class="xs muted">{{ unwrapJob(s).company?.name }} · {{ unwrapJob(s).location }}</span></span>
                <AppIcon name="chevron-right" :size="16" class="muted" />
              </RouterLink>
            </li>
          </ul>
        </section>
      </div>

      <div class="stack" style="--gap: 20px">
        <section class="card card-body">
          <div class="row-between"><h3>Profile readiness</h3><span class="strong" :style="{ color: readiness === 100 ? 'var(--success)' : 'var(--primary)' }">{{ profile.loading.value ? '…' : `${readiness}%` }}</span></div>
          <div class="bar mt-2"><span :style="{ width: `${readiness}%` }" /></div>
          <ErrorState v-if="profile.error.value" :error="profile.error.value" :retry="profile.run" compact />
          <ul v-else class="check mt-3">
            <li v-for="c in checklist" :key="c.label" :class="{ done: c.done }">
              <AppIcon :name="c.done ? 'check-circle' : 'alert-circle'" :size="16" />
              <RouterLink v-if="!c.done" :to="c.to">{{ c.label }}</RouterLink><span v-else>{{ c.label }}</span>
            </li>
          </ul>
        </section>

        <section class="card card-body">
          <h3>Active CV</h3>
          <div v-if="cvs.loading.value" class="skeleton mt-3" style="height: 54px" />
          <div v-else-if="cv" class="cvbox mt-3">
            <span class="pdf"><AppIcon name="file-text" /></span>
            <span class="grow" style="min-width: 0"><span class="strong small truncate d-block">{{ cvName(cv) }}</span><span class="xs muted"><template v-if="cv.size">{{ formatBytes(cv.size) }} · </template>{{ formatDate(cvDate(cv)) }}</span></span>
          </div>
          <p v-else class="small muted mt-2">{{ cvs.data.value?.length ? 'No CV is marked as active yet.' : 'No CV uploaded. Employers need a CV to review your application.' }}</p>
          <AppButton :to="{ name: 'candidate.cv' }" variant="secondary" size="sm" class="mt-3" :icon="cv ? 'refresh' : 'upload'">{{ cv ? 'Manage CVs' : 'Upload CV' }}</AppButton>
        </section>

        <section class="card">
          <div class="card-header"><h3>Notifications</h3><RouterLink :to="{ name: 'candidate.notifications' }" class="small strong">All</RouterLink></div>
          <p v-if="!notifications.latest.length" class="subtle card-body">No notifications yet.</p>
          <ul v-else class="list">
            <li v-for="n in notifications.latest.slice(0, 4)" :key="n.id">
              <component :is="notificationLink(n) ? 'RouterLink' : 'div'" :to="notificationLink(n)" class="li" @click="notifications.markAsRead(n).catch(() => {})">
                <span class="ndot" :class="{ on: !n.read_at }" />
                <span class="grow"><span class="small d-block">{{ notificationText(n) }}</span><span class="xs muted">{{ timeAgo(n.created_at) }}</span></span>
              </component>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: 1.6fr 1fr; gap: 20px; align-items: start; }
.list { list-style: none; margin: 0; padding: 0; }
.list li + li { border-top: 1px solid var(--border); }
.li { display: flex; gap: 12px; align-items: center; padding: 12px 20px; color: inherit; text-decoration: none !important; }
.li:hover { background: var(--surface-2); }
.d-block { display: block; }
.bar { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
.bar span { display: block; height: 100%; background: linear-gradient(90deg, #2563eb, #0f9d76); transition: width .4s; }
.check { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; font-size: .88rem; }
.check li { display: flex; gap: 8px; align-items: center; color: var(--warning); }
.check li.done { color: var(--text-3); }
.check li.done .icon { color: var(--success); }
.check li.done span { text-decoration: line-through; }
.cvbox { display: flex; gap: 12px; align-items: center; padding: 10px; border: 1px solid var(--border); border-radius: 10px; }
.pdf { width: 38px; height: 38px; border-radius: 10px; background: var(--danger-bg); color: var(--danger); display: grid; place-items: center; flex: none; }
.ndot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.ndot.on { background: var(--primary); }
@media (max-width: 1100px) { .cols { grid-template-columns: 1fr; } }
</style>
