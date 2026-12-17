<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import DashboardShell from '@/components/layout/DashboardShell.vue'
import NotificationBell from '@/components/layout/NotificationBell.vue'
import { useNotificationStore } from '@/stores/notifications'
import { config } from '@/utils/config'

const notifications = useNotificationStore()
const nav = computed(() => [
  { label: 'Dashboard', to: { name: 'candidate.dashboard' }, icon: 'dashboard' },
  { label: 'Find jobs', to: '/jobs', icon: 'search' },
  { section: 'My career' },
  { label: 'Profile', to: { name: 'candidate.profile' }, icon: 'user' },
  { label: 'CV', to: { name: 'candidate.cv' }, icon: 'file-text' },
  { label: 'Applications', to: { name: 'candidate.applications' }, icon: 'send' },
  { label: 'Saved jobs', to: { name: 'candidate.saved' }, icon: 'bookmark' },
  { label: 'Notifications', to: { name: 'candidate.notifications' }, icon: 'bell', badge: notifications.unreadCount || null },
  { section: 'Account' },
  { label: 'Settings', to: { name: 'candidate.settings' }, icon: 'lock' },
])

onMounted(() => notifications.startPolling())
onBeforeUnmount(() => notifications.stopPolling())
</script>

<template>
  <DashboardShell :nav="nav" area="Candidate">
    <template v-if="config.features.notifications" #topbar><NotificationBell /></template>
  </DashboardShell>
</template>
