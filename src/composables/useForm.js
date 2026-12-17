import { reactive, ref } from 'vue'
import { useToastStore } from '@/stores/toast'

/**
 * Form state with backend validation support.
 *  - `errors` holds field messages (422 from Laravel) shown beside inputs.
 *  - `submitting` disables submit buttons to prevent double submits.
 *  - `generalError` holds a non-field error for an inline banner.
 */
export function useForm(initial = {}) {
  const fields = reactive(structuredClone(initial))
  const errors = ref({})
  const generalError = ref('')
  const submitting = ref(false)
  const toast = useToastStore()

  function setErrors(map) { errors.value = { ...map } }
  function clearError(field) {
    if (errors.value[field]) {
      const next = { ...errors.value }
      delete next[field]
      errors.value = next
    }
  }
  function reset(values = initial) {
    Object.keys(fields).forEach((k) => delete fields[k])
    Object.assign(fields, structuredClone(values))
    errors.value = {}
    generalError.value = ''
  }
  function fill(values = {}) {
    Object.keys(fields).forEach((k) => { if (k in values && values[k] !== undefined) fields[k] = values[k] ?? '' })
  }

  /**
   * Run `action` (an async fn). Returns its result or `undefined` when it failed.
   * Options: { success: 'message', toastErrors: true, validate: () => errorsMap }
   */
  async function submit(action, opts = {}) {
    if (submitting.value) return undefined
    generalError.value = ''
    if (opts.validate) {
      const clientErrors = opts.validate(fields) || {}
      if (Object.keys(clientErrors).length) {
        errors.value = clientErrors
        return undefined
      }
    }
    errors.value = {}
    submitting.value = true
    try {
      const result = await action(fields)
      if (opts.success) toast.success(opts.success)
      return result ?? true
    } catch (e) {
      if (e?.status === 422) {
        errors.value = e.errors || {}
        // Errors for fields this form does not show would otherwise be invisible.
        const keys = Object.keys(errors.value)
        const unmatched = keys.filter((k) => !(k.split('.')[0] in fields)).map((k) => errors.value[k])
        generalError.value = unmatched.join(' ') || (keys.length ? '' : e.message)
        if (opts.toastErrors !== false) toast.error(generalError.value || 'Please correct the highlighted fields.')
      } else if (e?.status === 401 || e?.status === 419) {
        // Redirect is handled globally; still show the message inline (e.g. wrong password).
        generalError.value = e.message
      } else {
        generalError.value = e?.message || 'Something went wrong.'
        if (opts.toastErrors !== false) toast.error(generalError.value)
      }
      if (opts.onError) opts.onError(e)
      return undefined
    } finally {
      submitting.value = false
    }
  }

  return { fields, errors, generalError, submitting, submit, setErrors, clearError, reset, fill }
}
