import http, { ensureCsrfCookie, one } from './http'
import { config } from '@/utils/config'

/** AUTH — api/v1/auth/*, api/v1/forgetpassword */
export const authService = {
  /** POST api/v1/auth/login sends { email, password, is_remember: true|false } */
  async login({ email, password, is_remember }) {
    await ensureCsrfCookie(true)
    const res = await http.post('/auth/login', { email, password, is_remember: !!is_remember }, { skipAuthRedirect: true })
    return res.data
  },
  async register(payload) {
    await ensureCsrfCookie(true)
    const res = await http.post('/auth/register', payload, { skipAuthRedirect: true })
    return res.data
  },
  logout() {
    return http.post('/auth/logout', null, { skipAuthRedirect: true })
  },
  /** Optional: only used when VITE_AUTH_ME_PATH is configured. */
  async me() {
    if (!config.mePath) return null
    return one(await http.get(config.mePath, { skipAuthRedirect: true }))
  },
  async forgotPassword(email) {
    return (await http.post('/forgetpassword', { email })).data
  },
  /** POST api/v1/forgetpassword/{token} */
  async resetPassword(token, { email, password, password_confirmation }) {
    return (await http.post(`/forgetpassword/${encodeURIComponent(token)}`, { email, password, password_confirmation })).data
  },
}
