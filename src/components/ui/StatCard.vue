<script setup>
import { onMounted, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
const props = defineProps({
  label: String,
  value: { type: [Number, String], default: 0 },
  icon: { type: String, default: 'activity' },
  tone: { type: String, default: 'violet' },
  hint: String,
  to: { type: [String, Object], default: null },
})

/* Count up from 0 to the value for numbers; strings are shown as-is. */
const shown = ref(typeof props.value === 'number' ? 0 : props.value)
function animate(to) {
  if (typeof to !== 'number' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.value = to; return }
  const from = typeof shown.value === 'number' ? shown.value : 0
  const start = performance.now()
  const step = (t) => {
    const k = Math.min(1, (t - start) / 700)
    shown.value = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
onMounted(() => animate(props.value))
watch(() => props.value, animate)
</script>

<template>
  <component :is="to ? 'RouterLink' : 'div'" :to="to" class="card card-body stat" :class="{ hoverable: to }">
    <div class="head">
      <span class="label subtle strong" :title="label">{{ label }}</span>
      <span class="ic" :class="`tone-${tone}`"><AppIcon :name="icon" :size="18" /></span>
    </div>
    <div class="val">{{ shown ?? 0 }}</div>
    <p v-if="hint" class="xs muted">{{ hint }}</p>
  </component>
</template>

<style scoped>
.stat { display: flex; flex-direction: column; gap: 10px; color: inherit; text-decoration: none !important; }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; min-height: 40px; }
.label { min-width: 0; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; padding-top: 2px; }
.val { margin-top: auto; font-family: var(--font-display); font-weight: 800; font-size: 1.85rem; line-height: 1.1; }
.stat { position: relative; overflow: hidden; }
.stat::before { content: ''; position: absolute; right: -30px; top: -30px; width: 110px; height: 110px; border-radius: 50%; background: radial-gradient(circle, rgba(99, 102, 241, .08), transparent 70%); transition: transform .5s var(--ease-out); }
.stat:hover::before { transform: scale(1.6); }
.stat:hover .ic { transform: rotate(-8deg) scale(1.1); }
.ic { flex: none; position: relative; z-index: 1; transition: transform .35s var(--ease-spring); width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; }
</style>
