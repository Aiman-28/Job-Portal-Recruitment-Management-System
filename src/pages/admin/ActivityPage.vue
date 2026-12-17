<script setup>
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useUrlList } from '@/composables/useUrlList'
import { adminService } from '@/services/adminService'
import { formatDateTime, titleCase } from '@/utils/format'

const { list, search, load, goPage } = useUrlList((p) => adminService.listActivity(p), { perPage: 25 })
const ICONS = { register: 'user', registered: 'user', login: 'log-out', job: 'briefcase', approved: 'check-circle', rejected: 'x-circle', removed: 'trash', suspended: 'ban', created: 'plus', updated: 'edit', deleted: 'trash', status: 'kanban', report: 'flag' }
function iconFor(a) {
  const key = `${a.action || a.event || ''} ${a.description || ''}`.toLowerCase()
  return Object.entries(ICONS).find(([k]) => key.includes(k))?.[1] || 'activity'
}
const subject = (a) => (a.subject_type ? `${titleCase(String(a.subject_type).split('\\').pop())} #${a.subject_id}` : '—')
</script>

<template>
  <div>
    <PageHeader title="Activity log" subtitle="Audit trail of registrations, moderation and account changes." />
    <div class="card card-body mb-3" style="padding: 12px">
      <label class="input-group"><AppIcon name="search" class="icon" /><input v-model="search" class="input" placeholder="Search activity" aria-label="Search activity" /></label>
    </div>
    <SkeletonBlock v-if="list.loading.value" variant="table" :count="8" />
    <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="load" />
    <div v-else-if="!list.data.value?.items.length" class="card"><EmptyState icon="activity" title="No activity found" /></div>
    <template v-else>
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>Event</th><th>Actor</th><th class="hide-md">Subject</th><th>When</th></tr></thead>
          <tbody>
            <tr v-for="a in list.data.value.items" :key="a.id">
              <td><div class="row" style="--gap: 10px; flex-wrap: nowrap"><span class="ic"><AppIcon :name="iconFor(a)" :size="15" /></span><span class="small">{{ a.description || titleCase(a.action || a.event) }}</span></div></td>
              <td class="small">{{ a.causer?.name || a.user?.name || 'System' }}<p v-if="a.causer?.role || a.user?.role" class="xs muted">{{ titleCase(a.causer?.role?.slug || a.causer?.role || a.user?.role) }}</p></td>
              <td class="hide-md xs muted">{{ subject(a) }}</td>
              <td class="xs muted" style="white-space: nowrap">{{ formatDateTime(a.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar class="mt-3" :meta="list.data.value.meta" @change="goPage" />
    </template>
  </div>
</template>

<style scoped>
.ic { width: 30px; height: 30px; border-radius: 9px; background: var(--surface-2); color: var(--text-2); display: grid; place-items: center; flex: none; }
@media (max-width: 900px) { .hide-md { display: none; } }
</style>
