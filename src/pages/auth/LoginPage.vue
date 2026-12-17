<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import CardField from '@/components/auth/CardField.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useForm } from '@/composables/useForm'
import { usePostAuth } from '@/composables/usePostAuth'
import { useAuthStore } from '@/stores/auth'
import { useIntendedStore } from '@/stores/intended'

const route = useRoute()
const auth = useAuthStore()
const intended = useIntendedStore()
const { resume } = usePostAuth()
const { fields, errors, generalError, submitting, submit, clearError } = useForm({ email: String(route.query.email || ''), password: '', is_remember: false })

onMounted(() => intended.reload())
const intentText = computed(() => {
  const i = intended.intent
  if (!i?.action) return ''
  const what = i.jobTitle ? `“${i.jobTitle}”` : 'this job'
  return i.action === 'apply' ? `Sign in to apply for ${what}.` : i.action === 'save' ? `Sign in to save ${what} — we'll save it for you right after.` : ''
})

const keepRedirect = computed(() => (route.query.redirect ? { redirect: route.query.redirect } : {}))
const chooserLink = computed(() => ({ name: 'register', query: keepRedirect.value }))
// Sign up on the same side; with no side picked yet, show the chooser.
const registerLink = computed(() => {
  const redirect = String(route.query.redirect || '')
  const role = route.query.role || (redirect ? (redirect.startsWith('/employer') ? 'employer' : 'candidate') : '')
  return { name: 'register', query: { ...keepRedirect.value, ...(role ? { role } : {}) } }
})

function validate(f) {
  const e = {}
  if (!f.email.trim()) e.email = 'Email is required.'
  else if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address.'
  if (!f.password) e.password = 'Password is required.'
  return e
}

async function onSubmit() {
  const user = await submit((f) => auth.login({ email: f.email.trim(), password: f.password, is_remember: f.is_remember }), {
    validate, toastErrors: false,
  })
  if (user) await resume(route.query.redirect)
}
const DEMO = [
  { label: 'Candidate', email: 'ali@kaamyab.pk' },
  { label: 'Employer', email: 'hr@techverse.pk' },
  { label: 'Admin', email: 'admin@kaamyab.pk' },
]
function useDemo(email) { fields.email = email; fields.password = 'Password1'; clearError('email'); clearError('password') }
</script>

<template>
  <div>
    <p class="af-brand"><i aria-hidden="true" />Kaamyab</p>
    <h1 class="af-title">Welcome back! Sign in to continue.</h1>

    <div v-if="route.query.registered" class="alert alert-success mt-4"><AppIcon name="check-circle" /><span>Account created! Sign in<template v-if="route.query.email"> with <strong>{{ route.query.email }}</strong></template> to open your dashboard.</span></div>
    <div v-if="intentText" class="alert alert-info mt-4"><AppIcon name="info" />{{ intentText }}</div>
    <div v-if="generalError" class="alert alert-danger mt-4" role="alert"><AppIcon name="alert-circle" />{{ generalError }}</div>

    <form novalidate @submit.prevent="onSubmit">
      <div class="af-card">
        <CardField v-model="fields.email" label="Email" type="email" autocomplete="email" placeholder="Enter your email" :error="errors.email" @input-change="clearError('email')" />
        <CardField v-model="fields.password" label="Password" type="password" autocomplete="current-password" placeholder="Enter your password" :error="errors.password" @input-change="clearError('password')" />
      </div>
      <div class="row-between mt-3">
        <label class="checkbox"><input v-model="fields.is_remember" type="checkbox" name="is_remember" />Remember me</label>
        <RouterLink :to="{ name: 'forgot-password' }" class="small strong">Forgot password?</RouterLink>
      </div>
      <p v-if="errors.is_remember" class="field-error mt-1">{{ errors.is_remember }}</p>

      <p class="af-line">New to Kaamyab?<RouterLink :to="registerLink">Sign up</RouterLink></p>
      <div class="af-actions">
        <button type="submit" class="af-submit" :disabled="submitting">{{ submitting ? 'Signing in…' : 'Sign in' }}</button>
        <RouterLink :to="chooserLink" class="af-skip">I don’t want to sign in</RouterLink>
      </div>
    </form>

    <!-- Demo mode (no backend): one click fills a demo account -->
    <div class="demo">
      <p class="xs strong">Demo accounts <span class="muted">· password Password1</span></p>
      <div class="demo-row">
        <button v-for="d in DEMO" :key="d.email" type="button" class="demo-btn" @click="useDemo(d.email)">{{ d.label }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.demo { margin-top: 28px; padding: 12px 14px; border: 1px dashed var(--border-strong); border-radius: 10px; background: var(--surface-2); }
.demo-row { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
.demo-btn { border: 1px solid var(--border); background: var(--surface); color: var(--primary); font-weight: 600; font-size: .82rem; padding: 6px 12px; border-radius: 99px; cursor: pointer; }
.demo-btn:hover { border-color: var(--primary); background: var(--primary-50); }
</style>
