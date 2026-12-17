<script setup>
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useUrlList } from '@/composables/useUrlList'
import { useConfirm } from '@/composables/useConfirm'
import { useToastStore } from '@/stores/toast'
import { adminService } from '@/services/adminService'
import { COMPANY_STATUSES } from '@/utils/constants'
import { formatDate } from '@/utils/format'

const toast = useToastStore()
const confirm = useConfirm()
const { list, filters, search, load, set, goPage } = useUrlList((p) => adminService.listCompanies(p), { keys: ['status'] })
const busy = ref(null)
const viewing = ref(null)
const viewOpen = ref(false)

function view(c) { viewing.value = c; viewOpen.value = true }
async function setStatus(c, status) {
  if (c.status === status) return
  const ok = await confirm({
    title: `Set ${c.name} to ${status}?`,
    message: status === 'active' ? 'Its approved jobs become visible again.' : 'Its jobs will be hidden from the public board while not active.',
    confirmText: 'Update status', tone: status === 'active' ? 'primary' : 'danger',
  })
  if (!ok) return
  busy.value = c.id
  try {
    const updated = await adminService.updateCompany(c.id, { status })
    Object.assign(c, updated && typeof updated === 'object' ? updated : { status })
    toast.success(`${c.name} is now ${status}.`)
  } catch (e) { toast.error(e.message) } finally { busy.value = null }
}
</script>

<template>
  <div>
    <PageHeader title="Companies" subtitle="Employer company profiles and their visibility." />
    <div class="card card-body toolbar mb-3">
      <label class="input-group grow"><AppIcon name="search" class="icon" /><input v-model="search" class="input" placeholder="Search companies" aria-label="Search companies" /></label>
      <select class="select" :value="filters.status" aria-label="Status" @change="set({ status: $event.target.value })"><option value="">All statuses</option><option v-for="s in COMPANY_STATUSES" :key="s.value" :value="s.value">{{ s.label }}</option></select>
    </div>

    <SkeletonBlock v-if="list.loading.value" variant="table" :count="6" />
    <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="load" />
    <div v-else-if="!list.data.value?.items.length" class="card"><EmptyState icon="building" title="No companies found" /></div>
    <template v-else>
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>Company</th><th class="hide-md">Owner</th><th>Jobs</th><th>Status</th><th class="actions">Actions</th></tr></thead>
          <tbody>
            <tr v-for="c in list.data.value.items" :key="c.id">
              <td><div class="row" style="--gap: 10px; flex-wrap: nowrap"><CompanyLogo :company="c" size="sm" /><div style="min-width: 0"><button class="linkish strong small" @click="view(c)">{{ c.name }}</button><p class="xs muted">{{ c.industry || '—' }} · {{ c.location || '—' }}</p></div></div></td>
              <td class="hide-md small">{{ c.owner?.name || c.user?.name || '—' }}<p class="xs muted">{{ c.owner?.email || c.user?.email }}</p></td>
              <td class="small">{{ c.jobs_count ?? '—' }}</td>
              <td><StatusBadge kind="company" :status="c.status" /></td>
              <td class="actions">
                <div class="row" style="--gap: 4px; justify-content: flex-end; flex-wrap: nowrap">
                  <select class="select sm" :value="c.status" :disabled="busy === c.id" aria-label="Change status" @change="setStatus(c, $event.target.value); $event.target.value = c.status">
                    <option v-for="s in COMPANY_STATUSES" :key="s.value" :value="s.value">{{ s.label }}</option>
                  </select>
                  <AppButton size="sm" variant="ghost" icon="eye" icon-only aria-label="View" @click="view(c)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar class="mt-3" :meta="list.data.value.meta" @change="goPage" />
    </template>

    <AppModal v-model:open="viewOpen" :title="viewing?.name" :subtitle="viewing?.industry" size="md">
      <div v-if="viewing" class="stack">
        <div class="row"><CompanyLogo :company="viewing" size="lg" /><div><StatusBadge kind="company" :status="viewing.status" /><p class="xs muted mt-1">Created {{ formatDate(viewing.created_at) }}</p></div></div>
        <dl class="dl">
          <div><dt>Location</dt><dd>{{ viewing.location || '—' }}</dd></div>
          <div><dt>Website</dt><dd><a v-if="/^https?:\/\//.test(viewing.website || '')" :href="viewing.website" target="_blank" rel="noopener noreferrer nofollow">{{ viewing.website }}</a><span v-else>—</span></dd></div>
          <div><dt>Owner</dt><dd>{{ viewing.owner?.name || viewing.user?.name || '—' }}</dd></div>
        </dl>
        <p class="prose small">{{ viewing.description || 'No description.' }}</p>
      </div>
      <template #footer><AppButton variant="secondary" :to="viewing ? { name: 'company', params: { id: viewing.id } } : '/'" icon="external">Public page</AppButton></template>
    </AppModal>
  </div>
</template>

<style scoped>
.toolbar { display: flex; gap: 10px; flex-wrap: wrap; padding: 12px; }
.toolbar .select { width: 170px; }
.select.sm { height: 32px; width: 120px; font-size: .82rem; }
.linkish { border: 0; background: none; padding: 0; color: var(--primary); cursor: pointer; text-align: left; }
.dl { margin: 0; display: flex; flex-direction: column; gap: 8px; font-size: .9rem; }
.dl div { display: flex; justify-content: space-between; gap: 12px; } .dl dt { color: var(--text-3); } .dl dd { margin: 0; font-weight: 600; text-align: right; word-break: break-all; }
@media (max-width: 900px) { .hide-md { display: none; } }
</style>
