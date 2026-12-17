<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FormField from '@/components/ui/FormField.vue'
import { useForm } from '@/composables/useForm'
import { authService } from '@/services/authService'
import { useToastStore } from '@/stores/toast'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
// Email link: {FRONTEND_URL}/reset-password/{token}?email=...  ->  POST api/v1/forgetpassword/{token}
const token = computed(() => route.params.token || route.query.token || '')
const { fields, errors, generalError, submitting, submit } = useForm({
  email: String(route.query.email || ''), password: '', password_confirmation: '',
})

function validate(f) {
  const e = {}
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address.'
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters.'
  if (f.password !== f.password_confirmation) e.password_confirmation = 'Passwords do not match.'
  return e
}
async function onSubmit() {
  const ok = await submit((f) => authService.resetPassword(token.value, f), { validate, toastErrors: false })
  if (ok) {
    toast.success('Your password has been reset. You can sign in now.', 'Password updated')
    router.replace({ name: 'login' })
  }
}
</script>

<template>
  <div>
    <h1>Set a new password</h1>
    <p class="muted mt-1">Choose a strong password you haven't used before.</p>
    <div v-if="!token" class="alert alert-danger mt-4">
      <AppIcon name="alert-circle" /><div>This reset link is missing its token. <RouterLink :to="{ name: 'forgot-password' }">Request a new link</RouterLink>.</div>
    </div>
    <template v-else>
      <div v-if="generalError || errors.token" class="alert alert-danger mt-4">
        <AppIcon name="alert-circle" /><div>{{ errors.token || generalError }} <RouterLink :to="{ name: 'forgot-password' }">Request a new link</RouterLink>.</div>
      </div>
      <form class="stack mt-4" novalidate @submit.prevent="onSubmit">
        <FormField v-model="fields.email" label="Email" type="email" autocomplete="email" :error="errors.email" required />
        <FormField v-model="fields.password" label="New password" type="password" autocomplete="new-password" :error="errors.password" required hint="At least 8 characters." />
        <FormField v-model="fields.password_confirmation" label="Confirm new password" type="password" autocomplete="new-password" :error="errors.password_confirmation" required />
        <AppButton type="submit" size="lg" block :loading="submitting">Reset password</AppButton>
      </form>
    </template>
  </div>
</template>
