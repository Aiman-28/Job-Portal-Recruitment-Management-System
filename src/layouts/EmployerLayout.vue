<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import BrandLogo from '@/components/layout/BrandLogo.vue'
import UserMenu from '@/components/layout/UserMenu.vue'
import NotificationsMenu from '@/components/employer/NotificationsMenu.vue'
import { useHiringStore } from '@/stores/hiring'
import { useAuthStore } from '@/stores/auth'
import { ANALYTICS_TABS, INTERVIEW_TABS, JOB_TABS, TOOL_TABS } from '@/utils/employerTabs'

/** Employer workspace: blue collapsible rail with flyout menus, and a white top bar. */
const route = useRoute()
const auth = useAuthStore()
const hiring = useHiringStore()
hiring.open() // before the pages below read it
watch(() => auth.user?.id ?? auth.user?.email, () => hiring.open())

const CREATE = [
  { label: 'Job post', to: { name: 'employer.job-create' } },
  { label: 'Interview', to: { name: 'employer.interviews', query: { new: '1' } } },
  { label: 'Hiring event', to: { name: 'employer.events', query: { new: '1' } } },
]
const NAV = [
  { key: 'jobs', label: 'Jobs', icon: 'briefcase', to: { name: 'employer.jobs' }, children: JOB_TABS, match: ['jobs', 'tags', 'job-create', 'job-edit', 'applicants', 'board'] },
  { key: 'candidates', label: 'Candidates', icon: 'users', to: { name: 'employer.candidates' }, match: ['candidates', 'application'] },
  { key: 'interviews', label: 'Interviews', icon: 'calendar', to: { name: 'employer.interviews' }, children: INTERVIEW_TABS, match: ['interviews', 'availability', 'events'] },
  { key: 'analytics', label: 'Analytics', icon: 'bar-chart', to: { name: 'employer.dashboard' }, children: ANALYTICS_TABS, match: ['dashboard', 'report-jobs', 'insights'] },
  { key: 'tools', label: 'Tools', icon: 'folder', to: { name: 'employer.tools' }, children: TOOL_TABS, match: ['tools', 'actions', 'automations', 'resources', 'exports'] },
]
const FOOT = [
  { key: 'company', label: 'Company profile', icon: 'building', to: { name: 'employer.company' }, match: ['company'] },
  { key: 'settings', label: 'Settings', icon: 'settings', to: { name: 'employer.settings' }, match: ['settings'] },
]
const current = computed(() => String(route.name || '').replace('employer.', ''))

const stored = (() => { try { return localStorage.getItem('hirely.rail') } catch { return null } })()
const collapsed = ref(stored === 'collapsed')
function toggleRail() {
  collapsed.value = !collapsed.value
  flyout.value = ''
  try { localStorage.setItem('hirely.rail', collapsed.value ? 'collapsed' : 'open') } catch { /* ignore */ }
}
const drawer = ref(false)
const flyout = ref('')
const show = (key) => { flyout.value = key }
const hide = (key) => { if (flyout.value === key) flyout.value = '' }
function onFocusOut(key, e) { if (!e.currentTarget.contains(e.relatedTarget)) hide(key) }
watch(() => route.fullPath, () => { drawer.value = false; flyout.value = '' })

function onKey(e) { if (e.key === 'Escape') { flyout.value = ''; drawer.value = false } }
// Another tab changed the saved interviews / tags: pick the change up.
function onStorage(e) { if (e.key === hiring.storageKey()) hiring.open(true) }
onMounted(() => {
  // On <body> so dialogs and toasts (teleported outside the layout) share the theme.
  document.body.classList.add('employer-theme')
  document.addEventListener('keydown', onKey)
  window.addEventListener('storage', onStorage)
})
onBeforeUnmount(() => {
  document.body.classList.remove('employer-theme')
  document.removeEventListener('keydown', onKey)
  window.removeEventListener('storage', onStorage)
})
</script>

<template>
  <div class="eshell" :class="{ collapsed }">
    <aside class="rail" :class="{ open: drawer }" aria-label="Employer navigation">
      <button type="button" class="item toggle desktop" :title="collapsed ? 'Expand' : 'Collapse'" :aria-label="collapsed ? 'Expand menu' : 'Collapse menu'" @click="toggleRail">
        <AppIcon :name="collapsed ? 'menu' : 'x'" :size="19" /><span class="label">Collapse</span>
      </button>
      <button type="button" class="item toggle mobile" aria-label="Close menu" @click="drawer = false"><AppIcon name="x" :size="19" /><span class="label">Close</span></button>

      <div class="group creator" @mouseenter="show('create')" @mouseleave="hide('create')" @focusout="onFocusOut('create', $event)">
        <button type="button" class="item create" aria-haspopup="true" :aria-expanded="flyout === 'create'" @click="show('create')">
          <AppIcon name="plus" :size="19" /><span class="label">Create new</span><AppIcon name="chevron-right" :size="16" class="caret" />
        </button>
        <div class="fly" :class="{ on: flyout === 'create' }">
          <RouterLink v-for="c in CREATE" :key="c.label" :to="c.to" @click="flyout = ''">{{ c.label }}</RouterLink>
        </div>
      </div>

      <nav class="list">
        <div v-for="n in NAV" :key="n.key" class="group" @mouseenter="show(n.key)" @mouseleave="hide(n.key)" @focusin="show(n.key)" @focusout="onFocusOut(n.key, $event)">
          <RouterLink :to="n.to" class="item" :class="{ active: n.match.includes(current) }" :title="collapsed && !n.children ? n.label : undefined" :aria-label="n.label" @click="flyout = ''">
            <AppIcon :name="n.icon" :size="19" /><span class="label">{{ n.label }}</span>
            <AppIcon v-if="n.children" name="chevron-right" :size="16" class="caret" />
          </RouterLink>
          <div v-if="n.children" class="fly" :class="{ on: flyout === n.key }">
            <RouterLink v-for="c in n.children" :key="c.label" :to="c.to" exact-active-class="here" @click="flyout = ''">{{ c.label }}</RouterLink>
          </div>
        </div>
      </nav>

      <div class="foot">
        <RouterLink v-for="n in FOOT" :key="n.key" :to="n.to" class="item" :class="{ active: n.match.includes(current) }" :title="collapsed ? n.label : undefined" :aria-label="n.label">
          <AppIcon :name="n.icon" :size="19" /><span class="label">{{ n.label }}</span>
        </RouterLink>
      </div>
    </aside>
    <div v-if="drawer" class="scrim" @click="drawer = false" />

    <div class="main">
      <header class="top">
        <button type="button" class="btn btn-ghost btn-icon burger" aria-label="Open menu" @click="drawer = true"><AppIcon name="menu" /></button>
        <BrandLogo to="/employer/jobs" />
        <div class="grow" />
        <RouterLink :to="{ name: 'employer.help' }" class="top-link" aria-label="Help"><AppIcon name="help" :size="18" /><span class="word">Help</span></RouterLink>
        <NotificationsMenu />
        <UserMenu />
      </header>
      <main class="content">
        <div v-if="hiring.saveFailed" class="alert alert-danger mb-3" role="alert"><AppIcon name="alert-triangle" />This browser could not save your change (storage is full or blocked).</div>
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in"><component :is="Component" :key="route.fullPath.split('?')[0]" /></Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<style scoped>
.eshell { --rail: 224px; min-height: 100vh; display: flex; }
.eshell.collapsed { --rail: 64px; }
.rail { width: var(--rail); flex: none; background: linear-gradient(180deg, var(--navy-2), var(--navy)); color: #fff; position: sticky; top: 0; height: 100vh; z-index: 60; display: flex; flex-direction: column; gap: 6px; padding: 10px 8px; transition: width .18s ease; }
.list, .foot { display: flex; flex-direction: column; gap: 4px; }
.foot { margin-top: auto; border-top: 1px solid rgba(255, 255, 255, .12); padding-top: 8px; }
.group { position: relative; }
.item { width: 100%; display: flex; align-items: center; gap: 12px; height: 44px; padding: 0 14px; border: 0; border-radius: 10px; background: none; color: #fff; font-weight: 600; font-size: .9rem; cursor: pointer; text-align: left; text-decoration: none !important; white-space: nowrap; }
.item .icon { flex: none; }
.item .label { flex: 1; overflow: hidden; text-align: left; }
.item:hover { background: rgba(255, 255, 255, .08); }
.item.active { background: var(--primary); box-shadow: 0 6px 14px -6px rgba(37, 99, 235, .8); }
.rail :focus-visible { box-shadow: 0 0 0 2px #fff; }
.create { background: #fff; color: #2563eb; margin-bottom: 4px; }
.create:hover { background: #eff6ff; }
.collapsed .rail .label, .collapsed .rail .caret { display: none; }
.collapsed .rail .item { justify-content: center; padding: 0; }
.fly { display: none; position: absolute; left: 100%; top: 0; padding-left: 10px; z-index: 70; }
.fly.on { display: block; }
.fly a { display: block; min-width: 196px; padding: 11px 14px; color: #fff; font-size: .88rem; background: var(--navy-2); text-decoration: none !important; white-space: nowrap; border-left: 6px solid var(--navy-2); border-right: 6px solid var(--navy-2); }
.fly a:first-child { border-top: 6px solid var(--navy-2); border-radius: 10px 10px 0 0; }
.fly a:last-child { border-bottom: 6px solid var(--navy-2); border-radius: 0 0 10px 10px; }
.fly a:hover { background: #22396f; }
.fly a.here { background: var(--primary); }
.main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.top { height: var(--topbar); background: #fff; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 8px; padding: 0 24px; position: sticky; top: 0; z-index: 40; }
.top-link { display: inline-flex; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 8px; font-weight: 600; font-size: .88rem; color: var(--text-2); text-decoration: none !important; }
.top-link:hover { background: var(--surface-2); color: var(--text); }
.content { padding: 24px 28px; max-width: 1280px; width: 100%; margin: 0 auto; }
.burger, .mobile, .scrim { display: none; }
@media (max-width: 960px) {
  .eshell, .eshell.collapsed { --rail: 260px; }
  .rail { position: fixed; left: 0; z-index: 90; overflow-y: auto; transform: translateX(-100%); visibility: hidden; transition: transform .22s ease, visibility .22s; }
  .rail.open { transform: none; visibility: visible; }
  .collapsed .rail .label, .collapsed .rail .caret { display: initial; }
  .collapsed .rail .item { justify-content: flex-start; padding: 0 14px; }
  .desktop { display: none; }
  .mobile { display: flex; }
  .burger { display: inline-flex; }
  /* Touch screens have no hover: show the sub-pages under their section. */
  .fly { display: block; position: static; padding: 0 0 4px 30px; }
  .fly a, .fly a:first-child, .fly a:last-child { background: none; min-width: 0; border: 0; border-radius: 8px; padding: 8px 12px; color: #e0e7ff; }
  .fly a.here { background: var(--primary); }
  .creator .fly:not(.on) { display: none; }
  .caret { visibility: hidden; }
  .list, .foot, .group { flex: none; }
  .scrim { display: block; position: fixed; inset: 0; background: rgba(15, 20, 38, .45); z-index: 80; }
  .content { padding: 18px 14px; }
  .top { padding: 0 10px; gap: 4px; }
  .word { display: none; }
}
</style>

<style>
body.employer-theme {
  --bg: #f6f7fb; --radius: 10px;
}
body.employer-theme .btn-primary { box-shadow: none; }
body.employer-theme .table th { background: var(--surface); text-transform: none; letter-spacing: 0; font-size: .82rem; color: var(--text-2); }
</style>
