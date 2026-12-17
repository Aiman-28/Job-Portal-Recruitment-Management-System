<script setup>
import { useToastStore } from '@/stores/toast'
import AppIcon from './AppIcon.vue'
const toast = useToastStore()
const icons = { success: 'check-circle', error: 'alert-circle', warning: 'alert-triangle', info: 'info' }
</script>

<template>
  <div class="toasts" aria-live="polite" aria-atomic="false">
    <TransitionGroup name="toast">
      <div v-for="t in toast.items" :key="t.id" class="toast" :class="t.type" role="status">
        <AppIcon :name="icons[t.type]" :size="20" class="ti" />
        <div class="grow">
          <p v-if="t.title" class="strong">{{ t.title }}</p>
          <p class="small msg">{{ t.message }}</p>
        </div>
        <button class="x" aria-label="Dismiss" @click="toast.dismiss(t.id)"><AppIcon name="x" :size="16" /></button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts { position: fixed; right: 20px; bottom: 20px; z-index: 200; display: flex; flex-direction: column; gap: 10px; width: min(380px, calc(100vw - 32px)); }
.toast { display: flex; gap: 12px; background: var(--surface); border: 1px solid var(--border); border-left-width: 4px; border-radius: 12px; padding: 12px 14px; box-shadow: var(--shadow-lg); align-items: flex-start; }
.toast .msg { color: var(--text-2); }
.toast.success { border-left-color: var(--success); } .toast.success .ti { color: var(--success); }
.toast.error { border-left-color: var(--danger); } .toast.error .ti { color: var(--danger); }
.toast.warning { border-left-color: #d48a0c; } .toast.warning .ti { color: #d48a0c; }
.toast.info { border-left-color: var(--info); } .toast.info .ti { color: var(--info); }
.ti { flex: none; margin-top: 1px; }
.toast-enter-active { animation: slideInRight .4s var(--ease-spring) both; }
.toast-leave-active { transition: opacity .2s, transform .2s; }
.toast-leave-to { opacity: 0; transform: translateX(30px); }
.toast { backdrop-filter: blur(8px); }
.x { border: 0; background: none; color: var(--text-3); cursor: pointer; padding: 2px; border-radius: 6px; }
.x:hover { color: var(--text); background: var(--surface-2); }
@media (max-width: 640px) { .toasts { right: 16px; left: 16px; bottom: 16px; width: auto; } }
</style>
