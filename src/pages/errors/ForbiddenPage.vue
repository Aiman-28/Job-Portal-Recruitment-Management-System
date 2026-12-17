<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { titleCase } from '@/utils/format'

const route = useRoute()
const auth = useAuthStore()
const reason = computed(() => route.query.reason)
const message = computed(() => {
  if (reason.value === 'suspended') return 'Your account has been suspended. Please contact support if you believe this is a mistake.'
  if (reason.value === 'inactive') return 'Your account is inactive. Please contact support to reactivate it.'
  if (auth.isAuthenticated) return `This area is not available to ${titleCase(auth.role)} accounts.`
  return 'You do not have permission to view this page.'
})
</script>

<template>
  <div class="container wrap">
    <div class="ic"><AppIcon name="shield-x" :size="34" /></div>
    <h1>Access denied</h1>
    <p class="muted">{{ message }}</p>
    <div class="row mt-3" style="justify-content: center">
      <AppButton v-if="auth.isAuthenticated && !reason" :to="auth.homeRoute" icon="dashboard">Go to my dashboard</AppButton>
      <AppButton v-if="auth.isEmployer" :to="{ name: 'employer.job-create' }" variant="secondary" icon="plus">Post a job</AppButton>
      <AppButton v-else to="/jobs" variant="secondary" icon="search">Browse jobs</AppButton>
    </div>
  </div>
</template>

<style scoped>
.wrap { text-align: center; padding: 96px 20px; display: flex; flex-direction: column; gap: 10px; align-items: center; }
.wrap p { max-width: 460px; }
.ic { width: 72px; height: 72px; border-radius: 20px; display: grid; place-items: center; background: var(--danger-bg); color: var(--danger); margin-bottom: 8px; }
</style>
