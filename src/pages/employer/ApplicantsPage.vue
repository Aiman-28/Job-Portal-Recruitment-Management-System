<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import StatusSelect from '@/components/applications/StatusSelect.vue'
import { useAsync } from '@/composables/useAsync'
import { useStatusUpdate } from '@/composables/useStatusUpdate'
import { useToastStore } from '@/stores/toast'
import { employerService } from '@/services/employerService'
import { APPLICATION_STATUSES, APPLICATION_STATUS_MAP } from '@/utils/constants'
import { formatDate } from '@/utils/format'

const props = defineProps({ id: { type: [String, Number], required: true } })
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { changeStatus, pending } = useStatusUpdate()
const job = useAsync((id) => employerService.getJob(id))
const list = useAsync((p) => employerService.listApplicants(props.id, p))
const downloading = ref(null)
const status = computed(() => (APPLICATION_STATUS_MAP[route.query.status] ? route.query.status : ''))
const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
const load = () => list.run({ status: status.value, page: page.value, per_page: 15 })

watch(() => props.id, () => job.run(props.id), { immediate: true })
watch(() => route.query, load, { immediate: true })

async function onStatus(app, next) {
  try {
    const updated = await changeStatus(app, next)
    Object.assign(app, { status: updated.status ?? next })
    if (status.value && status.value !== app.status) load()
  } catch { /* toast shown; dropdown keeps the old value */ }
}
async function download(app) {
  downloading.value = app.id
  try { await employerService.downloadApplicantCv(app.id, `${app.candidate?.name || 'candidate'}-cv.pdf`) } catch (e) { toast.error(e.message, 'Download failed') } finally { downloading.value = null }
}
function setStatus(s) { router.push({ query: s ? { status: s } : {} }) }
</script>

<template>
  <div>
    <PageHeader :title="job.data.value?.title || 'Applicants'" :crumbs="[{ label: 'My jobs', to: { name: 'employer.jobs' } }, { label: 'Applicants' }]">
      <template #meta><div v-if="job.data.value" class="row mt-2"><StatusBadge kind="job" :status="job.data.value.status" /><span class="subtle">{{ list.data.value?.meta.total ?? '…' }} applicants</span></div></template>
      <AppButton variant="secondary" icon="edit" :to="{ name: 'employer.job-edit', params: { id } }">Edit job</AppButton>
      <AppButton icon="kanban" :to="{ name: 'employer.board', params: { id } }">Hiring board</AppButton>
    </PageHeader>
    <ErrorState v-if="job.error.value?.status === 404 || job.error.value?.status === 403" class="card" :error="job.error.value" not-found-title="Job not found" />

    <template v-else>
      <div class="tabs mb-4">
        <button class="tab" :class="{ active: !status }" @click="setStatus('')">All</button>
        <button v-for="s in APPLICATION_STATUSES" :key="s.value" class="tab" :class="{ active: status === s.value }" @click="setStatus(s.value)">{{ s.label }}</button>
      </div>

      <SkeletonBlock v-if="list.loading.value" variant="table" :count="5" />
      <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="load" />
      <div v-else-if="!list.data.value?.items.length" class="card">
        <EmptyState icon="users" :title="status ? `No applicants in ${APPLICATION_STATUS_MAP[status].label}` : 'No applicants yet'" :message="status ? 'Try another stage.' : 'Applications will appear here as candidates apply.'" />
      </div>
      <template v-else>
        <div class="card table-wrap">
          <table class="table">
            <thead><tr><th>Candidate</th><th class="hide-md">Applied</th><th>Status</th><th class="actions">Actions</th></tr></thead>
            <tbody>
              <tr v-for="a in list.data.value.items" :key="a.id">
                <td>
                  <div class="row" style="--gap: 12px; flex-wrap: nowrap">
                    <UserAvatar :user="a.candidate" />
                    <div style="min-width: 0">
                      <RouterLink :to="{ name: 'employer.application', params: { id: a.id } }" class="strong">{{ a.candidate?.name }}</RouterLink>
                      <p class="xs muted truncate">{{ a.candidate?.profile?.headline || a.candidate?.headline || a.candidate?.email }}</p>
                    </div>
                  </div>
                </td>
                <td class="hide-md small">{{ formatDate(a.created_at) }}</td>
                <td style="min-width: 160px">
                  <div class="row" style="--gap: 6px; flex-wrap: nowrap">
                    <StatusSelect :model-value="a.status" size="sm" :disabled="pending.has(a.id)" @change="(s) => onStatus(a, s)" />
                    <span v-if="pending.has(a.id)" class="spinner" style="color: var(--primary)" />
                  </div>
                </td>
                <td class="actions">
                  <div class="row" style="--gap: 4px; justify-content: flex-end; flex-wrap: nowrap">
                    <AppButton size="sm" variant="ghost" icon="download" icon-only aria-label="Download CV" title="Download CV" :loading="downloading === a.id" @click="download(a)" />
                    <AppButton size="sm" variant="secondary" :to="{ name: 'employer.application', params: { id: a.id } }">View</AppButton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <PaginationBar class="mt-3" :meta="list.data.value.meta" @change="(p) => router.push({ query: { ...route.query, page: p } })" />
      </template>
    </template>
  </div>
</template>

<style scoped>
@media (max-width: 900px) { .hide-md { display: none; } }
</style>
