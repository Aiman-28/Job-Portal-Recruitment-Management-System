/**
 * Categories can arrive as { id, name }, { category_id, category_name }, { title }, a plain string, …
 * Normalise to { id, name }. Every category is shown (no "is_active" filtering — the API decides).
 */
export function normalizeCategory(c) {
  if (c == null) return null
  if (typeof c === 'string' || typeof c === 'number') return { id: c, name: String(c) }
  const id = c.id ?? c.category_id ?? c.job_category_id ?? c.value ?? c.uuid
    ?? Object.entries(c).find(([k, v]) => /(^|_)id$/.test(k) && (typeof v === 'number' || typeof v === 'string'))?.[1]
  const name = c.name ?? c.category_name ?? c.job_category_name ?? c.title ?? c.label ?? (typeof c.category === 'string' ? c.category : null)
    ?? Object.entries(c).find(([k, v]) => /name|title/i.test(k) && typeof v === 'string' && v.trim())?.[1]
  if (id == null || !name) return null
  return { ...c, id, name: String(name) }
}
export const normalizeCategories = (list) => {
  const seen = new Set()
  return (list || []).map(normalizeCategory).filter((c) => c && !seen.has(String(c.id)) && seen.add(String(c.id)))
}
