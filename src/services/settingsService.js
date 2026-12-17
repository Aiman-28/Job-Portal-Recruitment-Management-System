import http, { toFormData } from './http'
import { fetchImage, pickUrl, resolveUsableImage } from './media'

/** SETTINGS — avatar and password for any signed-in user. */
export const settingsService = {
  /** GET api/v1/users/avatar -> image URL or null */
  getAvatar() {
    return fetchImage('/users/avatar')
  },
  /** POST api/v1/users/avatar (multipart: avatar) -> new URL if the API returns one */
  async uploadAvatar(file, onUploadProgress) {
    const res = await http.post('/users/avatar', toFormData({ avatar: file }), { onUploadProgress })
    const url = pickUrl(res.data)
    if (!url) return null
    try { return await resolveUsableImage(url) } catch { return null }
  },
  /** DELETE api/v1/users/avatar/remove */
  removeAvatar() {
    return http.delete('/users/avatar/remove')
  },
  /** POST api/v1/change-password — exactly { old_password, new_password } */
  changePassword(oldPassword, newPassword) {
    return http.post('/change-password', { old_password: oldPassword, new_password: newPassword })
  },
}
