<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import BrandLogo from './BrandLogo.vue'
import UserMenu from './UserMenu.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const auth = useAuthStore()
const route = useRoute()
const mobileOpen = ref(false)
watch(() => route.fullPath, () => { mobileOpen.value = false })
</script>

<template>
  <header class="site-header">
    <div class="container bar">
      <BrandLogo />
      <nav class="links" aria-label="Main">
        <template v-if="auth.isEmployer">
          <RouterLink :to="{ name: 'employer.job-create' }">Post a job</RouterLink>
          <RouterLink :to="{ name: 'employer.jobs' }">Jobs</RouterLink>
          <RouterLink :to="{ name: 'employer.candidates' }">Candidates</RouterLink>
          <RouterLink :to="{ name: 'employer.company' }">Company profile</RouterLink>
        </template>
        <template v-else>
          <RouterLink to="/jobs">Find jobs</RouterLink>
          <RouterLink to="/companies">Companies</RouterLink>
          <RouterLink v-if="!auth.isAuthenticated" :to="{ name: 'register', query: { role: 'employer' } }">Post a job</RouterLink>
        </template>
      </nav>
      <div class="right">
        <template v-if="auth.isAuthenticated">
          <AppButton variant="soft" size="sm" :to="auth.homeRoute" icon="dashboard" class="hide-sm">Dashboard</AppButton>
          <UserMenu />
        </template>
        <template v-else>
          <AppButton variant="ghost" :to="{ name: 'login', query: route.name === 'job-details' ? { redirect: route.fullPath } : {} }" class="hide-sm">Sign in</AppButton>
          <AppButton :to="{ name: 'register' }" class="hide-sm">Get started</AppButton>
        </template>
        <button class="btn btn-ghost btn-icon menu-btn" :aria-expanded="mobileOpen" aria-label="Menu" @click="mobileOpen = !mobileOpen"><AppIcon :name="mobileOpen ? 'x' : 'menu'" /></button>
      </div>
    </div>
    <Transition name="fade">
      <div v-if="mobileOpen" class="mobile container">
        <template v-if="auth.isEmployer">
          <RouterLink :to="{ name: 'employer.job-create' }">Post a job</RouterLink>
          <RouterLink :to="{ name: 'employer.jobs' }">Jobs</RouterLink>
          <RouterLink :to="{ name: 'employer.candidates' }">Candidates</RouterLink>
          <RouterLink :to="{ name: 'employer.company' }">Company profile</RouterLink>
        </template>
        <template v-else>
          <RouterLink to="/jobs">Find jobs</RouterLink>
          <RouterLink to="/companies">Companies</RouterLink>
        </template>
        <template v-if="auth.isAuthenticated"><RouterLink :to="auth.homeRoute">Dashboard</RouterLink></template>
        <template v-else>
          <RouterLink :to="{ name: 'register', query: { role: 'employer' } }">Post a job</RouterLink>
          <div class="row mt-2"><AppButton variant="secondary" :to="{ name: 'login' }" class="grow">Sign in</AppButton><AppButton :to="{ name: 'register' }" class="grow">Get started</AppButton></div>
        </template>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.site-header { position: sticky; top: 0; z-index: 50; background: rgba(255, 255, 255, .88); backdrop-filter: saturate(180%) blur(12px); border-bottom: 1px solid var(--border); }
.bar { height: 66px; display: flex; align-items: center; gap: 28px; }
.links { display: flex; gap: 4px; }
.links a { padding: 8px 12px; border-radius: 8px; color: var(--text-2); font-weight: 600; font-size: .92rem; text-decoration: none; }
.links a:hover, .links a.router-link-active { color: var(--text); background: var(--surface-2); }
.right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.menu-btn { display: none; }
.mobile { display: none; }
@media (max-width: 768px) {
  .links, .hide-sm { display: none !important; }
  .menu-btn { display: inline-flex; }
  .mobile { display: flex; flex-direction: column; padding-bottom: 16px; gap: 2px; }
  .mobile > a { padding: 10px 4px; font-weight: 600; color: var(--text); border-bottom: 1px solid var(--border); }
}
</style>
