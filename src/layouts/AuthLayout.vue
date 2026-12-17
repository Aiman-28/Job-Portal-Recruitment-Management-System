<script setup>
/**
 * Split-screen sign-in / sign-up.
 *  Switching between Sign in / Sign up / Forgot password slides the form the same way.
 *  /register                 -> choose a side: Hiring (left) or Seeking a job (right)
 *  ?role=employer            -> the form slides in from the right, the Hiring side stays
 *  ?role=candidate           -> the form slides in from the left, the Job seeker side stays
 *  /login without a role     -> side follows ?redirect=, else the last side used
 */
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import RoleFigure from '@/components/auth/RoleFigure.vue'
import { config } from '@/utils/config'
import '@/assets/auth.css'

const SIDE_KEY = 'hirely.authSide'
const route = useRoute()
const router = useRouter()

function lastSide() {
  try { return localStorage.getItem(SIDE_KEY) === 'employer' ? 'employer' : 'candidate' } catch { return 'candidate' }
}
const side = computed(() => {
  const role = route.query.role
  if (role === 'employer' || (role === 'admin' && config.allowAdminSignup)) return 'employer'
  if (role === 'candidate') return 'candidate'
  if (route.name === 'register') return null // chooser
  if (String(route.query.redirect || '').startsWith('/employer')) return 'employer'
  return lastSide()
})
watch(side, (s) => { if (s) { try { localStorage.setItem(SIDE_KEY, s) } catch { /* private mode */ } } }, { immediate: true })

// The form that is sliding away must keep showing the same page, so freeze it while no side is picked.
const formRoute = shallowRef(router.currentRoute.value)
watch(() => route.fullPath, () => { if (side.value) formRoute.value = router.currentRoute.value })

// A page opened straight on a form shows the split screen for a moment, then plays the same slide.
const ready = ref(false)
let timer
onMounted(() => { timer = setTimeout(() => { ready.value = true }, 220) })
onBeforeUnmount(() => clearTimeout(timer))
const shown = computed(() => (ready.value ? side.value : null))

function to(name, role) {
  const redirect = route.query.redirect
  return { name, query: { role, ...(redirect ? { redirect } : {}) } }
}
</script>

<template>
  <main class="stage" :class="shown ? `is-${shown}` : 'is-choose'">
    <section class="half hire" :inert="shown === 'candidate'" aria-label="Hiring">
      <div class="hero">
        <h2>I’m here to hire</h2>
        <RoleFigure role="employer" />
      </div>
      <div class="actions" :inert="!!shown">
        <RouterLink class="cta" :to="to('register', 'employer')">Sign up as recruiter</RouterLink>
        <p>Already have an account?</p>
        <RouterLink class="login" :to="to('login', 'employer')">Login here</RouterLink>
        <RouterLink v-if="config.allowAdminSignup" class="admin" :to="to('register', 'admin')">Admin sign-up (development)</RouterLink>
      </div>
    </section>

    <section class="half seek" :inert="shown === 'employer'" aria-label="Job seeking">
      <div class="hero">
        <h2>I’m here to find a job</h2>
        <RoleFigure role="candidate" />
      </div>
      <div class="actions" :inert="!!shown">
        <RouterLink class="cta" :to="to('register', 'candidate')">Sign up as a job seeker</RouterLink>
        <p>Already have an account?</p>
        <RouterLink class="login" :to="to('login', 'candidate')">Login here</RouterLink>
      </div>
    </section>

    <RouterLink to="/" class="logo-box" :inert="!!shown" aria-label="Kaamyab home">Kaamyab</RouterLink>

    <!-- Two sheets, so a leaving form slides back the way it came -->
    <Transition name="from-right">
      <div v-if="shown === 'employer'" class="sheet right">
        <div class="inner">
          <RouterView v-slot="{ Component, route: r }" :route="formRoute">
            <Transition name="auth-turn" mode="out-in"><component :is="Component" :key="r.name" /></Transition>
          </RouterView>
        </div>
      </div>
    </Transition>
    <Transition name="from-left">
      <div v-if="shown === 'candidate'" class="sheet left">
        <div class="inner">
          <RouterView v-slot="{ Component, route: r }" :route="formRoute">
            <Transition name="auth-turn" mode="out-in"><component :is="Component" :key="r.name" /></Transition>
          </RouterView>
        </div>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.stage { --t: .75s cubic-bezier(.25, .7, .25, 1); position: relative; display: grid; grid-template-columns: 1fr 1fr; height: 100vh; height: 100dvh; min-height: 560px; overflow: hidden; }
.half { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: clamp(20px, 5vh, 44px); padding: 24px; color: #fff; text-align: center; }
.hire { background: linear-gradient(160deg, #1e3a8a 0%, var(--navy) 100%); }
.seek { background: linear-gradient(160deg, #2563eb 0%, #4f46e5 100%); }

.hero { display: flex; flex-direction: column; gap: clamp(18px, 5vh, 44px); transition: transform var(--t); }
.hero h2 { color: #fff; font-size: clamp(1.25rem, 2.1vw, 1.7rem); text-shadow: 0 1px 2px rgba(10, 50, 110, .18); }
.actions { position: relative; display: flex; flex-direction: column; align-items: center; gap: 8px; transition: opacity var(--t), transform var(--t); }
.actions p { margin-top: 12px; font-size: .88rem; font-weight: 600; }
.cta { display: grid; place-items: center; min-width: 250px; height: 44px; padding: 0 26px; border-radius: 99px; background: #fff; color: #2563eb; font-size: .82rem; font-weight: 800; letter-spacing: .03em; text-transform: uppercase; text-decoration: none !important;
  box-shadow: 0 10px 22px -10px rgba(5, 30, 90, .55); transition: transform .2s ease, box-shadow .2s ease; }
.seek .cta { color: #4338ca; }
.cta:hover { transform: translateY(-3px); box-shadow: 0 16px 28px -10px rgba(5, 30, 90, .6); }
.login { color: #fff; font-weight: 700; font-size: .9rem; text-decoration: underline; }
.admin { position: absolute; top: calc(100% + 14px); white-space: nowrap; color: rgba(255, 255, 255, .85); font-size: .76rem; }
.cta:focus-visible, .login:focus-visible, .admin:focus-visible, .logo-box:focus-visible { outline: 3px solid #0b1f55; outline-offset: 3px; }

/* Once a side is chosen its picture settles in the middle and the buttons fade away */
.is-employer .hire .hero, .is-candidate .seek .hero { transform: translateY(clamp(40px, 8.5vh, 80px)); }
.is-employer .actions, .is-candidate .actions { opacity: 0; transform: translateY(14px); pointer-events: none; }

.logo-box { position: absolute; z-index: 1; left: 50%; top: 50%; translate: -50% -50%; width: 132px; height: 132px; display: grid; place-items: center; border-radius: 8px; background: #fff; color: #2563eb; font-family: var(--font-display); font-weight: 800; font-size: 1.35rem; text-decoration: none !important;
  box-shadow: 0 18px 36px -14px rgba(5, 30, 90, .5); transition: opacity var(--t), scale var(--t); }
.is-employer .logo-box, .is-candidate .logo-box { opacity: 0; scale: .6; pointer-events: none; }

.sheet { position: absolute; z-index: 2; top: 0; bottom: 0; width: 50%; display: flex; overflow: hidden auto; background: #fff;
  --primary: #2563eb; --primary-600: #1d4ed8; --primary-50: #eff6ff; --primary-100: #dbeafe; --grad-primary: #2563eb; --ring: 0 0 0 3px rgba(37, 99, 235, .2); }
.sheet :deep(a) { color: #2563eb; }
.sheet :deep(a.af-skip) { color: var(--text-3); }
.sheet :deep(a.af-submit), .sheet :deep(a.btn-primary) { color: #fff; }
.sheet.right { right: 0; --dir: 1; }
.sheet.left { left: 0; --dir: -1; }
.inner { width: 100%; max-width: 420px; margin: auto; padding: 32px 28px; }

.from-right-enter-active, .from-right-leave-active, .from-left-enter-active, .from-left-leave-active { transition: transform var(--t), opacity var(--t); }
.from-right-enter-from, .from-right-leave-to { transform: translateX(100%); opacity: .25; }
.from-left-enter-from, .from-left-leave-to { transform: translateX(-100%); opacity: .25; }

/* Form -> form: the old one goes out to the screen edge, the new one slides in from it */
.auth-turn-enter-active { transition: opacity .6s ease, transform var(--t); }
.auth-turn-leave-active { transition: opacity .22s ease, transform .22s ease-in; }
.auth-turn-enter-from, .auth-turn-leave-to { opacity: 0; transform: translateX(calc(var(--dir, 1) * 45%)); }

@media (max-width: 820px) {
  .stage { grid-template-columns: 1fr; grid-template-rows: 1fr 1fr; min-height: 780px; height: max(100dvh, 780px); }
  .is-employer, .is-candidate { height: 100vh; height: 100dvh; min-height: 0; }
  .half { gap: 14px; padding: 18px; }
  .hire { padding-bottom: 52px; }
  .seek { padding-top: 52px; }
  .hero { gap: 10px; }
  .hero :deep(.figure) { height: 128px; }
  .actions p { margin-top: 4px; }
  .admin { position: static; }
  .logo-box { width: 84px; height: 84px; font-size: 1rem; }
  .sheet { width: 100%; }
  .inner { padding: 28px 20px; }
}
</style>
