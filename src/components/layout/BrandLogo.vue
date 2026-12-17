<script setup>
defineProps({ light: Boolean, to: { type: [String, Object], default: '/' } })
</script>

<template>
  <RouterLink :to="to" class="brand" :class="{ light }" aria-label="Kaamyab home">
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" :fill="light ? '#fff' : '#2563eb'" /><path d="M11 8v16M22 8l-8.5 8L22 24" :stroke="light ? '#2563eb' : '#fff'" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
    <span>Kaamyab</span>
  </RouterLink>
</template>

<style scoped>
.brand { display: inline-flex; align-items: center; gap: 9px; font-family: var(--font-display); font-weight: 800; font-size: 1.2rem; color: var(--text); text-decoration: none !important; letter-spacing: -.02em; }
.brand.light { color: #fff; }
</style>
