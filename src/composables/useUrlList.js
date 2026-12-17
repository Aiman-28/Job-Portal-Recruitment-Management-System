import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAsync } from './useAsync'
import { debounce } from './useDebounce'

/**
 * Paginated list whose filters live in the URL (?search=&status=&page=).
 * `keys` are the filter names to sync; `defaults` fill missing values.
 */
export function useUrlList(loader, { keys = [], defaults = {}, perPage = 15 } = {}) {
  const route = useRoute()
  const router = useRouter()
  const name = route.name
  const list = useAsync(loader)

  const filters = computed(() => Object.fromEntries(keys.map((k) => [k, String(route.query[k] ?? defaults[k] ?? '')])))
  const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
  const search = ref(String(route.query.search || ''))

  function load() { return list.run({ ...filters.value, search: route.query.search, page: page.value, per_page: perPage }) }

  function set(patch, { keepPage = false } = {}) {
    const q = { ...route.query, ...patch }
    if (!keepPage) delete q.page
    Object.keys(q).forEach((k) => { if (q[k] === '' || q[k] === undefined || q[k] === null || String(q[k]) === String(defaults[k] ?? '__none')) delete q[k] })
    router.push({ query: q })
  }
  function goPage(p) { set({ page: p }, { keepPage: true }) }

  watch(search, debounce(() => set({ search: search.value.trim() }), 350))
  watch(() => route.query, () => { if (route.name === name) load() }, { immediate: true })

  /** After deleting the last row of a page, step back one page. */
  function reloadAfterRemoval() {
    const d = list.data.value
    if (d && d.items.length <= 1 && d.meta.current_page > 1) goPage(d.meta.current_page - 1)
    else load()
  }

  return { list, filters, page, search, load, set, goPage, reloadAfterRemoval }
}
