<script setup>
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FormField from '@/components/ui/FormField.vue'
import { useForm } from '@/composables/useForm'
import { authService } from '@/services/authService'

const sent = ref(false)
const mockLink = ref('') // mock mode: no email is sent, so the reset link is shown here
const { fields, errors, generalError, submitting, submit } = useForm({ email: '' })

async function onSubmit() {
  const ok = await submit((f) => authService.forgotPassword(f.email.trim()), {
    validate: (f) => (/^\S+@\S+\.\S+$/.test(f.email) ? {} : { email: 'Enter a valid email address.' }),
    toastErrors: false,
  })
  if (ok) { sent.value = true; mockLink.value = ok?.data?.reset_url || '' }
}
</script>

<template>
  <div>
    <RouterLink :to="{ name: 'login' }" class="small muted row" style="--gap: 6px"><AppIcon name="arrow-left" :size="15" />Back to sign in</RouterLink>
    <h1 class="mt-3">Forgot your password?</h1>
    <p class="muted mt-1">Enter your email and we'll send you a link to reset it.</p>

    <div v-if="sent" class="alert alert-success mt-4">
      <AppIcon name="mail" />
      <div>If an account exists for <strong>{{ fields.email }}</strong>, a reset link is on its way. Check your inbox and spam folder.</div>
    </div>
    <div v-if="sent && mockLink" class="alert alert-info mt-3">
      <AppIcon name="info" />
      <div><strong>Demo mode:</strong> no email is sent. <RouterLink :to="mockLink" class="strong">Open the reset link</RouterLink> to choose a new password.</div>
    </div>
    <template v-else>
      <div v-if="generalError" class="alert alert-danger mt-4"><AppIcon name="alert-circle" />{{ generalError }}</div>
      <form class="stack mt-4" novalidate @submit.prevent="onSubmit">
        <FormField v-model="fields.email" label="Email" type="email" icon="mail" autocomplete="email" :error="errors.email" required />
        <AppButton type="submit" size="lg" block :loading="submitting">Send reset link</AppButton>
      </form>
    </template>
    <AppButton v-if="sent" variant="secondary" block class="mt-3" @click="sent = false">Use a different email</AppButton>
  </div>
</template>
