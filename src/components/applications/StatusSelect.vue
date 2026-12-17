<script setup>
import { APPLICATION_STATUSES } from '@/utils/constants'
defineProps({ modelValue: String, disabled: Boolean, size: { type: String, default: 'md' } })
defineEmits(['change'])
</script>

<template>
  <select
    class="select" :class="{ sm: size === 'sm' }" :value="modelValue" :disabled="disabled" aria-label="Application status"
    @change="$emit('change', $event.target.value); $event.target.value = modelValue"
  >
    <option v-for="s in APPLICATION_STATUSES" :key="s.value" :value="s.value">{{ s.label }}</option>
  </select>
</template>

<style scoped>
.select.sm { height: 32px; font-size: .82rem; border-radius: 8px; padding-left: 10px; }
</style>
