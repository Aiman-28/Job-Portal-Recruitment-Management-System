<script setup>
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  variant: { type: String, default: 'primary' }, // primary | secondary | ghost | danger | danger-soft | success | soft
  size: { type: String, default: 'md' }, // sm | md | lg
  type: { type: String, default: 'button' },
  to: { type: [String, Object], default: null },
  href: { type: String, default: null },
  loading: Boolean,
  disabled: Boolean,
  block: Boolean,
  icon: { type: String, default: null },
  iconRight: { type: String, default: null },
  iconOnly: Boolean,
})

const classes = computed(() => [
  'btn',
  `btn-${props.variant}`,
  props.size !== 'md' && `btn-${props.size}`,
  props.block && 'btn-block',
  props.iconOnly && 'btn-icon',
])
const iconSize = computed(() => (props.size === 'sm' ? 15 : 17))
</script>

<template>
  <RouterLink v-if="to && !disabled" :to="to" :class="classes"><AppIcon v-if="icon" :name="icon" :size="iconSize" /><slot /><AppIcon v-if="iconRight" :name="iconRight" :size="iconSize" /></RouterLink>
  <a v-else-if="href" :href="href" :class="classes" target="_blank" rel="noopener noreferrer"><AppIcon v-if="icon" :name="icon" :size="iconSize" /><slot /></a>
  <button v-else :type="type" :class="classes" :disabled="disabled || loading" :aria-busy="loading || undefined">
    <span v-if="loading" class="spinner" />
    <AppIcon v-else-if="icon" :name="icon" :size="iconSize" />
    <slot />
    <AppIcon v-if="iconRight && !loading" :name="iconRight" :size="iconSize" />
  </button>
</template>
