<script setup>
/** Page title followed by pill tabs, e.g. "Interviews | All interviews · Availability". */
defineProps({
  title: { type: String, required: true },
  tabs: { type: Array, default: () => [] }, // [{ label, to }]
})
</script>

<template>
  <div class="subnav">
    <h1>{{ title }}</h1>
    <nav v-if="tabs.length" class="pills" :aria-label="`${title} sections`">
      <RouterLink v-for="t in tabs" :key="t.label" :to="t.to" class="pill" exact-active-class="on">{{ t.label }}</RouterLink>
    </nav>
    <div class="actions"><slot /></div>
  </div>
</template>

<style scoped>
.subnav { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-bottom: 20px; }
h1 { font-size: 1.35rem; padding-right: 18px; border-right: 1px solid var(--border-strong); }
.pills { display: flex; gap: 4px; overflow-x: auto; max-width: 100%; }
.pill { padding: 8px 14px; border-radius: 9px; font-weight: 600; font-size: .88rem; color: var(--text-2); white-space: nowrap; text-decoration: none !important; }
.pill:hover { background: var(--surface-2); color: var(--text); }
.pill.on { background: var(--primary); color: #fff; }
.actions { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }
@media (max-width: 640px) { h1 { border-right: 0; width: 100%; } }
</style>
