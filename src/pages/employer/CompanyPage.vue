<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import FormField from '@/components/ui/FormField.vue'
import CompanyLogo from '@/components/ui/CompanyLogo.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useForm } from '@/composables/useForm'
import { useConfirm } from '@/composables/useConfirm'
import { useToastStore } from '@/stores/toast'
import { companyService } from '@/services/companyService'
import { validateFile } from '@/utils/files'
import { LOGO_RULES } from '@/utils/constants'

/**
 * Company profile — GET/POST api/v1/company/profile, GET/DELETE api/v1/company/logo.
 * View mode shows the saved profile (logo beside the name). "Edit" opens the form;
 * saving closes it again. The logo is sent inside the multipart POST of the profile.
 */
const toast = useToastStore()
const confirm = useConfirm()
const company = ref(null)
const logoUrl = ref(null)
const loading = ref(true)
const loadError = ref(null)
const editing = ref(false)
const logoBusy = ref(false)
const progress = ref(0)
const logoInput = ref(null)
const pendingLogo = ref(null) // chosen while creating the company
const pendingPreview = ref(null)
const FIELDS = ['name', 'description', 'website', 'location', 'industry']
const form = useForm(Object.fromEntries(FIELDS.map((k) => [k, ''])))
const { fields, errors, generalError, submitting, clearError } = form
const exists = computed(() => !!company.value)
const INDUSTRIES = ['Software & IT', 'Finance', 'Healthcare', 'Education', 'Retail & E-commerce', 'Manufacturing', 'Marketing & Media', 'Telecommunications', 'Logistics', 'Hospitality', 'Government & NGO', 'Other'].map((v) => ({ value: v, label: v }))
const industryOptions = computed(() => (fields.industry && !INDUSTRIES.some((i) => i.value === fields.industry) ? [{ value: fields.industry, label: fields.industry }, ...INDUSTRIES] : INDUSTRIES))
const shownLogo = computed(() => pendingPreview.value || logoUrl.value)
const pick = (c) => Object.fromEntries(FIELDS.map((k) => [k, c?.[k] ?? '']))
const websiteHost = computed(() => { try { return new URL(company.value.website).host } catch { return company.value?.website } })

function setLogoUrl(url) {
  if (logoUrl.value?.startsWith('blob:') && logoUrl.value !== url) URL.revokeObjectURL(logoUrl.value)
  logoUrl.value = url
}
async function refreshLogo() {
  try { setLogoUrl(await companyService.getLogo()) } catch { /* keep current */ }
}
async function load() {
  loading.value = true
  loadError.value = null
  try {
    company.value = await companyService.getProfile()
    form.reset(pick(company.value))
    if (company.value) {
      editing.value = false
      await refreshLogo()
    } else {
      editing.value = true // nothing saved yet: start with the form
      try { const n = localStorage.getItem('hirely.pendingCompanyName'); if (n) fields.name = n } catch { /* ignore */ }
    }
  } catch (e) { loadError.value = e } finally { loading.value = false }
}
onMounted(load)
onBeforeUnmount(() => { if (logoUrl.value?.startsWith('blob:')) URL.revokeObjectURL(logoUrl.value); if (pendingPreview.value) URL.revokeObjectURL(pendingPreview.value) })

function startEdit() { form.reset(pick(company.value)); editing.value = true }
function cancelEdit() { form.reset(pick(company.value)); clearPending(); editing.value = false }
function clearPending() { if (pendingPreview.value) URL.revokeObjectURL(pendingPreview.value); pendingLogo.value = null; pendingPreview.value = null }

function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Company name is required.'
  if (f.website && !/^https?:\/\/[^\s.]+\.\S+/i.test(f.website)) e.website = 'Enter a full URL starting with http:// or https://'
  if (f.description.length > 5000) e.description = 'Description may not exceed 5000 characters.'
  return e
}

async function save() {
  const wasNew = !exists.value
  const saved = await form.submit((f) => companyService.saveProfile({ ...f, logo: pendingLogo.value }), {
    validate,
    success: wasNew ? 'Company profile created. You can now post jobs.' : 'Company profile updated.',
  })
  if (!saved) return
  try { localStorage.removeItem('hirely.pendingCompanyName') } catch { /* ignore */ }
  company.value = saved && typeof saved === 'object' && saved.name ? saved : { ...(company.value || {}), ...pick(fields) }
  if (pendingLogo.value) { setLogoUrl(pendingPreview.value); pendingPreview.value = null; pendingLogo.value = null }
  editing.value = false // close the form after saving
  refreshLogo()
}

/* ---------- logo: click the logo to change it ---------- */
function chooseLogo() { if (!logoBusy.value) logoInput.value?.click() }
async function onLogoFile(file) {
  if (logoInput.value) logoInput.value.value = ''
  const problem = validateFile(file, LOGO_RULES, 'Logo')
  if (problem) return toast.error(problem, 'Invalid logo')
  if (!exists.value) {
    clearPending()
    pendingLogo.value = file
    pendingPreview.value = URL.createObjectURL(file)
    return
  }
  logoBusy.value = true
  progress.value = 0
  const preview = URL.createObjectURL(file)
  const before = logoUrl.value
  logoUrl.value = preview
  try {
    const base = editing.value ? pick(fields) : pick(company.value)
    const saved = await companyService.saveProfile({ ...base, logo: file }, (e) => { if (e.total) progress.value = Math.round((e.loaded / e.total) * 100) })
    if (saved?.name) company.value = saved
    toast.success('Logo updated.')
    refreshLogo().then(() => { if (!logoUrl.value) logoUrl.value = preview })
  } catch (e) {
    logoUrl.value = before
    toast.error(e.errors?.logo || e.message, 'Logo upload failed')
  } finally { logoBusy.value = false }
}
async function removeLogo() {
  if (pendingLogo.value) return clearPending()
  const ok = await confirm({ title: 'Remove company logo?', message: 'Your company initials will be shown instead.', confirmText: 'Remove logo', tone: 'danger' })
  if (!ok) return
  logoBusy.value = true
  try {
    await companyService.removeLogo()
    setLogoUrl(null)
    toast.success('Logo removed.')
  } catch (e) { toast.error(e.message, 'Could not remove logo') } finally { logoBusy.value = false }
}
</script>

<template>
  <div>
    <PageHeader title="Company profile" :subtitle="exists ? 'This is what candidates see on your jobs.' : 'Create your company profile to start posting jobs.'">
      <AppButton v-if="exists && !editing" icon="edit" @click="startEdit">Edit profile</AppButton>
    </PageHeader>

    <SkeletonBlock v-if="loading" variant="detail" :count="8" />
    <ErrorState v-else-if="loadError" class="card" :error="loadError" :retry="load" />

    <template v-else>
      <input ref="logoInput" type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" @change="onLogoFile($event.target.files[0])" />

      <Transition name="swap" mode="out-in">
        <!-- ===== View mode ===== -->
        <section v-if="exists && !editing" key="view" class="card profile">
          <div class="cover" />
          <div class="ident">
            <button type="button" class="logo-btn" :class="{ busy: logoBusy }" :disabled="logoBusy" aria-label="Change company logo" title="Click to change logo" @click="chooseLogo">
              <CompanyLogo :company="{ name: company.name, logo_url: shownLogo }" size="lg" class="big-logo" />
              <span class="cam"><span v-if="logoBusy" class="spinner" /><AppIcon v-else name="camera" :size="16" /></span>
            </button>
            <div class="grow" style="min-width: 0">
              <div class="row" style="--gap: 10px">
                <h2 class="truncate">{{ company.name }}</h2>
                <StatusBadge v-if="company.status" kind="company" :status="company.status" />
              </div>
              <div class="meta">
                <span v-if="company.industry"><AppIcon name="layers" :size="14" />{{ company.industry }}</span>
                <span v-if="company.location"><AppIcon name="map-pin" :size="14" />{{ company.location }}</span>
                <a v-if="company.website" :href="company.website" target="_blank" rel="noopener noreferrer"><AppIcon name="globe" :size="14" />{{ websiteHost }}</a>
              </div>
            </div>
            <div class="row" style="--gap: 6px">
              <AppButton v-if="shownLogo" size="sm" variant="ghost" icon="trash" :disabled="logoBusy" @click="removeLogo">Remove logo</AppButton>
            </div>
          </div>
          <div class="card-body about">
            <h3>About</h3>
            <p v-if="company.description" class="prose mt-2">{{ company.description }}</p>
            <p v-else class="subtle mt-2">No description yet. <button type="button" class="linkish" @click="startEdit">Add one</button> so candidates know who you are.</p>
          </div>
          <div v-if="company.status && company.status !== 'active'" class="card-body" style="padding-top: 0">
            <div class="alert alert-warning"><AppIcon name="alert-triangle" />Your company is {{ company.status }}. Its jobs are hidden from the public until an administrator reactivates it.</div>
          </div>
        </section>

        <!-- ===== Edit / create mode ===== -->
        <form v-else key="edit" class="card form-card" novalidate @submit.prevent="save">
          <div class="card-header">
            <h3><span class="sec-ic"><AppIcon name="building" :size="16" /></span>{{ exists ? 'Edit company profile' : 'Create company profile' }}</h3>
          </div>
          <div class="card-body stack">
            <div v-if="!exists" class="alert alert-info"><AppIcon name="info" />A company profile is required before you can post jobs. One company per employer account.</div>
            <div v-if="generalError" class="alert alert-danger"><AppIcon name="alert-circle" />{{ generalError }}</div>

            <!-- Logo sits beside the company name -->
            <div class="name-row">
              <div class="logo-col">
                <button type="button" class="logo-btn" :class="{ busy: logoBusy }" :disabled="logoBusy" aria-label="Choose company logo" @click="chooseLogo">
                  <CompanyLogo :company="{ name: fields.name || company?.name, logo_url: shownLogo }" size="lg" class="big-logo" />
                  <span class="cam"><span v-if="logoBusy" class="spinner" /><AppIcon v-else name="camera" :size="16" /></span>
                </button>
                <button v-if="shownLogo" type="button" class="linkish xs" :disabled="logoBusy" @click="removeLogo">Remove</button>
                <span v-else class="xs muted">Add logo</span>
              </div>
              <div class="grow" style="min-width: 0">
                <FormField v-model="fields.name" label="Company name" required placeholder="Nimbus Labs" :error="errors.name || errors.logo" @input-change="clearError('name')" />
                <p class="xs muted mt-1">Click the logo to {{ shownLogo ? 'change' : 'upload' }} it · JPG, PNG or WebP up to 2 MB<template v-if="pendingLogo"> · uploads when you save</template>.</p>
              </div>
            </div>

            <div class="form-grid">
              <FormField v-model="fields.industry" type="select" label="Industry" empty-option="Select industry" :options="industryOptions" :error="errors.industry" />
              <FormField v-model="fields.location" label="Location" icon="map-pin" placeholder="Lahore, Pakistan" :error="errors.location" />
              <FormField v-model="fields.website" label="Website" icon="globe" type="url" placeholder="https://example.com" :error="errors.website" class="span-2" @input-change="clearError('website')" />
              <FormField v-model="fields.description" type="textarea" label="About the company" :rows="6" maxlength="5000" placeholder="What does your company do? What's it like to work there?" :error="errors.description" :hint="`${fields.description.length}/5000`" class="span-2" />
            </div>
          </div>
          <div class="card-footer form-actions">
            <AppButton v-if="exists" variant="secondary" :disabled="submitting" @click="cancelEdit">Cancel</AppButton>
            <AppButton type="submit" icon="check" :loading="submitting">{{ exists ? 'Save changes' : 'Create company' }}</AppButton>
          </div>
        </form>
      </Transition>
    </template>
  </div>
</template>

<style scoped>
.profile { overflow: hidden; }
.cover { height: 110px; background: linear-gradient(120deg, #1e3a8a, #2563eb 55%, #4f46e5); background-size: 200% 200%; animation: gradientShift 14s ease infinite; }
.ident { display: flex; gap: 18px; align-items: flex-start; padding: 0 24px 18px; flex-wrap: wrap; }
.ident > .logo-btn { margin-top: -44px; }
.ident > .grow { padding-top: 14px; }
.ident > .row { padding-top: 14px; }
.ident h2 { font-size: 1.45rem; }
.meta { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 6px; color: var(--text-2); font-size: .88rem; }
.meta span, .meta a { display: inline-flex; gap: 5px; align-items: center; }
.about { border-top: 1px solid var(--border); }

.logo-btn { position: relative; border: 0; padding: 0; background: none; cursor: pointer; border-radius: 18px; flex: none; transition: transform .3s var(--ease-spring); }
.logo-btn:hover:not(:disabled) { transform: scale(1.04) rotate(-2deg); }
.logo-btn:disabled { cursor: progress; }
.big-logo { width: 88px !important; height: 88px !important; border: 4px solid var(--surface) !important; box-shadow: 0 12px 26px -14px rgba(18, 26, 46, .45); border-radius: 18px !important; }
.cam { position: absolute; right: -6px; bottom: -6px; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: var(--grad-primary); color: #fff; border: 3px solid var(--surface); transition: transform .3s var(--ease-spring); }
.cam .spinner { width: 13px; height: 13px; }
.logo-btn:hover .cam { transform: rotate(-12deg) scale(1.1); }

.name-row { display: flex; gap: 18px; align-items: flex-start; }
.logo-col { display: flex; flex-direction: column; align-items: center; gap: 8px; padding-top: 4px; }
.linkish { border: 0; background: none; padding: 0; color: var(--primary); font-weight: 600; cursor: pointer; }
.linkish:disabled { opacity: .5; }

.swap-enter-active { transition: opacity .3s var(--ease-out), transform .35s var(--ease-out); }
.swap-leave-active { transition: opacity .15s, transform .15s; }
.swap-enter-from { opacity: 0; transform: translateY(10px) scale(.99); }
.swap-leave-to { opacity: 0; transform: translateY(-6px); }
@media (max-width: 560px) { .name-row { flex-direction: column; align-items: center; } .ident { align-items: center; justify-content: center; text-align: center; } .meta { justify-content: center; } }
</style>
