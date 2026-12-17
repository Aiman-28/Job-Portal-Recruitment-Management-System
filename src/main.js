import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import http, { setHttpHandlers } from './services/http'
import { useAuthStore } from './stores/auth'
import { useToastStore } from './stores/toast'
import { useNotificationStore } from './stores/notifications'
import './assets/main.css'

async function bootstrap() {
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)

  const auth = useAuthStore()
  const toast = useToastStore()
  const notifications = useNotificationStore()

  /** Session lost (401) or expired (419): clear state and send to login, keeping the return path. */
  function sendToLogin(message) {
    const wasLoggedIn = auth.isAuthenticated
    auth.clear()
    notifications.reset()
    const current = router.currentRoute.value
    if (wasLoggedIn) toast.warning(message, 'Signed out')
    if (current.meta.requiresAuth) {
      router.replace({ name: 'login', query: { redirect: current.fullPath } })
    }
  }

  setHttpHandlers({
    onUnauthorized: (serverMessage) => {
      const justSignedIn = Date.now() - auth.signedInAt < 15000
      sendToLogin(justSignedIn
        ? `Login worked, but the server rejected its own token${serverMessage ? ` ("${serverMessage}")` : ''}. Please ask the backend developer to check token authentication.`
        : 'Your session has ended. Please sign in again.')
    },
    onSessionExpired: () => sendToLogin('Your session expired. Please sign in again to continue.'),
    onUnverified: () => {},
  })

  app.use(router)

  app.config.errorHandler = (err) => {
    console.error(err)
    toast.error('An unexpected error occurred. Please refresh the page.')
  }

  await router.isReady()
  app.mount('#app')
}

bootstrap()
