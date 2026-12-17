const KEY = 'hirely.token'

/** Only used in VITE_AUTH_MODE=token. Cookie mode keeps no token in JS. */
export const tokenStorage = {
  get: () => { try { return localStorage.getItem(KEY) } catch { return null } },
  set: (t) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY) } catch { /* private mode */ } },
  clear: () => { try { localStorage.removeItem(KEY) } catch { /* noop */ } },
}
