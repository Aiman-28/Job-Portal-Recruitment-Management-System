<script setup>
import { ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { validateFile } from '@/utils/files'
import { formatBytes } from '@/utils/format'

/**
 * Drag-and-drop file picker with instant client-side type/size checks.
 * Emits `select(file)` only for files that pass the rules.
 */
const props = defineProps({
  rules: { type: Object, required: true }, // { maxBytes, types, ext }
  label: { type: String, default: 'File' },
  accept: String,
  disabled: Boolean,
  uploading: Boolean,
  progress: { type: Number, default: 0 },
  error: { type: String, default: '' }, // backend error
})
const emit = defineEmits(['select'])
const input = ref(null)
const dragging = ref(false)
const localError = ref('')

function handle(file) {
  localError.value = validateFile(file, props.rules, props.label) || ''
  if (!localError.value) emit('select', file)
  if (input.value) input.value.value = ''
}
function onDrop(e) {
  dragging.value = false
  if (props.disabled || props.uploading) return
  const f = e.dataTransfer?.files?.[0]
  if (f) handle(f)
}
</script>

<template>
  <div>
    <div
      class="drop" :class="{ dragging, disabled: disabled || uploading, invalid: localError || error }"
      role="button" tabindex="0" :aria-disabled="disabled || uploading"
      @click="!disabled && !uploading && input.click()"
      @keydown.enter.prevent="!disabled && !uploading && input.click()"
      @dragover.prevent="dragging = true" @dragleave.prevent="dragging = false" @drop.prevent="onDrop"
    >
      <input ref="input" type="file" class="sr-only" :accept="accept" :disabled="disabled || uploading" @change="handle($event.target.files[0])" />
      <div class="ic"><span v-if="uploading" class="spinner" /><AppIcon v-else name="upload" :size="22" /></div>
      <p class="strong">{{ uploading ? `Uploading… ${progress}%` : `Click to upload or drag & drop` }}</p>
      <p class="subtle">{{ rules.ext.map((e) => e.toUpperCase()).join(', ') }} · up to {{ formatBytes(rules.maxBytes) }}</p>
      <div v-if="uploading" class="bar"><span :style="{ width: `${progress}%` }" /></div>
    </div>
    <p v-if="localError || error" class="field-error mt-2" role="alert"><AppIcon name="alert-circle" :size="14" />{{ localError || error }}</p>
  </div>
</template>

<style scoped>
.drop { border: 2px dashed var(--border-strong); border-radius: var(--radius); padding: 26px 16px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; transition: border-color .15s, background .15s; background: var(--surface); }
.drop:hover, .drop.dragging { border-color: var(--primary); background: var(--primary-50); }
.drop.disabled { cursor: progress; opacity: .8; }
.drop.invalid { border-color: var(--danger); }
.ic { width: 46px; height: 46px; border-radius: 12px; background: var(--primary-50); color: var(--primary); display: grid; place-items: center; margin-bottom: 6px; }
.bar { width: 70%; height: 6px; border-radius: 9px; background: var(--surface-2); overflow: hidden; margin-top: 8px; }
.bar span { display: block; height: 100%; background: var(--primary); transition: width .2s; }
</style>
