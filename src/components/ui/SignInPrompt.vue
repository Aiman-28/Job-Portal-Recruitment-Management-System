<script setup>
import { useRoute } from 'vue-router'
import AppButton from './AppButton.vue'
import EmptyState from './EmptyState.vue'

/** Shown instead of an error when the server only gives this data to signed-in users. */
defineProps({
  title: { type: String, default: 'Sign in to continue' },
  message: { type: String, default: 'This page is available to signed-in members.' },
  compact: Boolean,
})
const route = useRoute()
</script>

<template>
  <EmptyState icon="lock" :title="title" :message="message" :compact="compact">
    <AppButton :to="{ name: 'login', query: { redirect: route.fullPath } }">Sign in</AppButton>
    <AppButton variant="secondary" :to="{ name: 'register' }">Create account</AppButton>
  </EmptyState>
</template>
