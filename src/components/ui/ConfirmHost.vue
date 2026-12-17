<script setup>
import { computed } from 'vue'
import AppModal from './AppModal.vue'
import AppButton from './AppButton.vue'
import FormField from './FormField.vue'
import { confirmState, settleConfirm } from '@/composables/useConfirm'

const open = computed({ get: () => confirmState.open, set: (v) => { if (!v) settleConfirm(false) } })
const blocked = computed(() => !!confirmState.input?.required && !confirmState.value.trim())
</script>

<template>
  <AppModal v-model:open="open" :title="confirmState.title" size="sm">
    <p class="muted">{{ confirmState.message }}</p>
    <FormField
      v-if="confirmState.input" v-model="confirmState.value" class="mt-3" type="textarea" :rows="3"
      :label="confirmState.input.label" :placeholder="confirmState.input.placeholder" :required="confirmState.input.required"
    />
    <template #footer>
      <AppButton variant="secondary" @click="settleConfirm(false)">{{ confirmState.cancelText }}</AppButton>
      <AppButton :variant="confirmState.tone === 'danger' ? 'danger' : 'primary'" :disabled="blocked" @click="settleConfirm(true)">{{ confirmState.confirmText }}</AppButton>
    </template>
  </AppModal>
</template>
