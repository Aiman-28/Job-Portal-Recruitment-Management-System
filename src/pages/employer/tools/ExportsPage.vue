<script setup>
import AppButton from '@/components/ui/AppButton.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useEmployerDataStore } from '@/stores/employerData'
import { useHiringStore } from '@/stores/hiring'
import { TOOL_TABS } from '@/utils/employerTabs'
import { JOB_STATE_LABEL, jobState, saveCsv } from '@/utils/employer'
import { INTERVIEW_STATUSES, typeLabel } from '@/utils/interviews'
import { APPLICATION_STATUS_MAP } from '@/utils/constants'
import { appliedOn } from '@/utils/analytics'
import { formatDate, formatDateTime, jobTypeLabel } from '@/utils/format'

/** CSV files that spreadsheets and applicant tracking systems can import. */
const data = useEmployerDataStore()
const hiring = useHiringStore()
data.load()

const jobs = () => saveCsv('jobs.csv', ['Title', 'Location', 'Type', 'Status', 'Posted', 'Deadline'],
  data.jobs.map((j) => [j.title, j.location, jobTypeLabel(j.job_type), JOB_STATE_LABEL[jobState(j)] || jobState(j), formatDate(j.created_at), formatDate(j.deadline)]))
const candidates = () => saveCsv('candidates.csv', ['Name', 'Email', 'Job', 'Applied', 'Status'],
  data.candidates.map((a) => [a.candidate?.name, a.candidate?.email, a.job.title, formatDate(appliedOn(a)), APPLICATION_STATUS_MAP[a.status]?.label || a.status]))
const interviews = () => saveCsv('interviews.csv', ['Candidate', 'Email', 'Job', 'When', 'Minutes', 'Format', 'Status'],
  hiring.interviews.map((i) => [i.candidateName, i.candidateEmail, i.jobTitle, formatDateTime(i.start), i.duration, typeLabel(i.type), INTERVIEW_STATUSES[i.status]?.label]))
</script>

<template>
  <div>
    <SubNav title="Tools" :tabs="TOOL_TABS" />
    <ErrorState v-if="data.error" class="card mb-3" :error="data.error" :retry="() => data.load()" />
    <div class="grid grid-3">
      <div class="card card-body box"><h3>Jobs</h3><p class="small muted">{{ data.jobs.length }} job(s)</p><AppButton icon="download" :loading="data.loading" :disabled="!data.jobs.length" @click="jobs">Download CSV</AppButton></div>
      <div class="card card-body box"><h3>Candidates</h3><p class="small muted">{{ data.candidatesError ? data.candidatesError.message : `${data.candidates.length} application(s)` }}</p><AppButton icon="download" :loading="data.loading" :disabled="!data.candidates.length" @click="candidates">Download CSV</AppButton></div>
      <div class="card card-body box"><h3>Interviews</h3><p class="small muted">{{ hiring.interviews.length }} interview(s)</p><AppButton icon="download" :disabled="!hiring.interviews.length" @click="interviews">Download CSV</AppButton></div>
    </div>
  </div>
</template>

<style scoped>
.box { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
</style>
