<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import FormField from '@/components/ui/FormField.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useForm } from '@/composables/useForm'
import { useCategoryStore } from '@/stores/categories'
import { employerService } from '@/services/employerService'
import { companyService } from '@/services/companyService'
import { JOB_TYPES } from '@/utils/constants'
import { JOB_TEMPLATES } from '@/utils/templates'
import { config } from '@/utils/config'
import { deadlineLabel, formatSalary, jobTypeLabel } from '@/utils/format'

const props = defineProps({ id: { type: [String, Number], default: null } })
const router = useRouter()
const route = useRoute()
const categories = useCategoryStore()
const isEdit = computed(() => !!props.id)
const loading = ref(true)
const loadError = ref(null)
const noCompany = ref(false)
const original = ref(null)
const form = useForm({ title: '', category_id: '', job_type: '', location: '', salary_min: '', salary_max: '', deadline: '', description: '', requirements: '' })
const { fields, errors, generalError, submitting, clearError } = form
const today = new Date().toLocaleDateString('en-CA') // local YYYY-MM-DD
const willReturnToPending = computed(() => isEdit.value && ['approved', 'rejected'].includes(original.value?.status))
const locked = computed(() => original.value?.status === 'removed')
const categoryName = computed(() => categories.items.find((c) => String(c.id) === String(fields.category_id))?.name || '')
const reqLines = computed(() => fields.requirements.split(/\r?\n|(?<=\.)\s+(?=[A-Z0-9])/).map((r) => r.replace(/^[-*•]\s*/, '').trim()).filter(Boolean))
const checks = computed(() => [fields.title.trim(), fields.category_id, fields.job_type, fields.location.trim(), fields.deadline, fields.description.trim().length >= 30])
const doneCount = computed(() => checks.value.filter(Boolean).length)

async function load() {
  loading.value = true
  loadError.value = null
  try {
    categories.load(true)
    if (isEdit.value) {
      const job = await employerService.getJob(props.id)
      original.value = job
      form.fill({
        ...job,
        category_id: String(job.category_id ?? job.category?.id ?? ''),
        deadline: job.deadline ? String(job.deadline).slice(0, 10) : '',
        requirements: Array.isArray(job.requirements) ? job.requirements.join('\n') : job.requirements ?? '',
        salary_min: job.salary_min ?? '', salary_max: job.salary_max ?? '',
      })
    } else {
      // A company profile is required before posting.
      noCompany.value = !(await companyService.getProfile())
      // "Use template" from the resource library.
      const template = JOB_TEMPLATES.find((t) => t.key === route.query.template)
      if (template) {
        Object.assign(fields, { title: template.title, description: template.description, requirements: template.requirements })
        if (JOB_TYPES.some((t) => t.value === template.job_type)) fields.job_type = template.job_type
      }
    }
  } catch (e) { loadError.value = e } finally { loading.value = false }
}
onMounted(load)

function validate(f) {
  const e = {}
  if (!f.title.trim()) e.title = 'Job title is required.'
  if (!f.category_id) e.category_id = 'Choose a category.'
  if (!f.job_type) e.job_type = 'Choose a job type.'
  if (!f.location.trim()) e.location = 'Location is required.'
  if (f.salary_min !== '' && Number(f.salary_min) < 0) e.salary_min = 'Salary cannot be negative.'
  if (f.salary_min !== '' && f.salary_max !== '' && Number(f.salary_max) < Number(f.salary_min)) e.salary_max = 'Maximum must be greater than or equal to minimum.'
  if (!f.deadline) e.deadline = 'Deadline is required.'
  else if (!isEdit.value && f.deadline < today) e.deadline = 'Deadline must be today or later.'
  if (f.description.trim().length < 30) e.description = 'Description should be at least 30 characters.'
  return e
}

async function save() {
  // employerService builds the exact 9-field payload (title, description, requirements, category_id,
  // job_type, location, salary_min, salary_max, deadline).
  const result = await form.submit(
    (f) => (isEdit.value ? employerService.updateJob(props.id, f) : employerService.createJob(f)),
    {
      validate,
      success: isEdit.value
        ? (willReturnToPending.value ? 'Job updated and sent back for review.' : 'Job updated.')
        : 'Job submitted for review. It will go live once approved.',
      onError: (e) => { if (/company/i.test(e.message) && [403, 409, 422].includes(e.status)) noCompany.value = true },
    },
  )
  if (result) router.push({ name: 'employer.jobs' })
}
</script>

<template>
  <div>
    <PageHeader :title="isEdit ? 'Edit job' : 'Post a new job'" :crumbs="[{ label: 'My jobs', to: { name: 'employer.jobs' } }, { label: isEdit ? 'Edit' : 'New' }]">
      <template #meta><div v-if="original" class="mt-2"><StatusBadge kind="job" :status="original.status" /></div></template>
    </PageHeader>

    <SkeletonBlock v-if="loading" variant="detail" :count="8" />
    <ErrorState v-else-if="loadError" class="card" :error="loadError" :retry="load" not-found-title="Job not found" />
    <div v-else-if="noCompany" class="card">
      <EmptyState icon="building" title="Create your company profile first" message="Every job is published under your company. Set up your company profile, then come back to post this job.">
        <AppButton :to="{ name: 'employer.company' }" icon="building">Create company profile</AppButton>
      </EmptyState>
    </div>

    <div v-else class="layout">
      <form class="stack" style="--gap: 18px" novalidate @submit.prevent="save">
        <div v-if="locked" class="alert alert-danger"><AppIcon name="ban" />This job was removed by an administrator and can no longer be edited.</div>
        <div v-else-if="willReturnToPending" class="alert alert-warning"><AppIcon name="alert-triangle" /><span>This job is currently <strong>{{ original.status }}</strong>. Saving changes to its content will send it back to <strong>pending review</strong> and hide it from the public board until an admin approves it again.</span></div>
        <div v-else-if="!isEdit" class="alert alert-info"><AppIcon name="info" />New jobs are reviewed by our team before they appear publicly.</div>
        <div v-if="generalError" class="alert alert-danger"><AppIcon name="alert-circle" />{{ generalError }}</div>

        <!-- progress -->
        <div class="progress card"><div class="row-between small"><span class="strong">Completion</span><span class="muted">{{ doneCount }}/{{ checks.length }} required</span></div><div class="bar mt-2"><span :style="{ width: `${(doneCount / checks.length) * 100}%` }" /></div></div>

        <fieldset :disabled="locked" class="stack stagger" style="--gap: 18px">
          <section class="card form-card">
            <div class="card-header"><h3><span class="sec-ic"><AppIcon name="briefcase" :size="16" /></span>The role</h3><span class="xs muted">Step 1</span></div>
            <div class="card-body form-grid">
              <FormField v-model="fields.title" label="Job title" required placeholder="e.g. Senior Laravel Backend Developer" maxlength="150" :error="errors.title" class="span-2" @input-change="clearError('title')" />
              <FormField v-model="fields.category_id" type="select" label="Category" required empty-option="Select a category" :options="categories.items.map((c) => ({ value: String(c.id), label: c.name }))" :error="errors.category_id" :hint="categories.error ? `Could not load categories: ${categories.error.message}` : (!categories.loading && !categories.items.length ? 'No categories found — an admin needs to add job categories first.' : '')" :disabled="categories.loading" />
              <div class="field span-2-sm">
                <span class="field-label">Job type<span class="req">*</span></span>
                <div class="types" role="radiogroup" aria-label="Job type">
                  <button v-for="t in JOB_TYPES" :key="t.value" type="button" role="radio" class="type" :class="{ on: fields.job_type === t.value }" :aria-checked="fields.job_type === t.value" @click="fields.job_type = t.value; clearError('job_type')">{{ t.label }}</button>
                </div>
                <p v-if="errors.job_type" class="field-error"><AppIcon name="alert-circle" :size="14" />{{ errors.job_type }}</p>
              </div>
              <FormField v-model="fields.location" label="Location" required icon="map-pin" placeholder="Lahore, Pakistan or Remote" :error="errors.location" class="span-2" />
            </div>
          </section>

          <section class="card form-card">
            <div class="card-header"><h3><span class="sec-ic"><AppIcon name="money" :size="16" /></span>Salary &amp; deadline</h3><span class="xs muted">Step 2</span></div>
            <div class="card-body form-grid">
              <FormField v-model="fields.salary_min" type="number" :label="`Min monthly salary (${config.currency})`" min="0" step="1000" placeholder="150000" :error="errors.salary_min" />
              <FormField v-model="fields.salary_max" type="number" :label="`Max monthly salary (${config.currency})`" min="0" step="1000" placeholder="250000" :error="errors.salary_max" @input-change="clearError('salary_max')" />
              <FormField v-model="fields.deadline" type="date" label="Application deadline" required :min="isEdit ? undefined : today" :error="errors.deadline" />
            </div>
          </section>

          <section class="card form-card">
            <div class="card-header"><h3><span class="sec-ic"><AppIcon name="file-text" :size="16" /></span>Details</h3><span class="xs muted">Step 3</span></div>
            <div class="card-body stack">
              <FormField v-model="fields.description" type="textarea" label="Description" required :rows="7" placeholder="We are looking for an experienced Laravel developer to build and maintain scalable REST APIs…" :error="errors.description" :hint="`${fields.description.length} characters (min 30)`" />
              <FormField v-model="fields.requirements" type="textarea" label="Requirements" :rows="5" placeholder="3+ years of experience with PHP and Laravel, MySQL/PostgreSQL, Git…" :error="errors.requirements" hint="Write one requirement per line to show them as bullet points." />
            </div>
          </section>
        </fieldset>

        <div class="form-actions sticky">
          <AppButton variant="secondary" :to="{ name: 'employer.jobs' }">Cancel</AppButton>
          <AppButton type="submit" :icon="isEdit ? 'check' : 'send'" :loading="submitting" :disabled="locked">{{ isEdit ? 'Save changes' : 'Submit for review' }}</AppButton>
        </div>
      </form>

      <aside class="preview">
        <p class="xs strong muted up">Live preview</p>
        <article class="card pv anim-scale">
          <div class="row" style="--gap: 12px; flex-wrap: nowrap; align-items: flex-start">
            <span class="pv-logo"><AppIcon name="briefcase" :size="20" /></span>
            <div style="min-width: 0">
              <h3 class="pv-title">{{ fields.title || 'Job title' }}</h3>
              <p class="xs muted">{{ categoryName || 'Category' }}</p>
            </div>
          </div>
          <div class="pv-meta">
            <span><AppIcon name="map-pin" :size="14" />{{ fields.location || 'Location' }}</span>
            <span><AppIcon name="briefcase" :size="14" />{{ jobTypeLabel(fields.job_type) === '—' ? 'Job type' : jobTypeLabel(fields.job_type) }}</span>
            <span><AppIcon name="money" :size="14" />{{ formatSalary(fields.salary_min, fields.salary_max) }}</span>
            <span><AppIcon name="clock" :size="14" />{{ fields.deadline ? deadlineLabel(fields.deadline) : 'Deadline' }}</span>
          </div>
          <p class="small muted clamp">{{ fields.description || 'Your description appears here.' }}</p>
          <ul v-if="reqLines.length" class="pv-reqs"><li v-for="(r, i) in reqLines.slice(0, 4)" :key="i"><AppIcon name="check" :size="13" />{{ r }}</li></ul>
        </article>
      </aside>
    </div>
  </div>
</template>

<style scoped>
fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
.layout { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 22px; align-items: start; }
.progress { padding: 14px 18px; }
.bar { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
.bar span { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #2563eb, #6366f1, #0f9d76); background-size: 200% 100%; animation: gradientShift 4s ease infinite; transition: width .5s var(--ease-out); }
.types { display: flex; flex-wrap: wrap; gap: 8px; }
.type { border: 1.5px solid var(--border-strong); background: #fbfcff; border-radius: 999px; padding: 7px 14px; font-weight: 600; font-size: .85rem; color: var(--text-2); cursor: pointer; transition: all .22s var(--ease-out); }
.type:hover { border-color: var(--primary); color: var(--primary); transform: translateY(-1px); }
.type.on { background: var(--grad-primary); border-color: transparent; color: #fff; box-shadow: 0 8px 16px -10px rgba(37, 99, 235, .8); transform: scale(1.04); }
.span-2-sm { grid-column: auto; }
.sticky { position: sticky; bottom: 0; padding: 14px 0 6px; background: linear-gradient(transparent, var(--bg) 35%); z-index: 2; }
.preview { position: sticky; top: 84px; }
.up { text-transform: uppercase; letter-spacing: .05em; margin-bottom: 8px; }
.pv { padding: 18px; display: flex; flex-direction: column; gap: 12px; border-top: 3px solid var(--primary); }
.pv-logo { width: 44px; height: 44px; border-radius: 12px; background: var(--grad-primary); color: #fff; display: grid; place-items: center; flex: none; }
.pv-title { font-size: 1.02rem; word-break: break-word; transition: color .2s; }
.pv-meta { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: .8rem; color: var(--text-2); }
.pv-meta span { display: inline-flex; gap: 5px; align-items: center; }
.clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
.pv-reqs { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: .8rem; color: var(--text-2); }
.pv-reqs li { display: flex; gap: 6px; align-items: flex-start; } .pv-reqs .icon { color: var(--success); flex: none; margin-top: 2px; }
@media (max-width: 1100px) { .layout { grid-template-columns: 1fr; } .preview { position: static; } }
</style>
