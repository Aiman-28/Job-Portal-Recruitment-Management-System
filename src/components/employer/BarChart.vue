<script setup>
import { computed, ref } from 'vue'

/** Single-series column chart: one hue, one axis, a tooltip per column and a table view. */
const props = defineProps({
  data: { type: Array, required: true }, // [{ key, label, count }]
  unit: { type: String, default: 'applications' },
})
const max = computed(() => Math.max(1, ...props.data.map((d) => d.count)))
const hover = ref(null)
const table = ref(false)
const every = computed(() => Math.max(1, Math.ceil(props.data.length / 8)))
</script>

<template>
  <div>
    <div class="head-row">
      <p class="small muted" aria-live="polite">{{ hover ? `${hover.label}: ${hover.count} ${unit}` : `Peak: ${Math.max(0, ...data.map((d) => d.count))}` }}</p>
      <button type="button" class="btn btn-ghost btn-sm" @click="table = !table">{{ table ? 'Show chart' : 'Show table' }}</button>
    </div>
    <div v-if="!table" class="scroll">
      <div class="plot" :style="{ minWidth: `${data.length * 10}px` }">
        <div v-for="(d, n) in data" :key="d.key" class="slot" tabindex="0" :aria-label="`${d.label}: ${d.count} ${unit}`" :title="`${d.label}: ${d.count} ${unit}`" @mouseenter="hover = d" @mouseleave="hover = null" @focus="hover = d" @blur="hover = null">
          <div class="area"><span v-if="d.count" class="bar" :style="{ height: `${(d.count / max) * 100}%` }" /></div>
          <span class="tick">{{ n % every === 0 ? d.label : '' }}</span>
        </div>
      </div>
    </div>
    <div v-else class="table-wrap short">
      <table class="table">
        <thead><tr><th>Period</th><th>Count</th></tr></thead>
        <tbody><tr v-for="d in data" :key="d.key"><td>{{ d.label }}</td><td>{{ d.count }}</td></tr></tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.head-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
.scroll { overflow-x: auto; }
.plot { display: flex; gap: 2px; align-items: stretch; }
.slot { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; }
.area { width: 100%; height: 160px; display: flex; align-items: flex-end; justify-content: center; border-bottom: 1px solid var(--border-strong); }
.bar { width: 100%; max-width: 24px; background: var(--primary); border-radius: 4px 4px 0 0; min-height: 3px; }
.slot:hover .area, .slot:focus-visible .area { background: var(--primary-50); }
.tick { height: 20px; font-size: .68rem; color: var(--text-3); white-space: nowrap; width: 0; display: flex; justify-content: center; margin-top: 4px; }
.slot:first-child .tick { justify-content: flex-start; align-self: flex-start; }
.short { max-height: 220px; overflow: auto; }
</style>
