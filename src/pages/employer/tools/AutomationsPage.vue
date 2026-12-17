<script setup>
import SubNav from '@/components/employer/SubNav.vue'
import { useHiringStore } from '@/stores/hiring'
import { useToastStore } from '@/stores/toast'
import { TOOL_TABS } from '@/utils/employerTabs'

const RULES = [
  { key: 'reviewOnOpen', title: 'Mark new applications as “Under Review” when I open them', text: 'Opening an application in the “Applied” stage moves it to “Under Review”. The server treats this like any other status change.' },
  { key: 'stageOnSchedule', title: 'Move candidates to “Interview” when I schedule one', text: 'Sets the default for the checkbox in the schedule window. You can still untick it each time.' },
]
const hiring = useHiringStore()
const toast = useToastStore()
function set(key, on) {
  hiring.automations[key] = on
  hiring.save()
  toast.success(on ? 'Automation turned on.' : 'Automation turned off.')
}
</script>

<template>
  <div>
    <SubNav title="Tools" :tabs="TOOL_TABS" />
    <div class="stack" style="--gap: 10px">
      <label v-for="r in RULES" :key="r.key" class="card rule">
        <span class="grow"><span class="strong">{{ r.title }}</span><span class="small muted">{{ r.text }}</span></span>
        <input type="checkbox" role="switch" :checked="hiring.automations[r.key]" @change="set(r.key, $event.target.checked)" />
      </label>
    </div>
    <p class="xs muted mt-3">Automations run only while you use Kaamyab in this browser.</p>
  </div>
</template>

<style scoped>
.rule { display: flex; gap: 16px; align-items: center; padding: 16px 18px; cursor: pointer; }
.rule .grow { display: flex; flex-direction: column; gap: 3px; }
input { width: 20px; height: 20px; accent-color: var(--primary); flex: none; }
</style>
