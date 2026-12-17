import { useAuthStore } from '@/stores/auth'

/**
 * Route guards mirror backend rules for a smooth UX:
 * login, role, email verification and account status.
 * The Laravel API re-checks all of them on every request.
 */
export function installGuards(router) {
  router.beforeEach(async (to) => {
    const auth = useAuthStore()
    await auth.init()

    // Employers hire; job-search pages send them to their own workspace.
    if (to.meta.seekerOnly && auth.isEmployer) {
      return auth.homeRoute
    }

    if (to.meta.guestOnly && auth.isAuthenticated) {
      return auth.homeRoute
    }

    if (to.meta.requiresAuth && !auth.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }

    if (auth.isAuthenticated && to.meta.requiresAuth) {
      const status = auth.user?.status
      if (status && status !== 'active' && to.name !== 'forbidden') {
        return { name: 'forbidden', query: { reason: status } }
      }
    }

    if (to.meta.roles && !to.meta.roles.includes(auth.role)) {
      return { name: 'forbidden', query: { from: to.fullPath } }
    }

    return true
  })

  router.afterEach((to) => {
    const title = to.meta.title
    document.title = title ? `${title} · Kaamyab` : 'Kaamyab — Jobs & Recruitment'
  })

  // A new deploy can invalidate lazy chunk names: reload once instead of a blank screen.
  router.onError((err, to) => {
    if (/Failed to fetch dynamically imported module|Importing a module script failed/i.test(err?.message || '')) {
      window.location.assign(to.fullPath)
    }
  })
}
