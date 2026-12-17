<script setup>
import AppButton from '@/components/ui/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
</script>

<template>
  <div class="container wrap">
    <p class="code">404</p>
    <h1>Page not found</h1>
    <p class="muted">The page you're looking for doesn't exist or has moved.</p>
    <div class="row mt-3" style="justify-content: center">
      <AppButton to="/" variant="secondary" icon="home">Go home</AppButton>
      <AppButton v-if="auth.isEmployer" :to="{ name: 'employer.job-create' }" icon="plus">Post a job</AppButton>
      <AppButton v-else to="/jobs" icon="search">Browse jobs</AppButton>
    </div>
  </div>
</template>

<style scoped>
.wrap { text-align: center; padding: 96px 20px; display: flex; flex-direction: column; gap: 10px; align-items: center; }
.code { font-family: var(--font-display); font-weight: 800; font-size: 5rem; line-height: 1; background: linear-gradient(135deg, #2563eb, #7c3aed); -webkit-background-clip: text; background-clip: text; color: transparent; }
</style>
