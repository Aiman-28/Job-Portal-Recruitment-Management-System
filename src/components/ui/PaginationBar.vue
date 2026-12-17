<script setup>
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  meta: { type: Object, required: true }, // { current_page, last_page, total, per_page }
  disabled: Boolean,
})
const emit = defineEmits(['change'])

const pages = computed(() => {
  const cur = props.meta.current_page
  const last = props.meta.last_page
  const out = []
  const push = (p) => out.push(p)
  const win = 1
  for (let p = 1; p <= last; p++) {
    if (p === 1 || p === last || (p >= cur - win && p <= cur + win)) push(p)
    else if (out[out.length - 1] !== '…') push('…')
  }
  return out
})
const from = computed(() => props.meta.from ?? (props.meta.current_page - 1) * props.meta.per_page + 1)
const to = computed(() => props.meta.to ?? Math.min(props.meta.current_page * props.meta.per_page, props.meta.total))
function go(p) { if (!props.disabled && p !== props.meta.current_page && p >= 1 && p <= props.meta.last_page) emit('change', p) }
</script>

<template>
  <nav v-if="meta.last_page > 1 || meta.total > 0" class="pager" aria-label="Pagination">
    <span class="subtle">Showing {{ from }}–{{ to }} of {{ meta.total }}</span>
    <div v-if="meta.last_page > 1" class="row" style="--gap: 4px">
      <button class="pg" :disabled="disabled || meta.current_page <= 1" aria-label="Previous page" @click="go(meta.current_page - 1)"><AppIcon name="chevron-left" :size="16" /></button>
      <template v-for="(p, i) in pages" :key="i">
        <span v-if="p === '…'" class="dots">…</span>
        <button v-else class="pg" :class="{ active: p === meta.current_page }" :aria-current="p === meta.current_page ? 'page' : undefined" :disabled="disabled" @click="go(p)">{{ p }}</button>
      </template>
      <button class="pg" :disabled="disabled || meta.current_page >= meta.last_page" aria-label="Next page" @click="go(meta.current_page + 1)"><AppIcon name="chevron-right" :size="16" /></button>
    </div>
  </nav>
</template>

<style scoped>
.pager { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding-top: 8px; }
.pg { min-width: 36px; height: 36px; padding: 0 8px; border-radius: 9px; border: 1px solid var(--border); background: var(--surface); cursor: pointer; font-weight: 600; font-size: .85rem; display: grid; place-items: center; color: var(--text-2); }
.pg:hover:not(:disabled) { border-color: var(--border-strong); color: var(--text); }
.pg.active { background: var(--primary); border-color: var(--primary); color: #fff; }
.pg:disabled { opacity: .45; cursor: not-allowed; }
.dots { padding: 0 4px; color: var(--text-3); }
</style>
