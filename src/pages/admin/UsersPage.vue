<script setup>
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import FormField from '@/components/ui/FormField.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { useUrlList } from '@/composables/useUrlList'
import { useForm } from '@/composables/useForm'
import { useConfirm } from '@/composables/useConfirm'
import { useToastStore } from '@/stores/toast'
import { useAuthStore } from '@/stores/auth'
import { adminService } from '@/services/adminService'
import { USER_STATUSES } from '@/utils/constants'
import { formatDate, titleCase } from '@/utils/format'

const toast = useToastStore()
const auth = useAuthStore()
const confirm = useConfirm()
const { list, filters, search, load, set, goPage, reloadAfterRemoval } = useUrlList((p) => adminService.listUsers(p), { keys: ['role', 'status'] })
const ROLE_OPTIONS = [{ value: 'candidate', label: 'Candidate' }, { value: 'employer', label: 'Employer' }]
const roleOf = (u) => (typeof u.role === 'string' ? u.role : u.role?.slug || u.role?.name || '').toLowerCase()

const modalOpen = ref(false)
const editing = ref(null)
const busy = ref(new Set())
const form = useForm({ name: '', email: '', phone: '', role: 'candidate', status: 'active', password: '' })
const { fields, errors, generalError, submitting } = form
const isEdit = computed(() => !!editing.value)

function openCreate() { editing.value = null; form.reset(); modalOpen.value = true }
function openEdit(u) {
  editing.value = u
  form.reset({ name: u.name || '', email: u.email || '', phone: u.phone || '', role: roleOf(u) || 'candidate', status: u.status || 'active', password: '' })
  modalOpen.value = true
}
function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Name is required.'
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address.'
  if (!isEdit.value && f.password.length < 8) e.password = 'Password must be at least 8 characters.'
  if (isEdit.value && f.password && f.password.length < 8) e.password = 'Password must be at least 8 characters.'
  return e
}
async function save() {
  const payload = (f) => { const p = { ...f }; if (!p.password) delete p.password; return p }
  const ok = await form.submit(
    (f) => (isEdit.value ? adminService.updateUser(editing.value.id, payload(f)) : adminService.createUser(payload(f))),
    { validate, success: isEdit.value ? 'User updated.' : 'User created.' },
  )
  if (ok) { modalOpen.value = false; load() }
}
function mark(id, on) { const n = new Set(busy.value); on ? n.add(id) : n.delete(id); busy.value = n }
async function toggleStatus(u) {
  const suspend = u.status === 'active'
  const ok = await confirm({
    title: suspend ? `Suspend ${u.name}?` : `Activate ${u.name}?`,
    message: suspend ? 'They will be signed out of protected features and, for employers, their jobs will be hidden from the public.' : 'They will regain access to their account.',
    confirmText: suspend ? 'Suspend' : 'Activate', tone: suspend ? 'danger' : 'primary',
  })
  if (!ok) return
  mark(u.id, true)
  try {
    const updated = await adminService.updateUser(u.id, { status: suspend ? 'suspended' : 'active' })
    Object.assign(u, updated && typeof updated === 'object' ? updated : { status: suspend ? 'suspended' : 'active' })
    toast.success(`${u.name} is now ${u.status}.`)
  } catch (e) { toast.error(e.message) } finally { mark(u.id, false) }
}
async function remove(u) {
  const ok = await confirm({ title: `Delete ${u.name}?`, message: 'The account is soft-deleted: it can no longer sign in, but records such as applications are kept.', confirmText: 'Delete user', tone: 'danger' })
  if (!ok) return
  mark(u.id, true)
  try { await adminService.deleteUser(u.id); toast.success('User deleted.'); reloadAfterRemoval() } catch (e) { toast.error(e.message) } finally { mark(u.id, false) }
}
</script>

<template>
  <div>
    <PageHeader title="Users" subtitle="Candidate and employer accounts.">
      <AppButton icon="plus" @click="openCreate">New user</AppButton>
    </PageHeader>

    <div class="card card-body toolbar mb-3">
      <label class="input-group grow"><AppIcon name="search" class="icon" /><input v-model="search" class="input" placeholder="Search name or email" aria-label="Search users" /></label>
      <select class="select" :value="filters.role" aria-label="Role" @change="set({ role: $event.target.value })"><option value="">All roles</option><option v-for="r in ROLE_OPTIONS" :key="r.value" :value="r.value">{{ r.label }}</option></select>
      <select class="select" :value="filters.status" aria-label="Status" @change="set({ status: $event.target.value })"><option value="">All statuses</option><option v-for="s in USER_STATUSES" :key="s.value" :value="s.value">{{ s.label }}</option></select>
    </div>

    <SkeletonBlock v-if="list.loading.value" variant="table" :count="6" />
    <ErrorState v-else-if="list.error.value" class="card" :error="list.error.value" :retry="load" />
    <div v-else-if="!list.data.value?.items.length" class="card"><EmptyState icon="users" title="No users found" message="Adjust the filters or create a new user." /></div>
    <template v-else>
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>User</th><th>Role</th><th>Status</th><th class="hide-md">Joined</th><th class="actions">Actions</th></tr></thead>
          <tbody>
            <tr v-for="u in list.data.value.items" :key="u.id">
              <td><div class="row" style="--gap: 10px; flex-wrap: nowrap"><UserAvatar :user="u" /><div style="min-width: 0"><p class="strong small">{{ u.name }}</p><p class="xs muted truncate">{{ u.email }}</p></div></div></td>
              <td><span class="chip">{{ titleCase(roleOf(u)) }}</span></td>
              <td><StatusBadge kind="user" :status="u.status" /></td>
              <td class="hide-md small">{{ formatDate(u.created_at) }}</td>
              <td class="actions">
                <div v-if="roleOf(u) !== 'admin' && u.id !== auth.user?.id" class="row" style="--gap: 4px; justify-content: flex-end; flex-wrap: nowrap">
                  <AppButton size="sm" variant="ghost" icon="edit" icon-only aria-label="Edit" title="Edit" @click="openEdit(u)" />
                  <AppButton size="sm" :variant="u.status === 'active' ? 'danger-soft' : 'soft'" :icon="u.status === 'active' ? 'ban' : 'power'" :loading="busy.has(u.id)" @click="toggleStatus(u)">{{ u.status === 'active' ? 'Suspend' : 'Activate' }}</AppButton>
                  <AppButton size="sm" variant="ghost" icon="trash" icon-only aria-label="Delete" title="Delete" :disabled="busy.has(u.id)" @click="remove(u)" />
                </div>
                <span v-else class="xs muted">Protected</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar class="mt-3" :meta="list.data.value.meta" @change="goPage" />
    </template>

    <AppModal v-model:open="modalOpen" :title="isEdit ? 'Edit user' : 'Create user'" :persistent="submitting">
      <form id="user-form" class="stack" novalidate @submit.prevent="save">
        <div v-if="generalError" class="alert alert-danger"><AppIcon name="alert-circle" />{{ generalError }}</div>
        <div class="form-grid">
          <FormField v-model="fields.name" label="Name" required :error="errors.name" class="span-2" />
          <FormField v-model="fields.email" label="Email" type="email" required :error="errors.email" />
          <FormField v-model="fields.phone" label="Phone" :error="errors.phone" />
          <FormField v-model="fields.role" type="select" label="Role" :options="ROLE_OPTIONS" :error="errors.role" />
          <FormField v-model="fields.status" type="select" label="Status" :options="USER_STATUSES" :error="errors.status" />
          <FormField v-model="fields.password" type="password" :label="isEdit ? 'New password (optional)' : 'Password'" :required="!isEdit" autocomplete="new-password" :error="errors.password" class="span-2" :hint="isEdit ? 'Leave blank to keep the current password.' : 'At least 8 characters.'" />
        </div>
      </form>
      <template #footer>
        <AppButton variant="secondary" :disabled="submitting" @click="modalOpen = false">Cancel</AppButton>
        <AppButton type="submit" form="user-form" :loading="submitting">{{ isEdit ? 'Save changes' : 'Create user' }}</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.toolbar { display: flex; gap: 10px; flex-wrap: wrap; padding: 12px; }
.toolbar .select { width: 170px; }
@media (max-width: 900px) { .hide-md { display: none; } .toolbar .select { flex: 1; } }
</style>
