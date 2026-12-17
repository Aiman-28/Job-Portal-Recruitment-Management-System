import { defineStore } from 'pinia'
import { isSafeInternalPath } from '@/utils/redirect'

const KEY = 'hirely.intended'
const TTL_MS = 24 * 60 * 60 * 1000 // keep an intent for 24 h (covers sign-up -> verify email -> login)

function read() {
  try {
    const raw = sessionStorage.getItem(KEY) || localStorage.getItem(KEY)
    if (!raw) return null
    const v = JSON.parse(raw)
    if (!v || Date.now() - v.createdAt > TTL_MS || !isSafeInternalPath(v.path)) return null
    return v
  } catch {
    return null
  }
}

/**
 * Remembers what a guest was trying to do (save / apply) and where,
 * so the action can resume after login, registration or email verification.
 * Stored in localStorage too, because verification links often open a new tab.
 */
export const useIntendedStore = defineStore('intended', {
  state: () => ({ intent: read() }),
  actions: {
    remember({ path, action = null, jobId = null, jobTitle = '' }) {
      if (!isSafeInternalPath(path)) return
      this.intent = { path, action, jobId, jobTitle, createdAt: Date.now() }
      const raw = JSON.stringify(this.intent)
      try { sessionStorage.setItem(KEY, raw); localStorage.setItem(KEY, raw) } catch { /* noop */ }
    },
    clear() {
      this.intent = null
      try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY) } catch { /* noop */ }
    },
    reload() {
      this.intent = read()
    },
  },
})
