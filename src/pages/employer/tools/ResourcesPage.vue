<script setup>
import AppButton from '@/components/ui/AppButton.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useToastStore } from '@/stores/toast'
import { TOOL_TABS } from '@/utils/employerTabs'
import { JOB_TEMPLATES, MESSAGE_TEMPLATES } from '@/utils/templates'
import { copyText } from '@/utils/employer'

const toast = useToastStore()
async function copy(t) {
  if (await copyText(t.text)) toast.success(`“${t.name}” copied.`)
  else toast.error('Could not copy. Select the text and copy it yourself.')
}
</script>

<template>
  <div>
    <SubNav title="Tools" :tabs="TOOL_TABS" />
    <h2 class="mb-2">Job post templates</h2>
    <div class="grid grid-3 mb-4">
      <div v-for="t in JOB_TEMPLATES" :key="t.key" class="card card-body tpl">
        <h3>{{ t.name }}</h3>
        <p class="small muted grow">{{ t.description }}</p>
        <AppButton size="sm" variant="secondary" :to="{ name: 'employer.job-create', query: { template: t.key } }">Use template</AppButton>
      </div>
    </div>
    <h2 class="mb-2">Candidate messages</h2>
    <div class="grid grid-2">
      <div v-for="t in MESSAGE_TEMPLATES" :key="t.name" class="card card-body tpl">
        <div class="row-between"><h3>{{ t.name }}</h3><AppButton size="sm" variant="ghost" icon="copy" @click="copy(t)">Copy</AppButton></div>
        <p class="small prose">{{ t.text }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tpl { display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
</style>
