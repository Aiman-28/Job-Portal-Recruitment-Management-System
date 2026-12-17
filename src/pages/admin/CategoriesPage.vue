<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import FormField from '@/components/ui/FormField.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useAsync } from '@/composables/useAsync'
import { useForm } from '@/composables/useForm'
import { useCategoryStore } from '@/stores/categories'
import { adminService } from '@/services/adminService'
import { formatDate } from '@/utils/format'

/** Job categories — GET / POST api/v1/job/categories (POST is admin-only). */
const publicCategories = useCategoryStore()
const list = useAsync(() => adminService.listCategories(), { initial: [] })
const search = ref('')
const modalOpen = ref(false)
const form = useForm({ name: '' })
const { fields, errors, generalError, submitting } = form
onMounted(list.run)

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  const all = list.data.value || []
  return q ? all.filter((c) => String(c.name || '').toLowerCase().includes(q)) : all
})

function openCreate() { form.reset(); modalOpen.value = true }
async function save() {
  const name = fields.name.trim()
  const created = await form.submit(() => adminService.createCategory({ name }), {
    validate: () => {
      if (name.length < 2) return { name: 'Name must be at least 2 characters.' }
      if ((list.data.value || []).some((c) => String(c.name).toLowerCase() === name.toLowerCase())) return { name: 'This category already exists.' }
      return {}
    },
    success: `Category “${name}” created.`,
  })
  if (!created) return
  modalOpen.value = false
  // Show it immediately, then sync with the server.
  if (created && typeof created === 'object' && created.id) list.data.value = [...(list.data.value || []), created]
  publicCategories.invalidate()
  list.run()
}
</script>

<template>
  <div>
    <PageHeader title="Job categories" subtitle="Categories used to organise jobs and power the search filters.">
      <AppButton icon="plus" @click="openCreate">New category</AppButton>
    </PageHeader>
    <div class="card card-body mb-3" style="padding: 12px">
      <label class="input-group"><AppIcon name="search" class="icon" /><input v-model="search" class="input" placeholder="Search categories" aria-label="Search categories" /></label>
    </div>

    <SkeletonBlock v-if="list.loading.value && !list.data.value?.length" variant="table" :count="6" />
    <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="list.run" />
    <div v-else-if="!rows.length" class="card">
      <EmptyState v-if="search" icon="search" title="No matching categories" />
      <EmptyState v-else icon="tag" title="No categories yet" message="Create categories so employers can classify their jobs."><AppButton icon="plus" @click="openCreate">New category</AppButton></EmptyState>
    </div>
    <div v-else class="card table-wrap">
      <table class="table">
        <thead><tr><th>#</th><th>Name</th><th class="hide-md">Slug</th><th class="hide-md">Created</th></tr></thead>
        <tbody>
          <tr v-for="(c, i) in rows" :key="c.id ?? c.name">
            <td class="xs muted">{{ c.id ?? i + 1 }}</td>
            <td class="strong">{{ c.name }}</td>
            <td class="hide-md xs muted"><code v-if="c.slug">{{ c.slug }}</code><span v-else>—</span></td>
            <td class="hide-md small muted">{{ formatDate(c.created_at) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="rows.length" class="subtle mt-2">{{ rows.length }} {{ rows.length === 1 ? 'category' : 'categories' }}</p>

    <AppModal v-model:open="modalOpen" title="New category" size="sm" :persistent="submitting">
      <form id="cat-form" class="stack" novalidate @submit.prevent="save">
        <div v-if="generalError" class="alert alert-danger"><AppIcon name="alert-circle" />{{ generalError }}</div>
        <FormField v-model="fields.name" label="Name" required maxlength="80" placeholder="e.g. Software Development" :error="errors.name || errors.slug" />
      </form>
      <template #footer>
        <AppButton variant="secondary" :disabled="submitting" @click="modalOpen = false">Cancel</AppButton>
        <AppButton type="submit" form="cat-form" :loading="submitting">Create</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
@media (max-width: 900px) { .hide-md { display: none; } }
</style>
