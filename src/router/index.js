import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { installGuards } from './guards'
import { config } from '@/utils/config'

const router = createRouter({
  history: config.routerMode === 'hash' ? createWebHashHistory() : createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    // Filter / pagination changes on the same page keep the user near the results.
    if (to.name === from.name && to.name === 'jobs') return { top: 0, behavior: 'smooth' }
    return { top: 0 }
  },
})

installGuards(router)

export default router
