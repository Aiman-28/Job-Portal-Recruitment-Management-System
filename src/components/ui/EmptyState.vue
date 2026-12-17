<script setup>
import AppIcon from './AppIcon.vue'
defineProps({
  icon: { type: String, default: 'inbox' },
  title: { type: String, required: true },
  message: String,
  compact: Boolean,
})
</script>

<template>
  <div class="empty" :class="{ compact }">
    <div class="empty-icon"><AppIcon :name="icon" :size="compact ? 22 : 28" /></div>
    <h3>{{ title }}</h3>
    <p v-if="message" class="muted">{{ message }}</p>
    <div v-if="$slots.default" class="row" style="justify-content: center; margin-top: 8px"><slot /></div>
  </div>
</template>

<style scoped>
.empty { text-align: center; padding: 48px 24px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.empty.compact { padding: 28px 16px; }
.empty p { max-width: 420px; font-size: .92rem; }
.empty { animation: fadeUp .45s var(--ease-out) both; }
.empty-icon { animation: floaty 4s ease-in-out infinite; width: 60px; height: 60px; border-radius: 16px; display: grid; place-items: center; background: var(--primary-50); color: var(--primary); margin-bottom: 6px; }
.compact .empty-icon { width: 46px; height: 46px; border-radius: 12px; }
</style>
