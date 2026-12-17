<script setup>
import { reactive, watch } from 'vue'
import FormField from '@/components/ui/FormField.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { JOB_TYPES, POSTED_WITHIN } from '@/utils/constants'
import { config } from '@/utils/config'

/** Sidebar filters. Emits the full filter object; the page writes it to the URL. */
const props = defineProps({
  modelValue: { type: Object, required: true },
  categories: { type: Array, default: () => [] },
})
const emit = defineEmits(['apply', 'reset'])
const local = reactive({ ...props.modelValue })
watch(() => props.modelValue, (v) => Object.assign(local, v), { deep: true })

const salaryError = () => {
  const a = Number(local.salary_min)
  const b = Number(local.salary_max)
  return local.salary_min !== '' && local.salary_max !== '' && a > b ? 'Minimum cannot exceed maximum.' : ''
}
function apply() { if (!salaryError()) emit('apply', { ...local }) }
function quick(key, value) { local[key] = value; apply() }
</script>

<template>
  <form class="card card-body stack filters" @submit.prevent="apply">
    <div class="row-between"><h3>Filters</h3><button type="button" class="link-btn" @click="emit('reset')">Clear all</button></div>
    <FormField v-model="local.title" label="Job title contains" placeholder="e.g. Laravel developer" />
    <FormField v-model="local.category" type="select" label="Category" empty-option="All categories" :options="categories.map((c) => ({ value: String(c.id), label: c.name }))" @input-change="apply" />
    <FormField v-model="local.job_type" type="select" label="Job type" empty-option="Any type" :options="JOB_TYPES" @input-change="apply" />
    <div class="field">
      <span class="field-label">Monthly salary ({{ config.currency }})</span>
      <div class="row" style="--gap: 8px; flex-wrap: nowrap">
        <input v-model="local.salary_min" class="input" type="number" min="0" step="1000" placeholder="Min" aria-label="Minimum salary" />
        <span class="muted">–</span>
        <input v-model="local.salary_max" class="input" type="number" min="0" step="1000" placeholder="Max" aria-label="Maximum salary" />
      </div>
      <p v-if="salaryError()" class="field-error">{{ salaryError() }}</p>
    </div>
    <div class="field">
      <span class="field-label">Date posted</span>
      <label class="checkbox"><input type="radio" name="posted" :checked="!local.posted_within" @change="quick('posted_within', '')" />Any time</label>
      <label v-for="p in POSTED_WITHIN" :key="p.value" class="checkbox"><input type="radio" name="posted" :checked="local.posted_within === p.value" @change="quick('posted_within', p.value)" />{{ p.label }}</label>
    </div>
    <AppButton type="submit" block icon="filter">Apply filters</AppButton>
  </form>
</template>

<style scoped>
.filters { --gap: 18px; }
.link-btn { border: 0; background: none; color: var(--primary); font-weight: 600; cursor: pointer; font-size: .85rem; }
</style>
