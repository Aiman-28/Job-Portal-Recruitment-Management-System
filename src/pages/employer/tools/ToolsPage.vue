<script setup>
import AppIcon from '@/components/ui/AppIcon.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { TOOL_TABS } from '@/utils/employerTabs'

const CARDS = [
  { to: 'employer.actions', icon: 'check-circle', title: 'Action centre', text: 'See what needs your attention and take the next step.' },
  { to: 'employer.automations', icon: 'zap', title: 'Automations', text: 'Let Kaamyab do small repeated steps for you.' },
  { to: 'employer.resources', icon: 'book', title: 'Resource library', text: 'Job post templates and candidate messages.' },
  { to: 'employer.exports', icon: 'download', title: 'Exports', text: 'Download jobs, candidates and interviews for other tools.' },
]
</script>

<template>
  <div>
    <SubNav title="Tools" :tabs="TOOL_TABS" />
    <div class="grid grid-4">
      <RouterLink v-for="c in CARDS" :key="c.to" :to="{ name: c.to }" class="card hoverable card-body tool">
        <span class="ic"><AppIcon :name="c.icon" :size="28" /></span>
        <h3>{{ c.title }}</h3>
        <p class="small muted">{{ c.text }}</p>
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.tool { display: flex; flex-direction: column; gap: 10px; color: inherit; text-decoration: none !important; min-height: 200px; }
.ic { width: 60px; height: 60px; border-radius: 16px; background: var(--primary-50); color: var(--primary); display: grid; place-items: center; }
</style>
