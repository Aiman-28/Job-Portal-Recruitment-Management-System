<script setup>
/** One boxed input on the sign-in / sign-up forms. */
import { computed, ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const model = defineModel({ type: String, default: '' })
const props = defineProps({
  label: { type: String, required: true },
  type: { type: String, default: 'text' },
  placeholder: String,
  autocomplete: String,
  error: { type: String, default: '' },
})
const emit = defineEmits(['input-change'])
const id = useId()
const reveal = ref(false)
const inputType = computed(() => (props.type === 'password' && reveal.value ? 'text' : props.type))
</script>

<template>
  <div class="cf" :class="{ bad: error }">
    <div class="line">
      <input
        :id="id" v-model="model" :type="inputType" :placeholder="placeholder || label" :aria-label="label" :autocomplete="autocomplete"
        :aria-invalid="!!error" :aria-describedby="error ? `${id}-err` : undefined" @input="emit('input-change')"
      />
      <button v-if="type === 'password'" type="button" class="eye" :aria-label="reveal ? 'Hide password' : 'Show password'" @click="reveal = !reveal">
        <AppIcon :name="reveal ? 'eye-off' : 'eye'" :size="17" />
      </button>
    </div>
    <p v-if="error" :id="`${id}-err`" class="err" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.line { display: flex; align-items: center; background: #fff; border: 1.5px solid #d8deea; border-radius: 8px; transition: border-color .2s, box-shadow .2s; }
.line:hover { border-color: #b4bed3; }
.line:focus-within { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, .18); }
.bad .line { border-color: var(--danger); }
input { flex: 1; min-width: 0; height: 46px; padding: 0 14px; border: 0; border-radius: 7px; background: none; font: inherit; color: var(--text); outline: none; box-shadow: none; }
input:focus-visible { box-shadow: none; }
input::placeholder { color: #8a91a6; }
/* Keep browser autofill white instead of its pale blue fill */
input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus { -webkit-box-shadow: 0 0 0 40px #fff inset; -webkit-text-fill-color: var(--text); }
.eye { flex: none; width: 36px; height: 36px; margin-right: 6px; border: 0; border-radius: 8px; background: none; color: #8a91a6; display: grid; place-items: center; cursor: pointer; }
.eye:hover { color: #2563eb; }
.err { margin-top: 4px; font-size: .78rem; font-weight: 600; color: var(--danger); }
</style>
