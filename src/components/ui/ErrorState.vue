<script setup>
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import AppButton from './AppButton.vue'
import SignInPrompt from './SignInPrompt.vue'

/** Renders the right message for 403 / 404 / network / 500 errors. */
const props = defineProps({
  error: { type: Object, default: null },
  retry: { type: Function, default: null },
  compact: Boolean,
  notFoundTitle: { type: String, default: 'Not found' },
  notFoundMessage: { type: String, default: 'This item does not exist or is no longer available.' },
})

const view = computed(() => {
  const e = props.error || {}
  if (e.status === 403) return { icon: 'shield-x', tone: 'red', title: 'Access denied', message: e.message || 'You do not have permission to view this.', retry: false }
  if (e.status === 404) return { icon: 'search', tone: 'slate', title: props.notFoundTitle, message: props.notFoundMessage, retry: false }
  if (e.isNetwork) return { icon: 'wifi-off', tone: 'amber', title: 'Connection problem', message: e.message, retry: true }
  if (e.status >= 500) return { icon: 'alert-triangle', tone: 'red', title: 'Server error', message: e.message, retry: true }
  return { icon: 'alert-circle', tone: 'red', title: 'Could not load', message: e.message || 'Something went wrong.', retry: true }
})
</script>

<template>
  <SignInPrompt v-if="error?.status === 401" :compact="compact" />
  <div v-else class="error-state" :class="{ compact }" role="alert">
    <div class="ico" :class="`tone-${view.tone}`"><AppIcon :name="view.icon" :size="26" /></div>
    <h3>{{ view.title }}</h3>
    <p class="muted">{{ view.message }}</p>
    <div class="row" style="justify-content: center">
      <AppButton v-if="retry && view.retry" variant="secondary" icon="refresh" @click="retry()">Try again</AppButton>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.error-state { text-align: center; padding: 56px 24px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.error-state.compact { padding: 28px 16px; }
.error-state p { max-width: 440px; }
.ico { width: 60px; height: 60px; border-radius: 16px; display: grid; place-items: center; margin-bottom: 4px; }
</style>
