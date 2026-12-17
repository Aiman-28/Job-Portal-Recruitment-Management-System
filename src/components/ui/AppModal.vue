<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({
  title: String,
  subtitle: String,
  size: { type: String, default: 'md' }, // sm | md | lg
  persistent: Boolean, // block closing (e.g. while submitting)
})
const emit = defineEmits(['close'])
const panel = ref(null)
let lastFocused = null

function close() {
  if (props.persistent) return
  open.value = false
  emit('close')
}
function onKey(e) {
  if (e.key === 'Escape') close()
  if (e.key === 'Tab' && panel.value) {
    const f = panel.value.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    const list = [...f].filter((el) => !el.disabled)
    if (!list.length) return
    const first = list[0]
    const last = list[list.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
}
watch(open, async (v) => {
  if (v) {
    lastFocused = document.activeElement
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    await nextTick()
    const target = panel.value?.querySelector('[autofocus], input, textarea, select, button.btn-primary') || panel.value
    target?.focus()
  } else {
    document.body.style.overflow = ''
    document.removeEventListener('keydown', onKey)
    lastFocused?.focus?.()
  }
}, { immediate: true })
onBeforeUnmount(() => { document.body.style.overflow = ''; document.removeEventListener('keydown', onKey) })
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="overlay" @mousedown.self="close">
        <div ref="panel" class="panel" :class="`size-${size}`" role="dialog" aria-modal="true" :aria-label="title" tabindex="-1">
          <header v-if="title" class="head">
            <div><h2>{{ title }}</h2><p v-if="subtitle" class="subtle mt-1">{{ subtitle }}</p></div>
            <button class="btn btn-ghost btn-icon btn-sm" aria-label="Close" :disabled="persistent" @click="close"><AppIcon name="x" /></button>
          </header>
          <div class="body"><slot /></div>
          <footer v-if="$slots.footer" class="foot"><slot name="footer" /></footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; background: rgba(15, 20, 38, .5); z-index: 100; display: grid; place-items: center; padding: 16px; backdrop-filter: blur(2px); }
.panel { animation: scaleIn .35s var(--ease-out) both; background: var(--surface); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); width: 100%; max-height: calc(100vh - 32px); display: flex; flex-direction: column; outline: none; }
.size-sm { max-width: 440px; } .size-md { max-width: 580px; } .size-lg { max-width: 820px; }
.head { display: flex; justify-content: space-between; gap: 12px; padding: 20px 22px 14px; align-items: flex-start; }
.head h2 { font-size: 1.15rem; }
.body { padding: 4px 22px 20px; overflow-y: auto; }
.foot { padding: 14px 22px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }
@media (max-width: 640px) { .overlay { place-items: end center; padding: 0; } .panel { border-radius: 18px 18px 0 0; max-height: 92vh; } }
</style>
