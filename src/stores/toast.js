import { defineStore } from 'pinia'

let seq = 0

export const useToastStore = defineStore('toast', {
  state: () => ({ items: [] }),
  actions: {
    push({ type = 'info', title = '', message = '', timeout = 4500 }) {
      const id = ++seq
      this.items.push({ id, type, title, message })
      if (timeout) setTimeout(() => this.dismiss(id), timeout)
      return id
    },
    success(message, title = 'Done') { return this.push({ type: 'success', title, message }) },
    error(message, title = 'Something went wrong') { return this.push({ type: 'error', title, message, timeout: 7000 }) },
    info(message, title = '') { return this.push({ type: 'info', title, message, timeout: 6500 }) },
    warning(message, title = '') { return this.push({ type: 'warning', title, message, timeout: 7000 }) },
    dismiss(id) { this.items = this.items.filter((t) => t.id !== id) },
  },
})
