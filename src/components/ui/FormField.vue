<script setup>
import { computed, ref, useId, watch } from 'vue'
import AppIcon from './AppIcon.vue'

/**
 * Text input / textarea / select with label, hint and a backend error beside it.
 * Usage: <FormField v-model="form.title" label="Title" :error="errors.title" />
 */
const model = defineModel({ type: [String, Number, null], default: '' })
const props = defineProps({
  label: String,
  type: { type: String, default: 'text' }, // any input type | textarea | select
  error: { type: String, default: '' },
  hint: String,
  placeholder: String,
  required: Boolean,
  disabled: Boolean,
  options: { type: Array, default: () => [] }, // [{ value, label }] for select
  emptyOption: { type: String, default: null },
  icon: String,
  rows: { type: Number, default: 5 },
  autocomplete: String,
  min: [String, Number],
  max: [String, Number],
  step: [String, Number],
  maxlength: [String, Number],
  inputClass: String,
})
const emit = defineEmits(['input-change'])
const id = useId()
const reveal = ref(false)
const inputType = computed(() => (props.type === 'password' && reveal.value ? 'text' : props.type))
const shaking = ref(false)
// Shake the field briefly whenever a new error appears.
watch(() => props.error, (v, old) => { if (v && v !== old) { shaking.value = false; requestAnimationFrame(() => { shaking.value = true }); setTimeout(() => { shaking.value = false }, 500) } })
const describedBy = computed(() => [props.error && `${id}-err`, props.hint && `${id}-hint`].filter(Boolean).join(' ') || undefined)
function onInput() { emit('input-change') }
</script>

<template>
  <div class="field" :class="{ 'has-error': error, shake: shaking }">
    <label v-if="label" :for="id" class="field-label">{{ label }}<span v-if="required" class="req">*</span></label>

    <textarea
      v-if="type === 'textarea'"
      :id="id" v-model="model" class="textarea" :class="inputClass" :rows="rows" :placeholder="placeholder"
      :disabled="disabled" :required="required" :maxlength="maxlength" :aria-invalid="!!error" :aria-describedby="describedBy"
      @input="onInput"
    />

    <select
      v-else-if="type === 'select'"
      :id="id" v-model="model" class="select" :class="inputClass" :disabled="disabled" :required="required"
      :aria-invalid="!!error" :aria-describedby="describedBy" @change="onInput"
    >
      <option v-if="emptyOption !== null" value="">{{ emptyOption }}</option>
      <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
    </select>

    <div v-else class="ff-wrap" :class="{ 'input-group': icon, 'has-toggle': type === 'password' }">
      <AppIcon v-if="icon" :name="icon" :size="17" />
      <input
        :id="id" v-model="model" class="input" :class="inputClass" :type="inputType" :placeholder="placeholder" :disabled="disabled"
        :required="required" :autocomplete="autocomplete" :min="min" :max="max" :step="step" :maxlength="maxlength"
        :aria-invalid="!!error" :aria-describedby="describedBy" @input="onInput"
      />
      <button v-if="type === 'password'" type="button" class="eye" :aria-label="reveal ? 'Hide password' : 'Show password'" :title="reveal ? 'Hide password' : 'Show password'" @click="reveal = !reveal">
        <AppIcon :name="reveal ? 'eye-off' : 'eye'" :size="17" />
      </button>
    </div>

    <p v-if="error" :id="`${id}-err`" class="field-error" role="alert"><AppIcon name="alert-circle" :size="14" />{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-hint`" class="field-hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.ff-wrap { position: relative; display: flex; align-items: center; }
.has-toggle .input { padding-right: 42px; }
.eye { position: absolute; right: 6px; width: 32px; height: 32px; border: 0; border-radius: 8px; background: none; color: var(--text-3); cursor: pointer; display: grid; place-items: center; transition: color .2s, background .2s, transform .2s; }
.eye:hover { color: var(--primary); background: var(--primary-50); transform: scale(1.06); }
</style>
