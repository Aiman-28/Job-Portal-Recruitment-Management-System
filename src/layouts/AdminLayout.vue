<script setup>
import DashboardShell from '@/components/layout/DashboardShell.vue'

const nav = [
  { label: 'Dashboard', to: { name: 'admin.dashboard' }, icon: 'dashboard' },
  { section: 'People & companies' },
  { label: 'Users', to: { name: 'admin.users' }, icon: 'users' },
  { label: 'Companies', to: { name: 'admin.companies' }, icon: 'building' },
  { section: 'Content' },
  { label: 'Job moderation', to: { name: 'admin.jobs' }, icon: 'briefcase' },
  { label: 'Reported jobs', to: { name: 'admin.reports' }, icon: 'flag' },
  { label: 'Categories', to: { name: 'admin.categories' }, icon: 'tag' },
  { section: 'Monitoring' },
  { label: 'Activity log', to: { name: 'admin.activity' }, icon: 'activity' },
  { label: 'Settings', to: { name: 'admin.settings' }, icon: 'lock' },
]
</script>

<template>
  <DashboardShell :nav="nav" area="Admin" />
</template>
