<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notifications'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/ui/AppIcon.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { titleCase } from '@/utils/format'

const auth = useAuthStore()
const router = useRouter()
const toast = useToastStore()
const notifications = useNotificationStore()
const open = ref(false)
const root = ref(null)
const loggingOut = ref(false)

const links = computed(() => {
  if (auth.isCandidate) return [
    { label: 'Dashboard', to: { name: 'candidate.dashboard' }, icon: 'dashboard' },
    { label: 'My profile', to: { name: 'candidate.profile' }, icon: 'user' },
    { label: 'Applications', to: { name: 'candidate.applications' }, icon: 'send' },
    { label: 'Saved jobs', to: { name: 'candidate.saved' }, icon: 'bookmark' },
  ]
  if (auth.isEmployer) return [
    { label: 'Analytics', to: { name: 'employer.dashboard' }, icon: 'trending-up' },
    { label: 'Candidates', to: { name: 'employer.candidates' }, icon: 'users' },
    { label: 'Company profile', to: { name: 'employer.company' }, icon: 'building' },
    { label: 'My jobs', to: { name: 'employer.jobs' }, icon: 'briefcase' },
    { label: 'Post a job', to: { name: 'employer.job-create' }, icon: 'plus' },
  ]
  if (auth.isAdmin) return [{ label: 'Admin dashboard', to: { name: 'admin.dashboard' }, icon: 'shield' }]
  return []
})

const settingsRoute = computed(() => (auth.role ? { name: `${auth.role}.settings` } : null))

async function logout() {
  loggingOut.value = true
  await auth.logout()
  notifications.reset()
  loggingOut.value = false
  open.value = false
  toast.success('You have been signed out.', 'Goodbye')
  router.replace({ name: 'login' })
}
function onDoc(e) { if (root.value && !root.value.contains(e.target)) open.value = false }
onMounted(() => document.addEventListener('click', onDoc))
onBeforeUnmount(() => document.removeEventListener('click', onDoc))
</script>

<template>
  <div ref="root" class="um">
    <button class="trigger" :aria-expanded="open" aria-haspopup="menu" @click="open = !open">
      <UserAvatar :user="auth.user" />
      <span class="who"><span class="strong small truncate">{{ auth.user?.name }}</span><span class="xs muted">{{ titleCase(auth.role) }}</span></span>
      <AppIcon name="chevron-down" :size="16" class="muted" />
    </button>
    <Transition name="fade">
      <div v-if="open" class="menu card" role="menu" @click="open = false">
        <div class="menu-head">
          <p class="strong small truncate">{{ auth.user?.name }}</p>
          <p class="xs muted truncate">{{ auth.user?.email }}</p>
        </div>
        <RouterLink v-for="l in links" :key="l.label" :to="l.to" class="item" role="menuitem"><AppIcon :name="l.icon" :size="16" />{{ l.label }}</RouterLink>
        <RouterLink v-if="settingsRoute" :to="settingsRoute" class="item" role="menuitem"><AppIcon name="lock" :size="16" />Settings</RouterLink>
        <RouterLink v-if="!auth.isEmployer" to="/jobs" class="item" role="menuitem"><AppIcon name="search" :size="16" />Browse jobs</RouterLink>
        <button class="item danger" role="menuitem" :disabled="loggingOut" @click.stop="logout"><AppIcon name="log-out" :size="16" />{{ loggingOut ? 'Signing out…' : 'Sign out' }}</button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.um { position: relative; }
.trigger { display: flex; align-items: center; gap: 10px; border: 1px solid transparent; background: none; padding: 4px 8px 4px 4px; border-radius: 999px; cursor: pointer; }
.trigger:hover { background: var(--surface-2); }
.who { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.2; max-width: 150px; }
.menu { position: absolute; right: 0; top: calc(100% + 8px); width: 240px; padding: 6px; z-index: 60; box-shadow: var(--shadow-lg); }
.menu-head { padding: 8px 10px 10px; border-bottom: 1px solid var(--border); margin-bottom: 4px; }
.item { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 8px; color: var(--text-2); font-size: .9rem; font-weight: 500; width: 100%; border: 0; background: none; cursor: pointer; text-align: left; text-decoration: none !important; }
.item:hover { background: var(--surface-2); color: var(--text); }
.item.danger { color: var(--danger); }
@media (max-width: 640px) { .who { display: none; } }
</style>
