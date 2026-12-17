<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import FormField from '@/components/ui/FormField.vue'
import TagInput from '@/components/ui/TagInput.vue'
import AvatarUploader from '@/components/ui/AvatarUploader.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useForm } from '@/composables/useForm'
import { useConfirm } from '@/composables/useConfirm'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { candidateService } from '@/services/candidateService'

/**
 * Candidate profile — GET / POST / DELETE api/v1/candidate/profile.
 * The POST body is built by buildPayload() and contains exactly:
 * name, summary, location, linkedin, skills[], education[], experience[].
 */
const EDU_LEVELS = [
  { value: 'degree', label: 'Degree', placeholder: 'e.g. BS Computer Science' },
  { value: 'inter', label: 'Intermediate', placeholder: 'e.g. Pre-Engineering / Science Group' },
  { value: 'matric', label: 'Matric', placeholder: 'e.g. Science Group' },
]
const LEVEL_KEYS = EDU_LEVELS.map((l) => l.value)
const levelMeta = (v) => EDU_LEVELS.find((l) => l.value === v) || EDU_LEVELS[0]

const auth = useAuthStore()
const toast = useToastStore()
const confirm = useConfirm()
const loading = ref(true)
const loadError = ref(null)
const exists = ref(false)
const deleting = ref(false)
const blank = () => ({ name: auth.user?.name || '', summary: '', location: '', linkedin: '', skills: [], education: [], experience: [] })
const form = useForm(blank())
const { fields, errors, generalError, submitting } = form

const blankEdu = (level = 'degree') => ({ level, title: '', institute: '', start_year: '', end_year: '' })
const blankExp = () => ({ title: '', company: '', start_date: '', end_date: '', current: false, description: '' })

/* ---------- API <-> form mapping ---------- */
function asArray(v, splitter) {
  if (Array.isArray(v)) return v
  if (typeof v === 'string' && v.trim()) {
    try { const parsed = JSON.parse(v); if (Array.isArray(parsed)) return parsed } catch { /* not JSON */ }
    return splitter ? v.split(splitter).map((s) => s.trim()).filter(Boolean) : []
  }
  return []
}
const day = (v) => (v ? String(v).slice(0, 10) : '')

function toForm(p) {
  const src = p.profile && typeof p.profile === 'object' ? { ...p, ...p.profile } : p
  return {
    name: src.name ?? src.user?.name ?? auth.user?.name ?? '',
    summary: src.summary ?? '',
    location: src.location ?? '',
    linkedin: src.linkedin ?? '',
    skills: asArray(src.skills, ',').map(String),
    education: asArray(src.education).map((e) => {
      const level = LEVEL_KEYS.find((k) => e[k] != null && e[k] !== '') || 'degree'
      return { level, title: String(e[level] ?? ''), institute: e.institute ?? e.institution ?? '', start_year: e.start_year ?? '', end_year: e.end_year ?? '' }
    }),
    experience: asArray(src.experience).map((x) => ({
      title: x.title ?? '', company: x.company ?? '', start_date: day(x.start_date), end_date: day(x.end_date),
      current: !x.end_date, description: x.description ?? '',
    })),
  }
}

const toYear = (v) => (v === '' || v === null || v === undefined ? null : Number(v))
function buildPayload(f) {
  return {
    name: f.name.trim(),
    summary: f.summary.trim(),
    location: f.location.trim(),
    linkedin: f.linkedin.trim(),
    skills: [...f.skills],
    education: f.education.map((e) => ({
      [e.level]: e.title.trim(),
      institute: e.institute.trim(),
      start_year: toYear(e.start_year),
      end_year: toYear(e.end_year),
    })),
    experience: f.experience.map((x) => ({
      title: x.title.trim(),
      company: x.company.trim(),
      start_date: x.start_date,
      end_date: x.current ? null : x.end_date || null,
      description: x.description.trim(),
    })),
  }
}

/* ---------- load / save / delete ---------- */
async function load() {
  loading.value = true
  loadError.value = null
  try {
    const p = await candidateService.getProfile()
    exists.value = !!p
    form.reset(p ? toForm(p) : blank())
  } catch (e) {
    loadError.value = e
  } finally { loading.value = false }
}
onMounted(load)

const err = (key) => errors.value[key]
const yearOk = (y) => y === '' || y === null || (/^\d{4}$/.test(String(y)) && y >= 1950 && y <= 2100)

function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Name is required.'
  if (f.linkedin.trim() && !/^https?:\/\/(www\.)?linkedin\.com\//i.test(f.linkedin.trim())) e.linkedin = 'Enter a full LinkedIn URL, e.g. https://www.linkedin.com/in/your-name'
  f.education.forEach((ed, i) => {
    if (!ed.title.trim()) e[`education.${i}.${ed.level}`] = `${levelMeta(ed.level).label} is required.`
    if (!ed.institute.trim()) e[`education.${i}.institute`] = 'Institute is required.'
    if (!yearOk(ed.start_year)) e[`education.${i}.start_year`] = 'Enter a 4-digit year.'
    if (!yearOk(ed.end_year)) e[`education.${i}.end_year`] = 'Enter a 4-digit year.'
    else if (ed.start_year && ed.end_year && Number(ed.end_year) < Number(ed.start_year)) e[`education.${i}.end_year`] = 'End year must be after start year.'
  })
  f.experience.forEach((x, i) => {
    if (!x.title.trim()) e[`experience.${i}.title`] = 'Job title is required.'
    if (!x.company.trim()) e[`experience.${i}.company`] = 'Company is required.'
    if (!x.start_date) e[`experience.${i}.start_date`] = 'Start date is required.'
    if (!x.current && x.end_date && x.start_date && x.end_date < x.start_date) e[`experience.${i}.end_date`] = 'End date must be after start date.'
  })
  return e
}

async function save() {
  const result = await form.submit((f) => candidateService.saveProfile(buildPayload(f)), {
    validate,
    success: exists.value ? 'Profile updated.' : 'Profile created.',
  })
  if (!result) return
  exists.value = true
  if (result && typeof result === 'object' && Object.keys(result).length) form.reset(toForm(result))
  auth.setUser({ name: fields.name })
}

async function removeProfile() {
  const ok = await confirm({
    title: 'Delete your profile?',
    message: 'Your summary, skills, education and experience will be removed. Your account and CVs are not affected.',
    confirmText: 'Delete profile', tone: 'danger',
  })
  if (!ok) return
  deleting.value = true
  try {
    await candidateService.deleteProfile()
    exists.value = false
    form.reset(blank())
    toast.success('Your profile was deleted.')
  } catch (e) { toast.error(e.message, 'Could not delete profile') } finally { deleting.value = false }
}

const filledEducation = computed(() => fields.education.filter((e) => e.title || e.institute))
const filledExperience = computed(() => fields.experience.filter((x) => x.title || x.company))
const fmtMonth = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '')
</script>

<template>
  <div>
    <PageHeader title="My profile" subtitle="Employers see this when you apply. Keep it current.">
      <AppButton v-if="exists" variant="danger-soft" icon="trash" :loading="deleting" :disabled="submitting" @click="removeProfile">Delete profile</AppButton>
    </PageHeader>

    <SkeletonBlock v-if="loading" variant="detail" :count="10" />
    <ErrorState v-else-if="loadError" class="card" :error="loadError" :retry="load" />

    <div v-else class="cols">
      <form class="stack stagger" style="--gap: 20px" novalidate @submit.prevent="save">
        <div v-if="!exists" class="alert alert-info"><AppIcon name="info" />You haven't created a profile yet. Fill in the details below and save.</div>
        <div v-if="generalError" class="alert alert-danger"><AppIcon name="alert-circle" />{{ generalError }}</div>

        <section class="card form-card">
          <div class="card-header"><h3><span class="sec-ic"><AppIcon name="user" :size="16" /></span>About you</h3></div>
          <div class="card-body form-grid">
            <FormField v-model="fields.name" label="Full name" required :error="err('name')" />
            <FormField v-model="fields.location" label="Location" icon="map-pin" placeholder="Karachi, Pakistan" :error="err('location')" />
            <FormField v-model="fields.linkedin" label="LinkedIn (optional)" icon="globe" type="url" placeholder="https://www.linkedin.com/in/your-name" :error="err('linkedin')" class="span-2" />
            <FormField v-model="fields.summary" type="textarea" label="Summary" :rows="5" maxlength="2000" placeholder="Laravel and Vue.js developer with experience building web applications." :error="err('summary')" :hint="`${fields.summary.length}/2000`" class="span-2" />
          </div>
        </section>

        <section class="card form-card">
          <div class="card-header"><h3><span class="sec-ic"><AppIcon name="sparkles" :size="16" /></span>Skills</h3><span class="xs muted">Press Enter or comma to add</span></div>
          <div class="card-body"><TagInput v-model="fields.skills" placeholder="e.g. PHP, Laravel, Vue.js, MySQL" :error="err('skills')" /></div>
        </section>

        <section class="card form-card">
          <div class="card-header">
            <h3><span class="sec-ic"><AppIcon name="graduation" :size="16" /></span>Education</h3>
            <div class="row" style="--gap: 6px">
              <AppButton v-for="l in EDU_LEVELS" :key="l.value" size="sm" variant="soft" icon="plus" @click="fields.education.push(blankEdu(l.value))">{{ l.label }}</AppButton>
            </div>
          </div>
          <div class="card-body stack">
            <p v-if="!fields.education.length" class="subtle">No education added yet — add your degree, intermediate and matric.</p>
            <div v-for="(ed, i) in fields.education" :key="i" class="entry">
              <div class="form-grid">
                <FormField v-model="ed.level" type="select" label="Level" :options="EDU_LEVELS" />
                <FormField v-model="ed.title" :label="levelMeta(ed.level).label" required :placeholder="levelMeta(ed.level).placeholder" :error="err(`education.${i}.${ed.level}`)" />
                <FormField v-model="ed.institute" label="Institute" required placeholder="e.g. University of Karachi" :error="err(`education.${i}.institute`)" class="span-2" />
                <FormField v-model="ed.start_year" label="Start year" type="number" min="1950" max="2100" placeholder="2019" :error="err(`education.${i}.start_year`)" />
                <FormField v-model="ed.end_year" label="End year" type="number" min="1950" max="2100" placeholder="2023" :error="err(`education.${i}.end_year`)" />
              </div>
              <AppButton variant="danger-soft" size="sm" icon="trash" class="rm" @click="fields.education.splice(i, 1)">Remove</AppButton>
            </div>
          </div>
        </section>

        <section class="card form-card">
          <div class="card-header"><h3><span class="sec-ic"><AppIcon name="briefcase" :size="16" /></span>Experience</h3><AppButton size="sm" variant="soft" icon="plus" @click="fields.experience.push(blankExp())">Add</AppButton></div>
          <div class="card-body stack">
            <p v-if="!fields.experience.length" class="subtle">No experience added yet.</p>
            <div v-for="(ex, i) in fields.experience" :key="i" class="entry">
              <div class="form-grid">
                <FormField v-model="ex.title" label="Job title" required :error="err(`experience.${i}.title`)" />
                <FormField v-model="ex.company" label="Company" required :error="err(`experience.${i}.company`)" />
                <FormField v-model="ex.start_date" label="Start date" type="date" required :error="err(`experience.${i}.start_date`)" />
                <FormField v-model="ex.end_date" label="End date" type="date" :disabled="ex.current" :error="err(`experience.${i}.end_date`)" />
                <label class="checkbox span-2"><input v-model="ex.current" type="checkbox" @change="ex.current && (ex.end_date = '')" />I currently work here (end date left empty)</label>
                <FormField v-model="ex.description" type="textarea" label="Description" :rows="3" placeholder="Built REST APIs and admin panels." :error="err(`experience.${i}.description`)" class="span-2" />
              </div>
              <AppButton variant="danger-soft" size="sm" icon="trash" class="rm" @click="fields.experience.splice(i, 1)">Remove</AppButton>
            </div>
          </div>
        </section>

        <div class="form-actions">
          <AppButton variant="secondary" :disabled="submitting" @click="load">Discard changes</AppButton>
          <AppButton type="submit" icon="check" :loading="submitting">{{ exists ? 'Save profile' : 'Create profile' }}</AppButton>
        </div>
      </form>

      <aside class="card preview">
        <div class="card-header"><h3>Profile preview</h3><span class="xs muted">What employers see</span></div>
        <div class="card-body stack" style="--gap: 14px">
          <AvatarUploader :size="96" />
          <div class="center-text">
            <div>
              <p class="strong truncate">{{ fields.name || 'Your name' }}</p>
              <p v-if="fields.location" class="xs muted row" style="--gap: 4px; justify-content: center"><AppIcon name="map-pin" :size="12" />{{ fields.location }}</p>
              <a v-if="fields.linkedin" :href="fields.linkedin" target="_blank" rel="noopener noreferrer" class="xs">LinkedIn profile</a>
            </div>
          </div>
          <p v-if="fields.summary" class="small muted prose">{{ fields.summary }}</p>
          <div v-if="fields.skills.length" class="row" style="--gap: 6px"><span v-for="s in fields.skills" :key="s" class="chip">{{ s }}</span></div>
          <div v-if="filledExperience.length">
            <p class="xs strong muted up">Experience</p>
            <div v-for="(x, i) in filledExperience" :key="i" class="pv">
              <p class="small strong">{{ x.title }} <span class="muted">· {{ x.company }}</span></p>
              <p class="xs muted">{{ fmtMonth(x.start_date) || '—' }} – {{ x.current || !x.end_date ? 'Present' : fmtMonth(x.end_date) }}</p>
            </div>
          </div>
          <div v-if="filledEducation.length">
            <p class="xs strong muted up">Education</p>
            <div v-for="(e, i) in filledEducation" :key="i" class="pv">
              <p class="small strong">{{ e.title }} <span class="muted xs">({{ levelMeta(e.level).label }})</span></p>
              <p class="xs muted">{{ e.institute }} · {{ e.start_year || '?' }}–{{ e.end_year || '?' }}</p>
            </div>
          </div>
          <p v-if="!fields.summary && !fields.skills.length && !filledExperience.length && !filledEducation.length" class="subtle">Start filling the form to see your profile here.</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 20px; align-items: start; }
.preview { position: sticky; top: 84px; }
.entry { animation: scaleIn .35s var(--ease-out) both; transition: border-color .2s, box-shadow .25s; border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; display: flex; flex-direction: column; gap: 12px; background: #fcfcfe; }
.entry:focus-within { border-color: #bcd3ff; box-shadow: 0 10px 22px -16px rgba(37, 99, 235, .5); background: #fff; }
.rm { align-self: flex-end; }
.center-text { text-align: center; }
.up { text-transform: uppercase; letter-spacing: .04em; margin-bottom: 6px; }
.pv + .pv { margin-top: 8px; }
@media (max-width: 1100px) { .cols { grid-template-columns: 1fr; } .preview { position: static; order: -1; } }
</style>
