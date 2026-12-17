<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BrandLogo from './BrandLogo.vue'
import UserMenu from './UserMenu.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useAuthStore } from '@/stores/auth'

/** Shared sidebar + topbar frame for Candidate, Employer and Admin layouts. */
defineProps({
  nav: { type: Array, required: true }, // [{ label, to, icon, badge, exact }] or { section: 'Title' }
  area: { type: String, required: true },
})
const route = useRoute()
const auth = useAuthStore()
const open = ref(false)
watch(() => route.fullPath, () => { open.value = false })

// Desktop: the sidebar can be closed down to a narrow icon bar; the choice is remembered.
const KEY = 'hirely.sidebar'
const collapsed = ref((() => { try { return localStorage.getItem(KEY) === 'collapsed' } catch { return false } })())
function toggleSidebar() {
  collapsed.value = !collapsed.value
  try { localStorage.setItem(KEY, collapsed.value ? 'collapsed' : 'open') } catch { /* private mode */ }
}
</script>

<template>
  <div class="shell" :class="{ collapsed }">
    <aside class="sidebar" :class="{ open }">
      <div class="side-head">
        <BrandLogo to="/" light class="brand-link" />
        <button type="button" class="btn btn-ghost btn-icon btn-sm toggle" :aria-label="collapsed ? 'Open sidebar' : 'Close sidebar'" :title="collapsed ? 'Open sidebar' : 'Close sidebar'" :aria-expanded="!collapsed" @click="toggleSidebar"><AppIcon :name="collapsed ? 'menu' : 'x'" /></button>
        <button class="btn btn-ghost btn-icon btn-sm close" aria-label="Close menu" @click="open = false"><AppIcon name="x" /></button>
      </div>
      <span class="area">{{ area }}</span>
      <slot name="sidebar-action" />
      <nav class="nav" :aria-label="`${area} navigation`">
        <template v-for="(item, i) in nav" :key="i">
          <p v-if="item.section" class="section">{{ item.section }}</p>
          <RouterLink v-else :to="item.to" class="nav-item" :title="collapsed ? item.label : undefined" :aria-label="item.label" :exact-active-class="item.exact ? 'active' : ''" :active-class="item.exact ? '' : 'active'">
            <AppIcon :name="item.icon" :size="18" />
            <span class="grow label">{{ item.label }}</span>
            <span v-if="item.badge" class="nbadge">{{ item.badge }}</span>
          </RouterLink>
        </template>
      </nav>
      <div v-if="!auth.isEmployer" class="side-foot">
        <RouterLink to="/jobs" class="nav-item" :title="collapsed ? 'Public job board' : undefined" aria-label="Public job board"><AppIcon name="globe" :size="18" /><span class="label">Public job board</span></RouterLink>
      </div>
    </aside>
    <div v-if="open" class="scrim" @click="open = false" />

    <div class="main">
      <header class="topbar">
        <button class="btn btn-ghost btn-icon menu" aria-label="Open menu" @click="open = true"><AppIcon name="menu" /></button>
        <div class="grow" />
        <slot name="topbar" />
        <UserMenu />
      </header>
      <main class="content">
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in"><component :is="Component" :key="route.fullPath.split('?')[0]" /></Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<style scoped>
.shell { min-height: 100vh; display: flex; }
.sidebar { width: var(--sidebar); flex: none; background: linear-gradient(180deg, var(--navy-2), var(--navy)); color: #fff; position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; padding: 18px 14px; gap: 14px; }
.sidebar :focus-visible { box-shadow: 0 0 0 2px #fff; }
.side-head { display: flex; align-items: center; justify-content: space-between; padding: 0 6px; }
.close, .toggle { color: #fff; }
.close { display: none; }
.close:hover:not(:disabled), .toggle:hover:not(:disabled) { background: rgba(255, 255, 255, .14); color: #fff; }
.area { align-self: flex-start; margin-left: 6px; font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; padding: 4px 10px; border-radius: 99px; background: rgba(255, 255, 255, .18); }
.nav { display: flex; flex-direction: column; gap: 2px; overflow: hidden auto; flex: 1; scrollbar-color: rgba(255, 255, 255, .4) transparent; }
.section { font-size: .7rem; text-transform: uppercase; letter-spacing: .06em; color: #8fa3cc; font-weight: 700; padding: 14px 10px 6px; }
.nav-item { flex: none; transition: background .2s, color .2s, transform .2s var(--ease-out); display: flex; align-items: center; gap: 11px; padding: 9px 10px; border-radius: 9px; color: #fff; font-weight: 600; font-size: .9rem; text-decoration: none !important; }
.nav-item:hover { background: rgba(255, 255, 255, .08); transform: translateX(3px); }
.nav-item .icon { transition: transform .3s var(--ease-spring); }
.nav-item:hover .icon { transform: scale(1.12); }
.nav-item.active { background: var(--primary); color: #fff; box-shadow: 0 6px 14px -6px rgba(37, 99, 235, .8); }
.nbadge { background: var(--danger); color: #fff; font-size: .7rem; padding: 1px 7px; border-radius: 99px; }
.side-foot { border-top: 1px solid rgba(255, 255, 255, .12); padding-top: 10px; }
.main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.topbar { height: var(--topbar); background: rgba(255, 255, 255, .9); backdrop-filter: blur(10px); border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 8px; padding: 0 24px; position: sticky; top: 0; z-index: 40; }
.menu { display: none; }
.content { padding: 28px; max-width: 1280px; width: 100%; margin: 0 auto; }
.scrim { display: none; }
@media (min-width: 961px) {
  .sidebar { transition: width .18s ease; }
  .collapsed .sidebar { width: 68px; padding-left: 10px; padding-right: 10px; }
  .collapsed .side-head { justify-content: center; padding: 0; }
  .collapsed .brand-link, .collapsed .area, .collapsed .label { display: none; }
  .collapsed .section { height: 1px; margin: 8px 6px; padding: 0; overflow: hidden; background: rgba(255, 255, 255, .25); color: transparent; flex: none; }
  .collapsed .nav-item { justify-content: center; padding: 11px 0; position: relative; }
  .collapsed .nav-item:hover { transform: none; }
  .collapsed .nbadge { position: absolute; top: 2px; right: 4px; padding: 0 5px; }
}
@media (max-width: 960px) {
  .toggle { display: none; }
  .sidebar { position: fixed; z-index: 90; left: 0; transform: translateX(-100%); transition: transform .22s ease; box-shadow: var(--shadow-lg); }
  .sidebar.open { transform: none; }
  .close, .menu { display: inline-flex; }
  .scrim { display: block; position: fixed; inset: 0; background: rgba(15, 20, 38, .4); z-index: 80; }
  .content { padding: 20px 16px; }
  .topbar { padding: 0 12px; }
}
</style>
