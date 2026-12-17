<script setup>
import { computed, reactive, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import SubNav from '@/components/employer/SubNav.vue'
import { useHiringStore } from '@/stores/hiring'
import { useToastStore } from '@/stores/toast'
import { INTERVIEW_TABS } from '@/utils/employerTabs'
import { addDays, dayKey, saveText, timeKey } from '@/utils/employer'
import { endOf, slotsFor, toIcs, weekday } from '@/utils/interviews'
import { formatDate } from '@/utils/format'

/** Weekly hours, date exceptions and scheduling window, with a week calendar beside them. */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hiring = useHiringStore()
const toast = useToastStore()
const av = computed(() => hiring.availability)
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone

function addSlot(list) {
  const last = list[list.length - 1]
  if (!last) list.push({ from: '09:00', to: '17:00' })
  else if (last.to < '23:00') list.push({ from: last.to, to: `${String(Number(last.to.slice(0, 2)) + 1).padStart(2, '0')}:${last.to.slice(3)}` })
  else return toast.info('There is no room left in this day.')
  hiring.save()
}
function removeSlot(list, index) { list.splice(index, 1); hiring.save() }
function setTime(slot, key, event) {
  const value = event.target.value
  const next = { ...slot, [key]: value }
  if (!value || next.from >= next.to) {
    event.target.value = slot[key]
    return toast.warning('The end time must be after the start time.')
  }
  slot[key] = value
  hiring.save()
}
function setNumber(key, event, min, max) {
  const n = Math.round(Number(event.target.value))
  if (event.target.value !== '' && n >= min && n <= max) { av.value[key] = n; hiring.save() }
  event.target.value = av.value[key]
}

/* ---------- exceptions ---------- */
const exception = reactive({ date: '', unavailable: false, from: '09:00', to: '17:00' })
const today = dayKey(new Date())
function addException() {
  if (!exception.date) return toast.warning('Select a date first.')
  if (!exception.unavailable && exception.from >= exception.to) return toast.warning('The end time must be after the start time.')
  const entry = { date: exception.date, slots: exception.unavailable ? [] : [{ from: exception.from, to: exception.to }] }
  av.value.exceptions = [...av.value.exceptions.filter((e) => e.date !== entry.date), entry].sort((a, b) => a.date.localeCompare(b.date))
  hiring.save()
  exception.date = ''
}
function removeException(date) { av.value.exceptions = av.value.exceptions.filter((e) => e.date !== date); hiring.save() }

/* ---------- week calendar ---------- */
const offset = ref(0)
const monday = computed(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return addDays(d, offset.value * 7 - weekday(d)) })
const week = computed(() => DAYS.map((name, n) => {
  const date = addDays(monday.value, n)
  const key = dayKey(date)
  return {
    name, date, key, today: key === today,
    slots: slotsFor(av.value, date),
    booked: hiring.interviews.filter((i) => ['pending', 'confirmed'].includes(i.status) && dayKey(i.start) === key),
  }
}))
const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
/** Visible hours: 08:00–18:00, stretched to fit anything earlier or later. */
const range = computed(() => {
  let from = 8 * 60
  let to = 18 * 60
  week.value.forEach((d) => {
    d.slots.forEach((s) => { from = Math.min(from, minutes(s.from)); to = Math.max(to, minutes(s.to)) })
    d.booked.forEach((i) => { const at = minutes(timeKey(i.start)); from = Math.min(from, at); to = Math.max(to, Math.min(1440, at + i.duration)) })
  })
  return { from: Math.floor(from / 60) * 60, to: Math.ceil(to / 60) * 60 }
})
const hours = computed(() => Array.from({ length: (range.value.to - range.value.from) / 60 }, (_, n) => range.value.from / 60 + n))
const box = (start, length) => ({ top: `${(start - range.value.from) * 0.8}px`, height: `${Math.max(14, length * 0.8)}px` })
function exportAll() {
  const list = hiring.interviews.filter((i) => ['pending', 'confirmed'].includes(i.status))
  if (!list.length) return toast.info('There are no scheduled interviews to export.')
  saveText('hirely-interviews.ics', toIcs(list), 'text/calendar')
}
</script>

<template>
  <div>
    <SubNav title="Interviews" :tabs="INTERVIEW_TABS" />
    <div class="cols">
      <div class="stack" style="--gap: 16px">
        <section class="card card-body">
          <h3>Your calendar</h3>
          <p class="small muted mt-1">Download scheduled interviews and import the file into Google Calendar or Outlook.</p>
          <AppButton class="mt-2" variant="secondary" icon="download" @click="exportAll">Download calendar file</AppButton>
        </section>

        <section class="card card-body">
          <h3>Regular availability</h3>
          <p class="small muted mt-1">Add times when you are typically available.</p>
          <ul class="days">
            <li v-for="(name, d) in DAYS" :key="name">
              <span class="strong dayname">{{ name }}</span>
              <div class="grow">
                <p v-if="!av.regular[d].length" class="small muted">Unavailable</p>
                <div v-for="(s, n) in av.regular[d]" :key="n" class="slot">
                  <input type="time" class="input" :value="s.from" :aria-label="`${name} start`" @change="setTime(s, 'from', $event)" />
                  <span>–</span>
                  <input type="time" class="input" :value="s.to" :aria-label="`${name} end`" @change="setTime(s, 'to', $event)" />
                  <button type="button" class="btn btn-ghost btn-icon btn-sm" :aria-label="`Remove ${name} time`" @click="removeSlot(av.regular[d], n)"><AppIcon name="x" :size="15" /></button>
                </div>
              </div>
              <button type="button" class="plus" :aria-label="`Add time on ${name}`" @click="addSlot(av.regular[d])"><AppIcon name="plus" :size="15" /></button>
            </li>
          </ul>
        </section>

        <section class="card card-body">
          <h3>Availability exceptions</h3>
          <p class="small muted mt-1">Set different hours for a specific date. This replaces your regular hours on that date.</p>
          <div class="row mt-2" style="--gap: 8px">
            <input v-model="exception.date" type="date" class="input" style="width: auto" :min="today" aria-label="Exception date" />
            <label class="checkbox"><input v-model="exception.unavailable" type="checkbox" />Unavailable</label>
          </div>
          <div v-if="!exception.unavailable" class="slot mt-2">
            <input v-model="exception.from" type="time" class="input" aria-label="Exception start" /><span>–</span><input v-model="exception.to" type="time" class="input" aria-label="Exception end" />
          </div>
          <AppButton class="mt-2" size="sm" variant="secondary" @click="addException">Add exception</AppButton>
          <ul v-if="av.exceptions.length" class="exc">
            <li v-for="e in av.exceptions" :key="e.date" class="row-between small">
              <span><strong>{{ formatDate(`${e.date}T00:00`) }}</strong> · {{ e.slots.length ? e.slots.map((s) => `${s.from}–${s.to}`).join(', ') : 'Unavailable' }}</span>
              <button type="button" class="btn btn-ghost btn-icon btn-sm" :aria-label="`Remove exception ${e.date}`" @click="removeException(e.date)"><AppIcon name="trash" :size="15" /></button>
            </li>
          </ul>
        </section>

        <section class="card card-body">
          <h3>Scheduling window</h3>
          <div class="form-grid mt-2">
            <label class="field"><span class="field-label">Book up to (days ahead)</span><input type="number" class="input" min="1" max="365" :value="av.advanceDays" @change="setNumber('advanceDays', $event, 1, 365)" /></label>
            <label class="field"><span class="field-label">Notice needed (hours)</span><input type="number" class="input" min="0" max="720" :value="av.noticeHours" @change="setNumber('noticeHours', $event, 0, 720)" /></label>
          </div>
          <p class="small muted mt-2">Time zone: <strong>{{ zone }}</strong> (from this device)</p>
        </section>
        <p class="xs muted">Changes are saved automatically in this browser. You are warned when an interview falls outside these settings.</p>
      </div>

      <section class="card cal-card">
        <div class="card-header">
          <div class="row" style="--gap: 6px">
            <button type="button" class="btn btn-secondary btn-icon btn-sm" aria-label="Previous week" @click="offset--"><AppIcon name="chevron-left" :size="16" /></button>
            <button type="button" class="btn btn-secondary btn-icon btn-sm" aria-label="Next week" @click="offset++"><AppIcon name="chevron-right" :size="16" /></button>
            <AppButton v-if="offset" size="sm" variant="ghost" @click="offset = 0">Today</AppButton>
            <strong>{{ formatDate(week[0].date) }} – {{ formatDate(week[6].date) }}</strong>
          </div>
          <div class="legend xs"><span><i class="free" />Available</span><span><i class="taken" />Booked</span></div>
        </div>
        <div class="cal-scroll">
          <div class="cal">
            <div class="head"><span /><span v-for="d in week" :key="d.key" class="dh" :class="{ today: d.today }">{{ d.name }}<b>{{ d.date.getDate() }}</b></span></div>
            <div class="body">
              <div class="hrs"><span v-for="h in hours" :key="h">{{ String(h).padStart(2, '0') }}</span></div>
              <div v-for="d in week" :key="d.key" class="col" :style="{ height: `${hours.length * 48}px` }">
                <span v-for="(s, n) in d.slots" :key="`s${n}`" class="blk free" :style="box(minutes(s.from), minutes(s.to) - minutes(s.from))" :title="`Available ${s.from}–${s.to}`" />
                <RouterLink v-for="i in d.booked" :key="i.id" :to="{ name: 'employer.interviews', query: { tab: endOf(i) < new Date() ? 'action' : i.status === 'confirmed' ? 'upcoming' : 'pending' } }" class="blk taken" :style="box(minutes(timeKey(i.start)), i.duration)" :title="`${i.candidateName} · ${timeKey(i.start)}`">{{ timeKey(i.start) }} {{ i.candidateName }}</RouterLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: 420px minmax(0, 1fr); gap: 20px; align-items: start; }
.days, .exc { list-style: none; margin: 10px 0 0; padding: 0; }
.days li { display: flex; gap: 10px; align-items: flex-start; padding: 9px 0; border-top: 1px solid var(--border); }
.dayname { width: 36px; padding-top: 3px; }
.days p { padding-top: 3px; }
.slot { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
.slot .input { height: 34px; flex: 1; min-width: 0; max-width: 140px; padding: 0 8px; }
.slot .btn { flex: none; padding: 0; }
.days .grow { min-width: 0; }
@media (max-width: 520px) {
  .slot { gap: 4px; }
  .slot .input { padding: 0 4px; font-size: 14px; }
  .slot .input::-webkit-calendar-picker-indicator { display: none; }
}
.plus { width: 26px; height: 26px; border-radius: 50%; border: 0; background: var(--primary); color: #fff; display: grid; place-items: center; cursor: pointer; flex: none; }
.exc li { padding: 6px 0; border-top: 1px solid var(--border); }
.cal-card { overflow: hidden; position: sticky; top: calc(var(--topbar) + 16px); }
.legend { display: flex; gap: 14px; }
.legend i { display: inline-block; width: 14px; height: 10px; border-radius: 3px; margin-right: 5px; }
i.free, .blk.free { background: var(--primary-100); }
i.taken, .blk.taken { background: var(--primary); }
.cal-scroll { overflow: auto; max-height: 70vh; }
.cal { min-width: 560px; }
.head, .body { display: grid; grid-template-columns: 40px repeat(7, 1fr); }
.head { position: sticky; top: 0; background: var(--surface); z-index: 2; border-bottom: 1px solid var(--border); }
.dh { display: flex; flex-direction: column; align-items: center; padding: 8px 0; font-size: .72rem; text-transform: uppercase; color: var(--text-3); }
.dh b { font-size: 1rem; color: var(--text); width: 28px; height: 28px; line-height: 28px; text-align: center; border-radius: 50%; }
.dh.today b { background: #a3123a; color: #fff; }
.hrs { display: flex; flex-direction: column; }
.hrs span { height: 48px; font-size: .68rem; color: var(--text-3); text-align: right; padding-right: 6px; }
.col { position: relative; border-left: 1px solid var(--border); background: repeating-linear-gradient(to bottom, transparent 0 47px, var(--border) 47px 48px); }
.blk { position: absolute; left: 2px; right: 2px; border-radius: 5px; }
.blk.taken { color: #fff; font-size: .68rem; padding: 1px 5px; overflow: hidden; line-height: 1.3; z-index: 1; text-decoration: none; }
@media (max-width: 1100px) { .cols { grid-template-columns: minmax(0, 1fr); } .cal-card { position: static; } }
</style>
