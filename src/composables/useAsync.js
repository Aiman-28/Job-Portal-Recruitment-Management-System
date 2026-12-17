import { ref, shallowRef } from 'vue'

/**
 * Wrap a loader so pages get loading / error / data state for free.
 * Keeps only the latest call's result (ignores stale responses).
 */
export function useAsync(loader, { immediate = false, initial = null } = {}) {
  const data = shallowRef(initial)
  const loading = ref(false)
  const error = shallowRef(null)
  let callId = 0

  async function run(...args) {
    const id = ++callId
    loading.value = true
    error.value = null
    try {
      const result = await loader(...args)
      if (id === callId) data.value = result
      return result
    } catch (e) {
      if (id === callId) error.value = e
      return undefined
    } finally {
      if (id === callId) loading.value = false
    }
  }

  if (immediate) run()
  return { data, loading, error, run }
}
