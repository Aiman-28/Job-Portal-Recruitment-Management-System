<script setup>
import { computed, ref } from 'vue'
import { initials } from '@/utils/format'
const props = defineProps({
  company: { type: Object, default: null },
  size: { type: String, default: 'md' }, // sm | md | lg
})
const broken = ref(false)
const src = computed(() => props.company?.logo_url || props.company?.logo || null)
const palette = ['#eff6ff:#2563eb', '#e3f6ec:#11764f', '#fff3d9:#92560a', '#e6efff:#1d4fb8', '#fde9ea:#b42a31', '#ddf6f3:#0d7068']
const colors = computed(() => {
  const name = props.company?.name || '?'
  const [bg, fg] = palette[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length].split(':')
  return { background: bg, color: fg }
})
</script>

<template>
  <div class="logo-box" :class="size !== 'md' && size" :style="!src || broken ? colors : null">
    <img v-if="src && !broken" :src="src" :alt="`${company?.name} logo`" loading="lazy" @error="broken = true" />
    <span v-else>{{ initials(company?.name) }}</span>
  </div>
</template>
