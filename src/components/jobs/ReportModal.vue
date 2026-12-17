<script setup>
import { watch } from 'vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FormField from '@/components/ui/FormField.vue'
import { useForm } from '@/composables/useForm'
import { candidateService } from '@/services/candidateService'

const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({ job: { type: Object, required: true } })
const form = useForm({ reason: '' })
watch(open, (v) => v && form.reset())

async function submit() {
  const ok = await form.submit((f) => candidateService.reportJob(props.job.id, f.reason.trim()), {
    success: 'Thanks — our moderators will review this job.',
    validate: (f) => {
      const r = f.reason.trim()
      if (r.length < 10) return { reason: 'Please describe the problem in at least 10 characters.' }
      if (r.length > 1000) return { reason: 'Please keep the reason under 1000 characters.' }
      return {}
    },
    onError: (e) => { if (e.status === 409) form.generalError.value = 'You have already reported this job.' },
    toastErrors: false,
  })
  if (ok) open.value = false
}
</script>

<template>
  <AppModal v-model:open="open" title="Report this job" subtitle="Tell us what's wrong. Reports are reviewed by administrators." size="sm" :persistent="form.submitting.value">
    <form id="report-form" class="stack" @submit.prevent="submit">
      <FormField
        v-model="form.fields.reason" type="textarea" label="Reason" required :rows="4" maxlength="1000"
        placeholder="e.g. Asks for payment, misleading salary, duplicate posting…" :error="form.errors.value.reason"
      />
      <div v-if="form.generalError.value" class="alert alert-danger"><AppIcon name="alert-circle" />{{ form.generalError.value }}</div>
    </form>
    <template #footer>
      <AppButton variant="secondary" :disabled="form.submitting.value" @click="open = false">Cancel</AppButton>
      <AppButton type="submit" form="report-form" variant="danger" icon="flag" :loading="form.submitting.value">Submit report</AppButton>
    </template>
  </AppModal>
</template>
