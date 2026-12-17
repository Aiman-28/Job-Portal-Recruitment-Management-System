<script setup>
import SiteHeader from '@/components/layout/SiteHeader.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
</script>

<template>
  <div class="public">
    <SiteHeader />
    <main class="grow-main"><RouterView /></main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.public { min-height: 100vh; display: flex; flex-direction: column; }
.grow-main { flex: 1; }
</style>
