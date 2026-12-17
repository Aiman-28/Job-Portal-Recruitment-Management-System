<script setup>
import AppIcon from './AppIcon.vue'
defineProps({
  title: { type: String, required: true },
  subtitle: String,
  crumbs: { type: Array, default: () => [] }, // [{ label, to }]
})
</script>

<template>
  <div class="page-header">
    <div class="grow">
      <nav v-if="crumbs.length" class="breadcrumb" aria-label="Breadcrumb">
        <template v-for="(c, i) in crumbs" :key="i">
          <RouterLink v-if="c.to" :to="c.to">{{ c.label }}</RouterLink>
          <span v-else>{{ c.label }}</span>
          <AppIcon v-if="i < crumbs.length - 1" name="chevron-right" :size="13" />
        </template>
      </nav>
      <h1>{{ title }}</h1>
      <p v-if="subtitle">{{ subtitle }}</p>
      <slot name="meta" />
    </div>
    <div v-if="$slots.default" class="row"><slot /></div>
  </div>
</template>
