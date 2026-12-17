<script setup>
import BrandLogo from './BrandLogo.vue'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="container cols">
      <div class="stack" style="--gap: 10px; max-width: 320px">
        <BrandLogo />
        <p class="muted small">Kaamyab connects candidates with employers and gives hiring teams one place to post jobs, review applicants and track every stage.</p>
      </div>
      <div v-if="!auth.isEmployer">
        <h4>Candidates</h4>
        <RouterLink to="/jobs">Browse jobs</RouterLink>
        <RouterLink :to="{ name: 'register', query: { role: 'candidate' } }">Create a profile</RouterLink>
        <RouterLink :to="{ name: 'candidate.saved' }">Saved jobs</RouterLink>
      </div>
      <div>
        <h4>Employers</h4>
        <RouterLink :to="auth.isEmployer ? { name: 'employer.job-create' } : { name: 'register', query: { role: 'employer' } }">Post a job</RouterLink>
        <RouterLink :to="{ name: 'employer.dashboard' }">Employer dashboard</RouterLink>
        <RouterLink v-if="auth.isEmployer" :to="{ name: 'employer.jobs' }">My jobs</RouterLink>
        <RouterLink v-else to="/companies">Company directory</RouterLink>
      </div>
    </div>
    <div class="container base subtle">© {{ year }} Kaamyab. All rights reserved.</div>
  </footer>
</template>

<style scoped>
.footer { background: var(--surface); border-top: 1px solid var(--border); margin-top: 64px; }
.cols { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 32px; padding-top: 40px; padding-bottom: 28px; }
h4 { font-size: .85rem; text-transform: uppercase; letter-spacing: .05em; color: var(--text-3); margin-bottom: 12px; }
.cols a { display: block; color: var(--text-2); font-size: .92rem; padding: 4px 0; }
.base { padding-top: 16px; padding-bottom: 24px; border-top: 1px solid var(--border); }
@media (max-width: 640px) { .cols { grid-template-columns: 1fr 1fr; } .cols > :first-child { grid-column: 1 / -1; } }
</style>
