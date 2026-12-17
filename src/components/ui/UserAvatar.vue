<script setup>
import { computed, ref, watch } from 'vue'
import { initials } from '@/utils/format'
const props = defineProps({ user: { type: Object, default: null }, size: { type: String, default: 'md' } })
const src = computed(() => props.user?.avatar_url || props.user?.avatar || null)
const broken = ref(false)
// A new photo gets a fresh chance to load (otherwise one failure would hide every later upload).
watch(src, () => { broken.value = false })
</script>

<template>
  <span class="avatar" :class="size !== 'md' && size">
    <img v-if="src && !broken" :key="src" :src="src" :alt="user?.name" @error="broken = true" />
    <template v-else>{{ initials(user?.name) }}</template>
  </span>
</template>
