<script setup>
import { computed } from 'vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { formatDateTime } from '@/utils/format'

/** Status history: previous status → new status, date and actor. Newest first. */
const props = defineProps({ history: { type: Array, default: () => [] } })
const items = computed(() => [...props.history].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)))
const actorName = (h) => h.changed_by?.name || h.changed_by_name || h.actor?.name || (typeof h.changed_by === 'string' ? h.changed_by : 'System')
</script>

<template>
  <p v-if="!items.length" class="subtle">No status changes recorded yet.</p>
  <ol v-else class="timeline">
    <li v-for="(h, i) in items" :key="h.id || i" :class="{ current: i === 0 }">
      <span class="node"><AppIcon :name="h.previous_status ? 'arrow-right' : 'send'" :size="13" /></span>
      <div class="content">
        <div class="row" style="--gap: 8px">
          <template v-if="h.previous_status">
            <StatusBadge :status="h.previous_status" />
            <AppIcon name="arrow-right" :size="14" class="muted" />
          </template>
          <StatusBadge :status="h.new_status" />
          <span v-if="i === 0" class="xs strong" style="color: var(--primary)">Current</span>
        </div>
        <p class="small mt-1">
          <template v-if="!h.previous_status">Application submitted</template>
          <template v-else>Status changed</template>
          by <strong>{{ actorName(h) }}</strong>
        </p>
        <p class="xs muted">{{ formatDateTime(h.created_at) }}</p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.timeline { list-style: none; margin: 0; padding: 0; position: relative; }
.timeline li { position: relative; padding: 0 0 22px 40px; }
.timeline li::before { content: ''; position: absolute; left: 13px; top: 28px; bottom: 0; width: 2px; background: var(--border); }
.timeline li:last-child { padding-bottom: 0; }
.timeline li:last-child::before { display: none; }
.node { position: absolute; left: 0; top: 0; width: 28px; height: 28px; border-radius: 50%; background: var(--surface-2); border: 2px solid var(--border); color: var(--text-3); display: grid; place-items: center; }
.current .node { background: var(--primary); border-color: var(--primary); color: #fff; }
</style>
