<script setup>
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useConfirm } from '@/composables/useConfirm'
import { useHiringStore } from '@/stores/hiring'
import { JOB_TABS } from '@/utils/employerTabs'

const hiring = useHiringStore()
const confirm = useConfirm()
const name = ref('')
const uses = (tag) => Object.values(hiring.jobTags).filter((list) => list.includes(tag)).length

function add() { if (hiring.addTag(name.value)) name.value = '' }
async function remove(tag) {
  if (uses(tag) && !(await confirm({ title: `Delete the tag “${tag}”?`, message: `It will be removed from ${uses(tag)} job(s). The jobs themselves are not changed.`, confirmText: 'Delete tag', tone: 'danger' }))) return
  hiring.removeTag(tag)
}
</script>

<template>
  <div>
    <SubNav title="Jobs" :tabs="JOB_TABS" />
    <p class="small muted mb-3">Tags help you group your jobs. Add one to a job from the ⋮ menu on the Jobs page. Tags are saved in this browser.</p>
    <form class="row mb-3" style="--gap: 8px" @submit.prevent="add">
      <input v-model="name" class="input" style="max-width: 280px" maxlength="30" placeholder="New tag name" aria-label="New tag name" />
      <AppButton type="submit" icon="plus">Create tag</AppButton>
    </form>
    <div v-if="!hiring.tags.length" class="card"><EmptyState icon="tag" title="No tags yet" message="Create tags such as “Urgent” or “Internship” to organise your jobs." /></div>
    <div v-else class="card table-wrap">
      <table class="table">
        <thead><tr><th>Tag</th><th>Jobs</th><th class="actions">Actions</th></tr></thead>
        <tbody>
          <tr v-for="t in hiring.tags" :key="t">
            <td><span class="chip">{{ t }}</span></td>
            <td><RouterLink :to="{ name: 'employer.jobs', query: { status: 'all', tag: t } }">{{ uses(t) }} job(s)</RouterLink></td>
            <td class="actions"><AppButton size="sm" variant="ghost" icon="trash" icon-only :aria-label="`Delete tag ${t}`" @click="remove(t)" /></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
