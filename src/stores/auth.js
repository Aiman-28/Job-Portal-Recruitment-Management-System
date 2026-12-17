import { defineStore } from 'pinia'
import { authService } from '@/services/authService'
import { settingsService } from '@/services/settingsService'
import { tokenStorage } from '@/services/tokenStorage'
import { config } from '@/utils/config'
import { ROLE_HOME } from '@/utils/constants'

const USER_KEY = 'hirely.user'
const ROLE_IDS = { 1: 'admin', 2: 'employer', 3: 'candidate' }

/** Accept role as "Candidate", { slug|name }, role_name, or a numeric role_id. */
const KNOWN = ['candidate', 'employer', 'admin']
/** Map any role text to candidate | employer | admin ("Job Seeker" -> candidate, "Company"/"Recruiter" -> employer). */
function canonicalRole(v) {
  const t = String(v ?? '').trim().toLowerCase()
  if (!t) return ''
  if (KNOWN.includes(t)) return t
  if (/admin/.test(t)) return 'admin'
  if (/employer|company|recruit|hr|hiring/.test(t)) return 'employer'
  if (/candidate|seeker|applicant/.test(t)) return 'candidate'
  return ''
}

/** Accept role as "Candidate", { slug|name }, roles[], role_name, user_type… (numeric role_id only as last resort). */
export function normalizeUser(raw, hint = '') {
  if (!raw || typeof raw !== 'object') return null
  const sources = [raw.role, raw.role_name, raw.role_slug, raw.user_type, raw.account_type, raw.type,
    Array.isArray(raw.roles) ? (raw.roles[0]?.slug || raw.roles[0]?.name || raw.roles[0]) : null]
  let role = ''
  for (const s of sources) {
    role = canonicalRole(s && typeof s === 'object' ? (s.slug || s.name) : s)
    if (role) break
  }
  // The role chosen at sign-up beats a guessed numeric id.
  if (!role && hint) role = canonicalRole(hint)
  if (!role && raw.role_id != null) role = ROLE_IDS[raw.role_id] || ''
  // A generic "user" label is the weakest signal, so it is only used when nothing else matched.
  if (!role && sources.some((s) => String(s?.name ?? s).toLowerCase() === 'user')) role = 'candidate'
  return { ...raw, role }
}

const ROLE_HINT_KEY = (email) => `hirely.role.${String(email || '').toLowerCase()}`
function roleHint(email) { try { return localStorage.getItem(ROLE_HINT_KEY(email)) || '' } catch { return '' } }

/**
 * Return the plain token string. Handles Sanctum's { plainTextToken } object
 * and values that already start with "Bearer " (which would be sent twice).
 */
function cleanToken(value) {
  const v = value && typeof value === 'object'
    ? value.plainTextToken || value.plain_text_token || value.access_token || value.token
    : value
  if (typeof v !== 'string') return null
  return v.trim().replace(/^Bearer\s+/i, '').trim() || null
}

/** A "200 OK" reply that actually says the request failed. */
const isRefusal = (body) => [body?.success, body?.status].includes(false)

/** Explain a login reply without a token. Lists field names only, never their values. */
function noTokenMessage(body) {
  if (typeof body !== 'object' || !body) return 'The server did not answer with JSON. Check VITE_API_BASE_URL in the .env file.'
  if (isRefusal(body) && body.message) return body.message
  const describe = (obj, prefix) => Object.entries(obj || {})
    .filter(([k]) => !(prefix === '' && k === 'data'))
    .map(([k, v]) => `${prefix}${k}${v === null || v === '' ? ' (empty)' : ''}`)
  const fields = [...describe(body, ''), ...describe(body.data, 'data.')].join(', ')
  const said = body.message ? ` Server said: “${body.message}”.` : ''
  return `The server did not return an access token.${said} Fields received: ${fields || 'none'}.`
}

/** Login/register responses vary: { token, user }, { data: { token, user } }, { access_token, data: user }… */
function extract(body) {
  const holders = [body, body?.data, body?.authorization, body?.data?.authorization, body?.user, body?.data?.user]
  const keys = ['token', 'access_token', 'accessToken', 'plainTextToken', 'auth_token', 'authToken', 'api_token', 'bearer_token', 'jwt']
  const token = holders.flatMap((h) => keys.map((k) => cleanToken(h?.[k]))).find(Boolean)
    // With is_remember: true this API leaves token empty and sends remember_token instead.
    // (Only the response's own field: never the remember_token column inside the user record.)
    || [body, body?.data].map((h) => cleanToken(h?.remember_token)).find(Boolean)
    || null
  const candidates = [body?.user, body?.data?.user, body?.data, body]
  let user = candidates.find((c) => c && typeof c === 'object' && !Array.isArray(c) && 'email' in c) || null
  // Some APIs send the role beside the user object instead of inside it.
  const outerRole = body?.role || body?.data?.role
  if (user && !user.role && outerRole) user = { ...user, role: outerRole }
  return { token, user }
}

function readStoredUser() {
  try { return normalizeUser(JSON.parse(localStorage.getItem(USER_KEY) || 'null')) } catch { return null }
}
function storeUser(user) {
  try {
    if (!user) return localStorage.removeItem(USER_KEY)
    const { avatar_url: _blob, ...rest } = user // object URLs don't survive reloads
    localStorage.setItem(USER_KEY, JSON.stringify(rest))
  } catch { /* private mode */ }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    initialized: false,
    avatarBlocked: null, // URL the server refused (403) — shown as a hint in Settings
    signedInAt: 0, // used to explain a 401 that arrives right after a successful login
  }),

  getters: {
    isAuthenticated: (s) => !!s.user,
    role: (s) => s.user?.role || null,
    isCandidate: (s) => s.user?.role === 'candidate',
    isEmployer: (s) => s.user?.role === 'employer',
    isAdmin: (s) => s.user?.role === 'admin',
    // The agreed API has no email-verification endpoints, so every signed-in user counts as verified.
    isVerified: () => true,
    homeRoute: (s) => ROLE_HOME[s.user?.role] || { name: 'home' },
  },

  actions: {
    /** Restore the session on app start from the stored token + user (and /me if configured). */
    async init() {
      if (this.initialized) return
      try {
        const hasSession = config.authMode === 'cookie' || !!tokenStorage.get()
        if (hasSession) {
          this.user = readStoredUser()
          if (config.mePath) {
            const fresh = normalizeUser(await authService.me())
            if (fresh) this._setUser({ ...this.user, ...fresh })
          }
        }
        if (config.authMode === 'token' && !tokenStorage.get()) this.user = null
      } catch {
        this.clear()
      } finally {
        this.initialized = true
      }
      if (this.user) this.loadAvatar()
    },

    async refresh() {
      if (config.mePath) {
        const fresh = normalizeUser(await authService.me())
        if (fresh) this._setUser({ ...this.user, ...fresh })
      }
      return this.user
    },

    async login(credentials) {
      await this._applyAuthResponse(await authService.login(credentials))
      return this.user
    },

    /**
     * Create the account but do NOT sign in: the user logs in right after.
     * Any token the API returns here is discarded.
     */
    async register(payload) {
      const body = await authService.register(payload)
      const { user } = extract(body)
      // Remember which account type was chosen, in case the login response has no readable role.
      try { localStorage.setItem(ROLE_HINT_KEY(payload.email), payload.role) } catch { /* ignore */ }
      this.clear()
      return { email: user?.email || payload.email, message: body?.message || '' }
    },

    async _applyAuthResponse(body) {
      const { token, user } = extract(body)
      if (config.authMode === 'token') {
        if (!token) throw Object.assign(new Error(noTokenMessage(body)), { status: 0 })
        tokenStorage.set(token)
        this.signedInAt = Date.now()
        // Field names only (never the token itself) — helps debug a rejected token.
        if (import.meta.env.DEV) console.info('[Kaamyab] login response fields:', Object.keys(body || {}), Object.keys(body?.data || {}), 'token length:', token.length)
      }
      let u = normalizeUser(user, roleHint(user?.email))
      if (u && !u.role) {
        this.clear()
        throw Object.assign(new Error('Your account type (candidate or employer) could not be read from the server response. Please contact support.'), { status: 0, errors: {} })
      }
      if (!u && config.mePath) u = normalizeUser(await authService.me())
      if (!u) { this.clear(); throw Object.assign(new Error('The server did not return the user.'), { status: 0 }) }
      this._setUser(u)
      this.initialized = true
      this.loadAvatar()
    },

    /** GET api/v1/users/avatar — shown in the header and menus. */
    async loadAvatar() {
      try {
        const url = await settingsService.getAvatar()
        this.avatarBlocked = null
        if (this.user) this.user = { ...this.user, avatar_url: url }
      } catch (e) {
        this.avatarBlocked = e?.name === 'ImageBlockedError' ? e.url : null
        if (this.user) this.user = { ...this.user, avatar_url: null } // initials instead of a broken image
      }
    },

    setAvatar(url) {
      if (this.user) this.user = { ...this.user, avatar_url: url }
    },

    async logout() {
      try { await authService.logout() } catch { /* token may already be invalid */ }
      this.clear()
    },

    /** Wipe all client-side auth state (logout, 401, 419). */
    clear() {
      this.user = null
      this.signedInAt = 0
      tokenStorage.clear()
      storeUser(null)
    },

    setUser(user) {
      this._setUser(normalizeUser({ ...this.user, ...user }))
    },

    _setUser(user) {
      this.user = user
      storeUser(user)
    },
  },
})
