<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import FormField from '@/components/ui/FormField.vue'
import AvatarUploader from '@/components/ui/AvatarUploader.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useForm } from '@/composables/useForm'
import { useConfirm } from '@/composables/useConfirm'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { settingsService } from '@/services/settingsService'
import { titleCase } from '@/utils/format'

/**
 * Account settings for every role:
 *  avatar — GET/POST api/v1/users/avatar, DELETE api/v1/users/avatar/remove
 *  password — POST api/v1/change-password { old_password, new_password }
 */
const auth = useAuthStore()
const toast = useToastStore()
const confirm = useConfirm()
const avatarLoading = ref(true)
const removing = ref(false)

onMounted(async () => {
  avatarLoading.value = true
  await auth.loadAvatar()
  avatarLoading.value = false
})

async function removeAvatar() {
  const ok = await confirm({ title: 'Remove your photo?', message: 'Your initials will be shown instead.', confirmText: 'Remove photo', tone: 'danger' })
  if (!ok) return
  removing.value = true
  try {
    await settingsService.removeAvatar()
    auth.setAvatar(null)
    toast.success('Profile photo removed.')
  } catch (e) { toast.error(e.message, 'Could not remove photo') } finally { removing.value = false }
}

/* Password — confirm_password is checked here only and never sent. */
const pw = useForm({ old_password: '', new_password: '', confirm_password: '' })
const showPw = ref(false)
const strength = computed(() => {
  const p = pw.fields.new_password
  return [p.length >= 8, /[A-Z]/.test(p) && /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length * (p.length >= 8 ? 1 : 0)
})
function validatePw(f) {
  const e = {}
  if (!f.old_password) e.old_password = 'Enter your current password.'
  if (f.new_password.length < 8) e.new_password = 'New password must be at least 8 characters.'
  else if (f.new_password === f.old_password) e.new_password = 'New password must be different from the current one.'
  if (f.confirm_password !== f.new_password) e.confirm_password = 'Passwords do not match.'
  return e
}
async function changePassword() {
  const ok = await pw.submit((f) => settingsService.changePassword(f.old_password, f.new_password), {
    validate: validatePw, success: 'Your password has been changed.', toastErrors: false,
  })
  if (ok) pw.reset()
}
</script>

<template>
  <div>
    <PageHeader title="Settings" subtitle="Manage your photo and password." />
    <div class="cols">
      <section class="card form-card anim-up">
        <div class="card-header"><h3><span class="sec-ic"><AppIcon name="image" :size="16" /></span>Profile photo</h3></div>
        <div class="card-body stack">
          <div class="photo">
            <div v-if="avatarLoading && !auth.user?.avatar_url" class="skeleton" style="width: 104px; height: 104px; border-radius: 50%" />
            <AvatarUploader v-else />
            <div class="who">
              <p class="strong">{{ auth.user?.name }}</p>
              <p class="xs muted">{{ auth.user?.email }} · {{ titleCase(auth.role) }}</p>
              <AppButton v-if="auth.user?.avatar_url" class="mt-2" variant="danger-soft" size="sm" icon="trash" :loading="removing" @click="removeAvatar">Remove photo</AppButton>
            </div>
          </div>
          <div v-if="auth.avatarBlocked" class="alert alert-warning small">
            <AppIcon name="alert-triangle" />
            <span>Your photo is saved on the server, but the server refuses to show the image file (<code>403 Forbidden</code> on <code>/storage/avatars/…</code>), so your initials appear after a reload. This must be fixed on the backend — see the note for the backend team in the README.</span>
          </div>
        </div>
      </section>

      <section class="card form-card anim-up" style="animation-delay: .08s">
        <div class="card-header"><h3><span class="sec-ic"><AppIcon name="lock" :size="16" /></span>Change password</h3></div>
        <form class="card-body stack" novalidate @submit.prevent="changePassword">
          <div v-if="pw.generalError.value" class="alert alert-danger"><AppIcon name="alert-circle" />{{ pw.generalError.value }}</div>
          <FormField v-model="pw.fields.old_password" :type="showPw ? 'text' : 'password'" label="Current password" autocomplete="current-password" required :error="pw.errors.value.old_password" @input-change="pw.clearError('old_password')" />
          <FormField v-model="pw.fields.new_password" :type="showPw ? 'text' : 'password'" label="New password" autocomplete="new-password" required hint="At least 8 characters." :error="pw.errors.value.new_password" @input-change="pw.clearError('new_password')" />
          <div class="meter"><span v-for="i in 4" :key="i" :class="{ on: i <= strength }" /><em class="xs muted">{{ ["Too short", "Weak", "Fair", "Good", "Strong"][strength] }}</em></div>
          <FormField v-model="pw.fields.confirm_password" :type="showPw ? 'text' : 'password'" label="Confirm new password" autocomplete="new-password" required :error="pw.errors.value.confirm_password" @input-change="pw.clearError('confirm_password')" />
          <div class="row-between">
            <label class="checkbox"><input v-model="showPw" type="checkbox" />Show passwords</label>
            <AppButton type="submit" icon="lock" :loading="pw.submitting.value">Update password</AppButton>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<style scoped>
.photo { display: flex; gap: 24px; align-items: center; flex-wrap: wrap; justify-content: center; padding: 8px 0; }
.who { flex: 1; min-width: 180px; }
.meter { display: flex; gap: 4px; align-items: center; margin-top: -6px; }
.meter span { flex: 1; height: 4px; border-radius: 4px; background: var(--border); transition: background .3s; }
.meter span.on:nth-child(1) { background: var(--danger); } .meter span.on:nth-child(2) { background: #d48a0c; } .meter span.on:nth-child(3), .meter span.on:nth-child(4) { background: var(--success); }
.meter em { font-style: normal; min-width: 60px; text-align: right; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: start; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } }
</style>
