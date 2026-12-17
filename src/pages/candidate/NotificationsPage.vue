<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useAsync } from '@/composables/useAsync'
import { useNotificationStore } from '@/stores/notifications'
import { useToastStore } from '@/stores/toast'
import { notificationService } from '@/services/notificationService'
import { formatDateTime, timeAgo } from '@/utils/format'
import { notificationLink, notificationText } from '@/utils/notifications'

const route = useRoute()
const router = useRouter()
const store = useNotificationStore()
const toast = useToastStore()
const filter = computed(() => (route.query.filter === 'unread' ? 'unread' : 'all'))
const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
const list = useAsync((p) => notificationService.list(p))
const load = () => list.run({ page: page.value, per_page: 15, unread: filter.value === 'unread' ? 1 : undefined })
watch(() => route.query, load, { immediate: true })
// When polling detects new notifications, refresh this page too.
watch(() => store.unreadCount, (n, o) => { if (n > o) load() })

const items = computed(() => {
  const all = list.data.value?.items || []
  return filter.value === 'unread' ? all.filter((n) => !n.read_at) : all
})

async function markRead(n) {
  try { await store.markAsRead(n) } catch (e) { toast.error(e.message, 'Could not mark as read') }
}
async function open(n) {
  await markRead(n)
  const link = notificationLink(n)
  if (link) router.push(link)
}
</script>

<template>
  <div>
    <PageHeader title="Notifications" subtitle="Updates on your applications. This list refreshes automatically.">
      <AppButton variant="secondary" icon="refresh" :loading="list.loading.value" @click="load(); store.refresh()">Refresh</AppButton>
    </PageHeader>
    <div class="tabs mb-4">
      <button class="tab" :class="{ active: filter === 'all' }" @click="router.push({ query: {} })">All</button>
      <button class="tab" :class="{ active: filter === 'unread' }" @click="router.push({ query: { filter: 'unread' } })">Unread<span v-if="store.unreadCount" class="count">{{ store.unreadCount }}</span></button>
    </div>

    <SkeletonBlock v-if="list.loading.value && !list.data.value" variant="table" :count="5" />
    <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="load" />
    <div v-else-if="!items.length" class="card">
      <EmptyState icon="bell" :title="filter === 'unread' ? 'No unread notifications' : 'No notifications yet'" message="We'll let you know here (and by email) whenever an application status changes." />
    </div>
    <template v-else>
      <ul class="card list">
        <li v-for="n in items" :key="n.id" :class="{ unread: !n.read_at }">
          <span class="ic"><AppIcon name="bell" :size="16" /></span>
          <button class="grow body" @click="open(n)">
            <span class="small" :class="{ strong: !n.read_at }">{{ notificationText(n) }}</span>
            <span class="xs muted" :title="formatDateTime(n.created_at)">{{ timeAgo(n.created_at) }}</span>
          </button>
          <AppButton v-if="!n.read_at" size="sm" variant="ghost" icon="check" @click="markRead(n)">Mark as read</AppButton>
          <span v-else class="xs muted read">Read</span>
        </li>
      </ul>
      <PaginationBar class="mt-3" :meta="list.data.value.meta" @change="(p) => router.push({ query: { ...route.query, page: p } })" />
    </template>
  </div>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; }
.list li { display: flex; gap: 12px; align-items: center; padding: 14px 18px; }
.list li + li { border-top: 1px solid var(--border); }
.list li.unread { background: #fafaff; }
.ic { width: 34px; height: 34px; border-radius: 10px; background: var(--surface-2); color: var(--text-3); display: grid; place-items: center; flex: none; }
.unread .ic { background: var(--primary-50); color: var(--primary); }
.body { display: flex; flex-direction: column; gap: 2px; text-align: left; border: 0; background: none; cursor: pointer; padding: 0; min-width: 0; }
.read { padding: 0 12px; }
</style>
