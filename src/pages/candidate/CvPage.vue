<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import FileUpload from '@/components/ui/FileUpload.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useConfirm } from '@/composables/useConfirm'
import { useToastStore } from '@/stores/toast'
import { candidateService, cvDate, cvIsCurrent, cvName } from '@/services/candidateService'
import { CV_RULES } from '@/utils/constants'
import { formatBytes, formatDateTime } from '@/utils/format'
import { safeRedirect } from '@/utils/redirect'

/**
 * CV manager:
 *  GET api/v1/candidate/cvs · POST api/v1/candidate/cv · GET/DELETE api/v1/candidate/cv/{id}
 *  POST api/v1/candidate/cv/current/{id}
 */
const route = useRoute()
const toast = useToastStore()
const confirm = useConfirm()
const cvs = ref([])
const loading = ref(true)
const loadError = ref(null)
const uploading = ref(false)
const progress = ref(0)
const uploadError = ref('')
const busy = ref({}) // { [id]: 'preview' | 'download' | 'delete' | 'current' }
const justUploaded = ref(false)
const returnTo = computed(() => (route.query.return ? safeRedirect(String(route.query.return), null) : null))
const current = computed(() => cvs.value.find(cvIsCurrent) || null)
const sorted = computed(() => [...cvs.value].sort((a, b) => (cvIsCurrent(b) - cvIsCurrent(a)) || new Date(cvDate(b) || 0) - new Date(cvDate(a) || 0)))

async function load({ silent = false } = {}) {
  if (!silent) loading.value = true
  loadError.value = null
  try { cvs.value = await candidateService.listCvs() } catch (e) { loadError.value = e } finally { loading.value = false }
}
onMounted(load)

function setBusy(id, action) { busy.value = { ...busy.value, [id]: action } }
function clearBusy(id) { const b = { ...busy.value }; delete b[id]; busy.value = b }

async function upload(file) {
  uploading.value = true
  progress.value = 0
  uploadError.value = ''
  try {
    await candidateService.uploadCv(file, (e) => { if (e.total) progress.value = Math.round((e.loaded / e.total) * 100) })
    justUploaded.value = true
    toast.success(`${file.name} uploaded.`, 'CV uploaded')
    await load({ silent: true })
  } catch (e) {
    uploadError.value = e.errors?.attachment || e.message
  } finally { uploading.value = false }
}

async function makeCurrent(cv) {
  setBusy(cv.id, 'current')
  const before = cvs.value.map((c) => ({ ...c }))
  // Optimistic: highlight immediately, roll back if the API refuses.
  cvs.value = cvs.value.map((c) => ({ ...c, is_current: c.id === cv.id }))
  try {
    await candidateService.setCurrentCv(cv.id)
    toast.success(`${cvName(cv)} will be used for new applications.`, 'Active CV updated')
    load({ silent: true })
  } catch (e) {
    cvs.value = before
    toast.error(e.message, 'Could not set active CV')
  } finally { clearBusy(cv.id) }
}

async function remove(cv) {
  const ok = await confirm({
    title: 'Delete this CV?',
    message: `${cvName(cv)} will be deleted.${cvIsCurrent(cv) ? ' It is your active CV — choose another one before applying to jobs.' : ''} Applications you already sent are not affected.`,
    confirmText: 'Delete CV', tone: 'danger',
  })
  if (!ok) return
  setBusy(cv.id, 'delete')
  try {
    await candidateService.deleteCv(cv.id)
    cvs.value = cvs.value.filter((c) => c.id !== cv.id)
    toast.success('CV deleted.')
  } catch (e) { toast.error(e.message, 'Could not delete CV') } finally { clearBusy(cv.id) }
}

async function preview(cv) {
  setBusy(cv.id, 'preview')
  try { await candidateService.previewCv(cv.id) } catch (e) { toast.error(e.message, 'Could not open CV') } finally { clearBusy(cv.id) }
}
async function download(cv) {
  setBusy(cv.id, 'download')
  try { await candidateService.downloadCv(cv.id, cvName(cv)) } catch (e) { toast.error(e.message, 'Download failed') } finally { clearBusy(cv.id) }
}
</script>

<template>
  <div>
    <PageHeader title="My CVs" subtitle="Keep several CVs and choose which one is used when you apply. Files are private — only employers you apply to can download them." />

    <div v-if="justUploaded && returnTo && current" class="alert alert-success mb-4">
      <AppIcon name="check-circle" /><div class="row-between grow"><span>Your CV is ready. Head back to the job to finish your application.</span><AppButton size="sm" :to="returnTo" icon-right="arrow-right">Back to job</AppButton></div>
    </div>
    <div v-else-if="!loading && cvs.length && !current" class="alert alert-warning mb-4">
      <AppIcon name="alert-triangle" />No active CV selected. Click <strong>&nbsp;Set as active&nbsp;</strong> on the CV you want to use for applications.
    </div>

    <div class="cols">
      <section class="card anim-up">
        <div class="card-header"><h3><span class="sec-ic"><AppIcon name="file-text" :size="16" /></span>Uploaded CVs</h3><span v-if="cvs.length" class="chip">{{ cvs.length }}</span></div>
        <div v-if="loading" class="card-body stack"><div v-for="i in 3" :key="i" class="skeleton" style="height: 68px" /></div>
        <ErrorState v-else-if="loadError" :error="loadError" :retry="load" compact />
        <EmptyState v-else-if="!cvs.length" icon="file" title="No CVs yet" message="Upload a PDF CV to start applying for jobs." compact />
        <TransitionGroup v-else tag="ul" name="cvl" class="list">
          <li v-for="cv in sorted" :key="cv.id" :class="{ active: cvIsCurrent(cv) }">
            <span class="pdf"><AppIcon name="file-text" :size="22" /></span>
            <div class="grow" style="min-width: 0">
              <p class="strong small truncate">{{ cvName(cv) }}</p>
              <p class="xs muted"><template v-if="cv.size">{{ formatBytes(cv.size) }} · </template>Uploaded {{ formatDateTime(cvDate(cv)) }}</p>
              <span v-if="cvIsCurrent(cv)" class="badge tone-green mt-1"><AppIcon name="check" :size="12" />Active — used for applications</span>
            </div>
            <div class="acts">
              <AppButton v-if="!cvIsCurrent(cv)" size="sm" variant="soft" :loading="busy[cv.id] === 'current'" :disabled="!!busy[cv.id]" @click="makeCurrent(cv)">Set as active</AppButton>
              <AppButton size="sm" variant="ghost" icon="eye" icon-only aria-label="Preview" title="Preview" :loading="busy[cv.id] === 'preview'" :disabled="!!busy[cv.id]" @click="preview(cv)" />
              <AppButton size="sm" variant="ghost" icon="download" icon-only aria-label="Download" title="Download" :loading="busy[cv.id] === 'download'" :disabled="!!busy[cv.id]" @click="download(cv)" />
              <AppButton size="sm" variant="ghost" icon="trash" icon-only aria-label="Delete" title="Delete" class="del" :loading="busy[cv.id] === 'delete'" :disabled="!!busy[cv.id]" @click="remove(cv)" />
            </div>
          </li>
        </TransitionGroup>
      </section>

      <section class="card form-card anim-up" style="animation-delay: .08s">
        <div class="card-header"><h3><span class="sec-ic"><AppIcon name="upload" :size="16" /></span>Upload a CV</h3></div>
        <div class="card-body stack">
          <FileUpload :rules="CV_RULES" label="CV" accept="application/pdf,.pdf" :uploading="uploading" :progress="progress" :error="uploadError" @select="upload" />
          <ul class="tips small muted">
            <li><AppIcon name="check" :size="14" />PDF only, maximum 5 MB</li>
            <li><AppIcon name="check" :size="14" />Mark one CV as active — it's attached to new applications</li>
            <li><AppIcon name="lock" :size="14" />Stored privately, never on a public link</li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; align-items: start; }
.list { list-style: none; margin: 0; padding: 0; }
.list li { display: flex; gap: 14px; align-items: center; padding: 14px 18px; flex-wrap: wrap; }
.list li + li { border-top: 1px solid var(--border); }
.cvl-enter-active, .cvl-leave-active { transition: all .35s var(--ease-out); }
.cvl-enter-from { opacity: 0; transform: translateY(-10px); }
.cvl-leave-to { opacity: 0; transform: translateX(30px); }
.cvl-move { transition: transform .4s var(--ease-out); }
.list li { transition: background .3s, box-shadow .3s; }
.list li.active { background: #f4fbf7; box-shadow: inset 3px 0 0 var(--success); }
.pdf { width: 44px; height: 44px; border-radius: 11px; background: var(--danger-bg); color: var(--danger); display: grid; place-items: center; flex: none; }
.acts { display: flex; gap: 4px; align-items: center; }
.del:hover { color: var(--danger) !important; }
.tips { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
.tips li { display: flex; gap: 8px; align-items: center; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } .acts { width: 100%; justify-content: flex-end; } }
</style>
