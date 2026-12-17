<script setup>
import { computed, ref, watch } from 'vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FormField from '@/components/ui/FormField.vue'
import { useForm } from '@/composables/useForm'
import { candidateService, cvDate, cvIsCurrent, cvName } from '@/services/candidateService'
import { formatBytes, formatDate } from '@/utils/format'

const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({ job: { type: Object, required: true } })
const emit = defineEmits(['applied'])

const cvs = ref([])
const loadingProfile = ref(false)
const profileError = ref(null)
const blockedReason = ref('') // duplicate / closed job message
const form = useForm({ cover_letter: '' })
// The active CV (POST api/v1/candidate/cv/current/{id}) is used for the application.
const cv = computed(() => cvs.value.find(cvIsCurrent) || null)

watch(open, async (v) => {
  if (!v) return
  blockedReason.value = ''
  form.reset()
  loadingProfile.value = true
  profileError.value = null
  try { cvs.value = await candidateService.listCvs() } catch (e) { profileError.value = e } finally { loadingProfile.value = false }
}, { immediate: true })

async function submit() {
  const result = await form.submit((f) => candidateService.apply(props.job.id, f), {
    toastErrors: false,
    validate: (f) => (f.cover_letter.length > 5000 ? { cover_letter: 'Cover letter may not exceed 5000 characters.' } : {}),
    onError: (e) => {
      // Duplicate application or job no longer open: explain instead of a generic error.
      const msg = `${e.message} ${Object.values(e.errors || {}).join(' ')}`
      if (e.status === 409 || /already applied/i.test(msg)) blockedReason.value = 'You have already applied for this job. You can follow its progress under My Applications.'
      else if (e.status === 404 || e.status === 410 || /closed|not available|deadline|expired/i.test(msg)) blockedReason.value = 'This job is no longer accepting applications.'
      else if (e.errors?.cv || /cv/i.test(e.errors?.candidate_cv_id || '')) blockedReason.value = 'Please upload a CV before applying.'
    },
  })
  if (result) {
    emit('applied', result)
    open.value = false
  }
}
</script>

<template>
  <AppModal v-model:open="open" :title="`Apply for ${job.title}`" :subtitle="job.company?.name" :persistent="form.submitting.value" size="md">
    <div v-if="loadingProfile" class="stack"><div class="skeleton" style="height: 64px" /><div class="skeleton" style="height: 120px" /></div>

    <div v-else-if="profileError" class="alert alert-danger"><AppIcon name="alert-circle" />{{ profileError.message }}</div>

    <div v-else-if="blockedReason" class="alert alert-warning">
      <AppIcon name="info" />
      <div class="stack" style="--gap: 8px">
        <span>{{ blockedReason }}</span>
        <RouterLink :to="{ name: 'candidate.applications' }" @click="open = false">Go to my applications →</RouterLink>
      </div>
    </div>

    <div v-else-if="!cv" class="stack">
      <div class="alert alert-warning"><AppIcon name="file" /><span>{{ cvs.length ? 'Choose which of your CVs to use: mark one as current, then come back to this job.' : 'You need a CV before you can apply. Upload a PDF (max 5 MB) and come back to this job.' }}</span></div>
      <AppButton :to="{ name: 'candidate.cv', query: { return: $route.fullPath } }" icon="upload" @click="open = false">{{ cvs.length ? 'Manage my CVs' : 'Upload my CV' }}</AppButton>
    </div>

    <form v-else id="apply-form" class="stack" @submit.prevent="submit">
      <div class="cv">
        <div class="ic"><AppIcon name="file-text" :size="20" /></div>
        <div class="grow">
          <p class="strong small truncate">{{ cvName(cv) }}</p>
          <p class="xs muted"><template v-if="cv.size">{{ formatBytes(cv.size) }} · </template>uploaded {{ formatDate(cvDate(cv)) }}</p>
        </div>
        <RouterLink :to="{ name: 'candidate.cv' }" class="small" @click="open = false">Change</RouterLink>
      </div>
      <p class="xs muted">This CV will be attached to your application. Replacing it later will not change what this employer receives.</p>
      <FormField
        v-model="form.fields.cover_letter" type="textarea" label="Cover letter (optional)" :rows="7" maxlength="5000"
        placeholder="Tell the employer why you're a great fit…" :error="form.errors.value.cover_letter"
        :hint="`${form.fields.cover_letter.length}/5000`"
      />
      <div v-if="form.generalError.value" class="alert alert-danger"><AppIcon name="alert-circle" />{{ form.generalError.value }}</div>
    </form>

    <template #footer>
      <AppButton variant="secondary" :disabled="form.submitting.value" @click="open = false">{{ cv && !blockedReason ? 'Cancel' : 'Close' }}</AppButton>
      <AppButton v-if="cv && !blockedReason && !loadingProfile" type="submit" form="apply-form" icon="send" :loading="form.submitting.value">Submit application</AppButton>
    </template>
  </AppModal>
</template>

<style scoped>
.cv { display: flex; gap: 12px; align-items: center; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface-2); }
.ic { width: 40px; height: 40px; border-radius: 10px; background: var(--danger-bg); color: var(--danger); display: grid; place-items: center; flex: none; }
</style>
