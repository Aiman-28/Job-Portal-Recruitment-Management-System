import { defineStore } from 'pinia'
import { useAuthStore } from './auth'

/**
 * Interviews, availability, hiring events, job tags and automation switches.
 * The backend has no API for these yet, so they are saved in THIS browser, separately for
 * each employer account. When the endpoints exist, only this store needs to change.
 */
const KEY = (owner) => `hirely.hiring.v1.${owner}`
const blank = () => ({
  interviews: [],
  availability: { regular: [[], [], [], [], [], [], []], exceptions: [], advanceDays: 14, noticeHours: 24 },
  events: [],
  tags: [],
  jobTags: {},
  automations: { reviewOnOpen: false, stageOnSchedule: true },
})
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

function read(owner) {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY(owner)) || 'null')
    if (!saved || typeof saved !== 'object') return blank()
    const base = blank()
    return {
      ...base,
      ...saved,
      availability: { ...base.availability, ...saved.availability },
      automations: { ...base.automations, ...saved.automations },
    }
  } catch { return blank() }
}

export const useHiringStore = defineStore('hiring', {
  state: () => ({ owner: '', saveFailed: false, ...blank() }),
  actions: {
    /** Load the signed-in employer's data (called by the employer layout). */
    open(force = false) {
      const user = useAuthStore().user
      const owner = String(user?.id ?? user?.email ?? '')
      if (!force && owner === this.owner) return
      const data = owner ? read(owner) : blank()
      this.$patch((state) => Object.assign(state, data, { owner, saveFailed: false }))
    },
    storageKey() { return KEY(this.owner) },
    save() {
      if (!this.owner) return
      const { interviews, availability, events, tags, jobTags, automations } = this
      try {
        localStorage.setItem(KEY(this.owner), JSON.stringify({ interviews, availability, events, tags, jobTags, automations }))
        this.saveFailed = false
      } catch { this.saveFailed = true }
    },

    /* ---------- interviews ---------- */
    saveInterview(interview) {
      const record = { ...interview, id: interview.id || newId() }
      const at = this.interviews.findIndex((i) => i.id === record.id)
      if (at >= 0) this.interviews.splice(at, 1, record)
      else this.interviews.push(record)
      this.save()
      return record
    },
    setInterviewStatus(id, status) {
      const found = this.interviews.find((i) => i.id === id)
      if (found) { found.status = status; this.save() }
    },
    removeInterview(id) {
      this.interviews = this.interviews.filter((i) => i.id !== id)
      this.save()
    },

    /* ---------- hiring events ---------- */
    saveEvent(event) {
      const nextNumber = this.events.reduce((n, e) => Math.max(n, e.number || 0), 0) + 1
      const record = { ...event, id: event.id || newId(), number: event.number || nextNumber }
      const at = this.events.findIndex((e) => e.id === record.id)
      if (at >= 0) this.events.splice(at, 1, record)
      else this.events.push(record)
      this.save()
      return record
    },
    removeEvent(id) {
      this.events = this.events.filter((e) => e.id !== id)
      this.save()
    },

    /* ---------- job tags ---------- */
    addTag(name) {
      const clean = String(name || '').trim().slice(0, 30)
      if (!clean) return ''
      const existing = this.tags.find((t) => t.toLowerCase() === clean.toLowerCase())
      if (existing) return existing
      this.tags.push(clean)
      this.save()
      return clean
    },
    removeTag(name) {
      this.tags = this.tags.filter((t) => t !== name)
      Object.keys(this.jobTags).forEach((id) => {
        this.jobTags[id] = this.jobTags[id].filter((t) => t !== name)
        if (!this.jobTags[id].length) delete this.jobTags[id]
      })
      this.save()
    },
    setJobTags(jobId, tags) {
      if (tags.length) this.jobTags[jobId] = [...tags]
      else delete this.jobTags[jobId]
      this.save()
    },
  },
})
