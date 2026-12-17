<script setup>
import { onMounted, reactive } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import JobCard from '@/components/jobs/JobCard.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import { useAsync } from '@/composables/useAsync'
import { useJobActions } from '@/composables/useJobActions'
import { useCategoryStore } from '@/stores/categories'
import { useAuthStore } from '@/stores/auth'
import { publicService } from '@/services/publicService'

const router = useRouter()
const auth = useAuthStore()
const categories = useCategoryStore()
const { toggleSave, savingIds } = useJobActions()
const search = reactive({ keyword: '', location: '' })
const latest = useAsync(() => publicService.listJobs({ sort: 'newest', per_page: 6 }))

function submit() {
  const query = {}
  if (search.keyword.trim()) query.keyword = search.keyword.trim()
  if (search.location.trim()) query.location = search.location.trim()
  router.push({ name: 'jobs', query })
}

onMounted(() => { latest.run(); categories.load() })
const popular = ['Laravel', 'Vue.js', 'Marketing', 'Data analyst', 'Remote']
</script>

<template>
  <section class="hero">
    <span class="hb hb1" aria-hidden="true" /><span class="hb hb2" aria-hidden="true" />
    <div class="container hero-inner stagger">
      <span class="pill"><AppIcon name="sparkles" :size="14" />New roles added every day</span>
      <h1>Find the job that fits your life — <span class="grad-text">or the person who fits your team.</span></h1>
      <p class="lead">Search verified openings from trusted companies, apply with one CV, and follow every step of your application.</p>

      <form class="search card" role="search" @submit.prevent="submit">
        <label class="seg"><AppIcon name="search" /><input v-model="search.keyword" placeholder="Job title, skill or keyword" aria-label="Keyword" /></label>
        <span class="sep" />
        <label class="seg"><AppIcon name="map-pin" /><input v-model="search.location" placeholder="City or remote" aria-label="Location" /></label>
        <AppButton type="submit" size="lg">Search jobs</AppButton>
      </form>
      <div class="row popular">
        <span class="subtle">Popular:</span>
        <RouterLink v-for="p in popular" :key="p" :to="{ name: 'jobs', query: { keyword: p } }" class="chip">{{ p }}</RouterLink>
      </div>
    </div>
  </section>

  <section class="container mt-5">
    <div class="row-between mb-3">
      <div><h2>Browse by category</h2><p class="muted mt-1">Jump straight into the field you know best.</p></div>
      <AppButton variant="secondary" to="/jobs" icon-right="arrow-right">All jobs</AppButton>
    </div>
    <div v-if="categories.loading && !categories.items.length" class="grid grid-4"><div v-for="i in 8" :key="i" class="skeleton" style="height: 64px" /></div>
    <p v-else-if="categories.error?.status === 401" class="subtle"><RouterLink :to="{ name: 'login' }">Sign in</RouterLink> to browse categories.</p>
    <p v-else-if="categories.error" class="subtle">Categories are unavailable right now.</p>
    <div v-else-if="categories.items.length" class="grid grid-4 stagger">
      <RouterLink v-for="c in categories.items.slice(0, 8)" :key="c.id" :to="{ name: 'jobs', query: { category: c.id } }" class="card hoverable cat">
        <span class="cat-ic"><AppIcon name="layers" /></span>
        <span class="grow"><span class="strong">{{ c.name }}</span><span v-if="c.jobs_count != null" class="xs muted d-block">{{ c.jobs_count }} open roles</span></span>
        <AppIcon name="chevron-right" :size="16" class="muted" />
      </RouterLink>
    </div>
  </section>

  <section class="container mt-5">
    <div class="row-between mb-3">
      <div><h2>Latest jobs</h2><p class="muted mt-1">Freshly approved openings.</p></div>
    </div>
    <SkeletonBlock v-if="latest.loading.value" variant="list" :count="3" />
    <ErrorState v-else-if="latest.error.value" :error="latest.error.value" :retry="latest.run" compact />
    <EmptyState v-else-if="!latest.data.value?.items.length" icon="briefcase" title="No open jobs yet" message="New roles are posted every day — check back soon." compact />
    <div v-else class="grid grid-2 stagger">
      <JobCard v-for="job in latest.data.value.items" :key="job.id" :job="job" :saving="savingIds.has(job.id)" @toggle-save="toggleSave" />
    </div>
  </section>

  <section class="container mt-5">
    <div class="grid grid-2 stagger">
      <div class="card card-body split hoverable">
        <span class="badge tone-violet">For candidates</span>
        <h2 class="mt-2">Apply once, track everything</h2>
        <ul class="steps">
          <li><AppIcon name="user" />Build a profile with your skills and experience</li>
          <li><AppIcon name="file-text" />Upload your CV as a private PDF</li>
          <li><AppIcon name="kanban" />See every status change, with email alerts</li>
        </ul>
        <AppButton v-if="!auth.isAuthenticated" :to="{ name: 'register', query: { role: 'candidate' } }" icon-right="arrow-right">Create candidate account</AppButton>
      </div>
      <div class="card card-body split dark hoverable">
        <span class="badge tone-green">For employers</span>
        <h2 class="mt-2">Hire with a clear pipeline</h2>
        <ul class="steps">
          <li><AppIcon name="building" />Set up your company page and logo</li>
          <li><AppIcon name="briefcase" />Post jobs — reviewed for quality before going live</li>
          <li><AppIcon name="kanban" />Move applicants across a drag-and-drop board</li>
        </ul>
        <AppButton v-if="!auth.isAuthenticated" variant="secondary" :to="{ name: 'register', query: { role: 'employer' } }" icon-right="arrow-right">Start hiring</AppButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero { position: relative; overflow: hidden; background: radial-gradient(900px 400px at 85% -20%, #dbe8ff 0%, transparent 60%), radial-gradient(700px 300px at 0% 0%, #eef2ff 0%, transparent 60%), var(--bg); padding: 64px 0 40px; border-bottom: 1px solid var(--border); }
.hb { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .5; pointer-events: none; animation: drift 20s ease-in-out infinite; }
.hb1 { width: 380px; height: 380px; background: #c7d2fe; left: -120px; top: -80px; }
.hb2 { width: 320px; height: 320px; background: #bbf7d0; right: -100px; bottom: -140px; animation-delay: -8s; }
.hero-inner { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 18px; }
.pill { display: inline-flex; align-items: center; gap: 6px; background: var(--surface); border: 1px solid var(--border); padding: 6px 12px; border-radius: 99px; font-size: .8rem; font-weight: 600; color: var(--primary); }
.hero h1 { font-size: clamp(2rem, 4.4vw, 3.2rem); max-width: 860px; letter-spacing: -.03em; }
.hl { color: var(--primary); }
.lead { max-width: 620px; color: var(--text-2); font-size: 1.08rem; }
.search { transition: box-shadow .3s, transform .3s var(--ease-out); display: flex; align-items: center; width: 100%; max-width: 780px; padding: 8px; gap: 6px; box-shadow: var(--shadow); margin-top: 8px; border-radius: 16px; }
.seg { flex: 1; display: flex; align-items: center; gap: 10px; padding: 0 12px; color: var(--text-3); min-width: 0; }
.search:focus-within { box-shadow: 0 0 0 4px rgba(37, 99, 235, .14), 0 20px 40px -20px rgba(37, 99, 235, .45); transform: translateY(-2px); }
.seg { transition: color .2s; } .seg:focus-within { color: var(--primary); }
.cat:hover .cat-ic { transform: rotate(-8deg) scale(1.1); background: var(--grad-primary); color: #fff; }
.cat-ic { transition: transform .35s var(--ease-spring), background .25s, color .25s; }
.seg input { border: 0; outline: none; width: 100%; height: 44px; background: transparent; color: var(--text); }
.sep { width: 1px; height: 28px; background: var(--border); }
.popular { justify-content: center; --gap: 8px; }
.popular .chip { text-decoration: none; }
.popular .chip:hover { border-color: var(--primary); color: var(--primary); }
.cat { display: flex; gap: 12px; align-items: center; padding: 14px 16px; color: var(--text); text-decoration: none !important; }
.cat-ic { width: 38px; height: 38px; border-radius: 10px; background: var(--primary-50); color: var(--primary); display: grid; place-items: center; flex: none; }
.d-block { display: block; }
.split { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; padding: 28px; }
.split.dark { background: linear-gradient(150deg, #0f172a, #1e293b); border-color: #0f172a; color: #fff; }
.split.dark h2 { color: #fff; }
.split.dark .steps li { color: #cbd5e1; }
.steps { list-style: none; padding: 0; margin: 4px 0 8px; display: flex; flex-direction: column; gap: 10px; }
.steps li { display: flex; gap: 10px; align-items: center; color: var(--text-2); }
@media (max-width: 640px) {
  .hero { padding: 40px 0 28px; }
  .search { flex-direction: column; align-items: stretch; }
  .sep { display: none; }
  .seg { border: 1px solid var(--border); border-radius: 10px; }
}
</style>
