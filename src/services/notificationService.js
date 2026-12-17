import http, { cleanParams, page } from './http'

/** In-app notifications (Laravel database notifications). */
export const notificationService = {
  /** Returns { items, meta, extra } — extra.unread_count is used when the API provides it. */
  async list(params = {}) {
    return page(await http.get('/notifications', { params: cleanParams(params) }))
  },
  markAsRead(id) {
    return http.patch(`/notifications/${id}/read`)
  },
}
