<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useNotificationStore } from '@/stores/notifications'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/ui/AppIcon.vue'
import { timeAgo } from '@/utils/format'
import { notificationText, notificationLink } from '@/utils/notifications'

const store = useNotificationStore()
const toast = useToastStore()
const router = useRouter()
const open = ref(false)
const root = ref(null)

async function openItem(n) {
  open.value = false
  try { await store.markAsRead(n) } catch (e) { toast.error(e.message) }
  const link = notificationLink(n)
  if (link) router.push(link)
}
function toggle() {
  open.value = !open.value
  if (open.value) store.refresh()
}
function onDoc(e) { if (root.value && !root.value.contains(e.target)) open.value = false }
onMounted(() => document.addEventListener('click', onDoc))
onBeforeUnmount(() => document.removeEventListener('click', onDoc))
</script>

<template>
  <div ref="root" class="nb">
    <button class="btn btn-ghost btn-icon bell" :aria-label="`Notifications, ${store.unreadCount} unread`" @click="toggle">
      <AppIcon name="bell" :size="20" />
      <span v-if="store.unreadCount" class="count">{{ store.unreadCount > 99 ? '99+' : store.unreadCount }}</span>
    </button>
    <Transition name="fade">
      <div v-if="open" class="panel card">
        <div class="row-between head">
          <strong>Notifications</strong>
          <span class="xs muted">{{ store.unreadCount }} unread</span>
        </div>
        <div v-if="!store.latest.length" class="empty subtle">You're all caught up.</div>
        <button v-for="n in store.latest" :key="n.id" class="n" :class="{ unread: !n.read_at }" @click="openItem(n)">
          <span class="dot" />
          <span class="grow">
            <span class="small">{{ notificationText(n) }}</span>
            <span class="xs muted">{{ timeAgo(n.created_at) }}</span>
          </span>
        </button>
        <RouterLink :to="{ name: 'candidate.notifications' }" class="all" @click="open = false">View all notifications</RouterLink>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.nb { position: relative; }
.bell { position: relative; }
.count { position: absolute; top: 3px; right: 2px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 99px; background: var(--danger); color: #fff; font-size: .68rem; font-weight: 700; display: grid; place-items: center; border: 2px solid var(--surface); }
.panel { position: absolute; right: 0; top: calc(100% + 8px); width: min(360px, calc(100vw - 24px)); z-index: 60; box-shadow: var(--shadow-lg); overflow: hidden; }
.head { padding: 12px 14px; border-bottom: 1px solid var(--border); }
.empty { padding: 24px; text-align: center; }
.n { display: flex; gap: 10px; width: 100%; text-align: left; padding: 12px 14px; border: 0; border-bottom: 1px solid var(--border); background: none; cursor: pointer; }
.n:hover { background: var(--surface-2); }
.n .grow { display: flex; flex-direction: column; gap: 2px; }
.n .dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 7px; background: transparent; flex: none; }
.n.unread { background: #fafaff; }
.n.unread .dot { background: var(--primary); }
.all { display: block; text-align: center; padding: 11px; font-weight: 600; font-size: .88rem; }
@media (max-width: 640px) { .panel { position: fixed; left: 12px; right: 12px; top: 64px; width: auto; } }
</style>
