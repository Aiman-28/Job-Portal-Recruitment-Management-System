<script setup>
import { ref } from 'vue'
import AppIcon from './AppIcon.vue'

const model = defineModel({ type: Array, default: () => [] })
defineProps({ label: String, placeholder: { type: String, default: 'Type and press Enter' }, error: String, max: { type: Number, default: 30 } })
const draft = ref('')

function add() {
  const parts = draft.value.split(',').map((s) => s.trim()).filter(Boolean)
  const next = [...model.value]
  for (const p of parts) if (!next.some((t) => t.toLowerCase() === p.toLowerCase())) next.push(p.slice(0, 50))
  model.value = next
  draft.value = ''
}
function remove(i) { model.value = model.value.filter((_, idx) => idx !== i) }
function onKey(e) {
  if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
  else if (e.key === 'Backspace' && !draft.value && model.value.length) remove(model.value.length - 1)
}
</script>

<template>
  <div class="field" :class="{ 'has-error': error }">
    <label v-if="label" class="field-label">{{ label }}</label>
    <div class="tags input">
      <span v-for="(t, i) in model" :key="t" class="chip">{{ t }}<button type="button" :aria-label="`Remove ${t}`" @click="remove(i)"><AppIcon name="x" :size="12" /></button></span>
      <input v-if="model.length < max" v-model="draft" :placeholder="model.length ? '' : placeholder" @keydown="onKey" @blur="add" />
    </div>
    <p v-if="error" class="field-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.tags { display: flex; flex-wrap: wrap; gap: 6px; height: auto; min-height: 42px; padding: 6px 8px; align-items: center; }
.tags input { border: 0; outline: none; flex: 1; min-width: 140px; height: 28px; background: transparent; }
.chip { background: var(--primary-50); color: var(--primary); border-color: var(--primary-100); }
.chip button { border: 0; background: none; color: inherit; cursor: pointer; display: grid; place-items: center; padding: 0; }
</style>
