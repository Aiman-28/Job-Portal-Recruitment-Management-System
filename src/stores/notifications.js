import { defineStore } from 'pinia'
import { notificationService } from '@/services/notificationService'
import { config } from '@/utils/config'

export const useNotificationStore = defineStore('notifications', {
  state: () => ({
    latest: [],
    unreadCount: 0,
    lastFetchedAt: null,
    _timer: null,
    _onVisibility: null,
  }),

  actions: {
    async refresh() {
      if (!config.features.notifications) return
      try {
        const { items, extra } = await notificationService.list({ page: 1, per_page: 8 })
        this.latest = items
        this.unreadCount = Number.isFinite(Number(extra?.unread_count))
          ? Number(extra.unread_count)
          : items.filter((n) => !n.read_at).length
        this.lastFetchedAt = new Date()
      } catch (e) {
        // Endpoint not available on this backend: stop polling instead of retrying forever.
        if (e?.status === 404 || e?.status === 405) this.stopPolling()
        /* other failures are silent; the 401 interceptor handles expired sessions */
      }
    },

    async markAsRead(notification) {
      if (notification.read_at) return
      const prev = notification.read_at
      notification.read_at = new Date().toISOString()
      this.unreadCount = Math.max(0, this.unreadCount - 1)
      const inLatest = this.latest.find((n) => n.id === notification.id)
      if (inLatest && inLatest !== notification) inLatest.read_at = notification.read_at
      try {
        await notificationService.markAsRead(notification.id)
      } catch (e) {
        notification.read_at = prev
        if (inLatest && inLatest !== notification) inLatest.read_at = prev
        this.unreadCount += 1
        throw e
      }
    },

    /** Poll periodically; pause while the tab is hidden, refresh when it returns. */
    startPolling() {
      this.stopPolling()
      if (!config.features.notifications) return
      this.refresh()
      this._timer = setInterval(() => {
        if (document.visibilityState === 'visible') this.refresh()
      }, config.notificationPollMs)
      this._onVisibility = () => { if (document.visibilityState === 'visible') this.refresh() }
      document.addEventListener('visibilitychange', this._onVisibility)
    },

    stopPolling() {
      if (this._timer) clearInterval(this._timer)
      if (this._onVisibility) document.removeEventListener('visibilitychange', this._onVisibility)
      this._timer = null
      this._onVisibility = null
    },

    reset() {
      this.stopPolling()
      this.latest = []
      this.unreadCount = 0
    },
  },
})
