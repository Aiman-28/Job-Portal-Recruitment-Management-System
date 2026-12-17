<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CardField from '@/components/auth/CardField.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useForm } from '@/composables/useForm'
import { useAuthStore } from '@/stores/auth'
import { useIntendedStore } from '@/stores/intended'
import { config } from '@/utils/config'

/**
 * Sign-up form for /register?role=candidate|employer (the side picture lives in AuthLayout).
 * POST api/v1/auth/register sends { role, name, email, password, password_confirmation }.
 * The user is NOT signed in afterwards: sign up -> sign in -> dashboard.
 * Admin sign-up is only offered when VITE_ALLOW_ADMIN_SIGNUP=true (development).
 */
const route = useRoute()
const auth = useAuthStore()
const intended = useIntendedStore()
const done = ref(null)

const readRole = () => (route.query.role === 'employer' ? 'employer' : route.query.role === 'admin' && config.allowAdminSignup ? 'admin' : 'candidate')
const role = ref(readRole())
// No ?role= means the form is leaving the screen: keep what it was showing.
watch(() => route.query.role, (q) => { if (q) role.value = readRole() })
const SUBTITLES = {
  employer: 'Employer account — post jobs and manage applicants.',
  candidate: 'Job seeker account — save jobs, apply and track progress.',
  admin: 'Admin account — development sign-up only.',
}

const { fields, errors, generalError, submitting, submit, clearError, setErrors } = useForm({
  name: '', email: '', company: '', password: '', password_confirmation: '', terms: false,
})
// A different side starts with a clean slate of errors.
watch(role, () => { setErrors({}); generalError.value = '' })

const strength = computed(() => {
  const p = fields.password
  let s = 0
  if (p.length >= 8) s++
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++
  if (/\d/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return { score: p.length >= 8 ? s : 0, label: ['Too short', 'Weak', 'Fair', 'Good', 'Strong'][p.length >= 8 ? s : 0] }
})

function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Name is required.'
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address.'
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters.'
  if (f.password !== f.password_confirmation) e.password_confirmation = 'Passwords do not match.'
  if (!f.terms) e.terms = 'Please accept the terms to continue.'
  return e
}

async function onSubmit() {
  const result = await submit(
    (f) => auth.register({ role: role.value, name: f.name.trim(), email: f.email.trim(), password: f.password, password_confirmation: f.password_confirmation }),
    { validate, toastErrors: false },
  )
  if (!result) return
  // The company name is not part of the register API; keep it to prefill the company profile later.
  if (role.value === 'employer' && fields.company.trim()) {
    try { localStorage.setItem('hirely.pendingCompanyName', fields.company.trim()) } catch { /* ignore */ }
  }
  done.value = result
}
const keepRedirect = computed(() => (route.query.redirect ? { redirect: route.query.redirect } : {}))
const sideRole = computed(() => (role.value === 'candidate' ? 'candidate' : 'employer'))
const signInLink = computed(() => ({ name: 'login', query: { ...keepRedirect.value, role: sideRole.value } }))
const chooserLink = computed(() => ({ name: 'register', query: keepRedirect.value }))
const loginLink = computed(() => ({ name: 'login', query: { ...keepRedirect.value, role: sideRole.value, registered: '1', email: done.value?.email } }))
</script>

<template>
  <div>
    <p class="af-brand"><i aria-hidden="true" />Kaamyab</p>

    <template v-if="done">
      <h1 class="af-title">Account created</h1>
      <p class="mt-3 muted">Your {{ role }} account for <strong>{{ done.email }}</strong> is ready. Sign in to open your dashboard.</p>
      <div class="af-actions"><RouterLink :to="loginLink" class="af-submit go">Go to sign in</RouterLink></div>
    </template>

    <template v-else>
      <h1 class="af-title">Welcome here! Let me help you sign up.</h1>
      <p class="af-sub">{{ SUBTITLES[role] }}</p>

      <div v-if="intended.intent?.action && role === 'candidate'" class="alert alert-info mt-3"><AppIcon name="info" />After signing in you'll return to “{{ intended.intent.jobTitle || 'the job' }}”.</div>
      <div v-if="generalError" class="alert alert-danger mt-3" role="alert"><AppIcon name="alert-circle" />{{ generalError }}</div>

      <form novalidate @submit.prevent="onSubmit">
        <div class="af-card">
          <CardField v-model="fields.name" label="Full name" autocomplete="name" placeholder="Enter your full name" :error="errors.name" @input-change="clearError('name')" />
          <CardField v-model="fields.email" :label="role === 'employer' ? 'Work email' : 'Email'" type="email" autocomplete="email" :placeholder="role === 'employer' ? 'Enter your work email' : 'Enter your email'" :error="errors.email" @input-change="clearError('email')" />
          <CardField v-if="role === 'employer'" v-model="fields.company" label="Company name (optional)" autocomplete="organization" />
          <CardField v-model="fields.password" label="Password" type="password" autocomplete="new-password" placeholder="Create a password (min 8 characters)" :error="errors.password" @input-change="clearError('password')" />
          <CardField v-model="fields.password_confirmation" label="Confirm password" type="password" autocomplete="new-password" :error="errors.password_confirmation" @input-change="clearError('password_confirmation')" />
        </div>
        <div v-if="fields.password" class="meter mt-2"><span v-for="i in 4" :key="i" :class="{ on: i <= strength.score, [`s${strength.score}`]: true }" /><em class="xs muted">{{ strength.label }}</em></div>

        <label class="checkbox terms mt-3"><input v-model="fields.terms" type="checkbox" @change="clearError('terms')" />I agree to the Terms of Service and Privacy Policy</label>
        <p v-if="errors.terms" class="field-error mt-1">{{ errors.terms }}</p>

        <p class="af-line">Already have an account?<RouterLink :to="signInLink">Sign in</RouterLink></p>
        <div class="af-actions">
          <button type="submit" class="af-submit" :disabled="submitting">{{ submitting ? 'Creating…' : 'Sign up' }}</button>
          <RouterLink :to="chooserLink" class="af-skip">I don’t want to sign up</RouterLink>
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped>
.terms { align-items: flex-start; }
.terms input { margin-top: 2px; flex: none; }
.go { display: inline-grid; place-items: center; text-decoration: none !important; }
.go:hover { color: #fff; }
.meter { display: flex; gap: 4px; align-items: center; }
.meter span { flex: 1; height: 4px; border-radius: 4px; background: var(--border); transition: background .3s; }
.meter span.on.s1 { background: var(--danger); } .meter span.on.s2 { background: #d48a0c; } .meter span.on.s3, .meter span.on.s4 { background: var(--success); }
.meter em { font-style: normal; min-width: 76px; text-align: right; }
</style>
