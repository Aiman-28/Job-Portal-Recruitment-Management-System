<script setup>
import { computed } from 'vue'
import { APPLICATION_STATUS_MAP, JOB_STATUS_MAP, USER_STATUSES, COMPANY_STATUSES, REPORT_STATUSES } from '@/utils/constants'
import { titleCase } from '@/utils/format'

const props = defineProps({
  status: { type: String, default: '' },
  kind: { type: String, default: 'application' }, // application | job | user | company | report
})
const maps = {
  application: APPLICATION_STATUS_MAP,
  job: JOB_STATUS_MAP,
  user: Object.fromEntries(USER_STATUSES.map((s) => [s.value, s])),
  company: Object.fromEntries(COMPANY_STATUSES.map((s) => [s.value, s])),
  report: Object.fromEntries(REPORT_STATUSES.map((s) => [s.value, s])),
}
const meta = computed(() => maps[props.kind]?.[props.status] || { label: titleCase(props.status || 'unknown'), tone: 'slate' })
</script>

<template>
  <span class="badge" :class="`tone-${meta.tone}`"><span class="dot" />{{ meta.label }}</span>
</template>
