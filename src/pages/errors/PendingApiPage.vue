<script setup>
import { useRoute } from 'vue-router'
import EmptyState from '@/components/ui/EmptyState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'

/** Shown for screens whose backend endpoints are not part of the agreed API list yet (see config.features). */
const route = useRoute()
const m = route.meta
</script>

<template>
  <div>
    <PageHeader :title="m.title" :subtitle="m.subtitle" />
    <div class="card">
      <EmptyState icon="alert-circle" title="Waiting for the backend API" :message="`This screen is ready on the frontend, but the API endpoint is not available yet: ${m.endpoint}. Once the backend adds it, set the matching flag in src/utils/config.js (features) to true.`" />
    </div>
  </div>
</template>
