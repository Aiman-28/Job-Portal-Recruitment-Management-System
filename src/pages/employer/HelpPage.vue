<script setup>
import PageHeader from '@/components/ui/PageHeader.vue'

const TOPICS = [
  { q: 'How do I post a job?', a: 'Create your company profile first, then choose “Create new → Job post”. A new job appears publicly after an admin approves it.' },
  { q: 'Where are my applicants?', a: 'Candidates lists everyone who applied. You can also open one job to see its applicants or use the drag-and-drop hiring board.' },
  { q: 'How do I schedule an interview?', a: 'Use the calendar button next to a candidate, or “Create new → Interview”. Then press “Email invite” so the candidate receives the details.' },
  { q: 'Why can the candidate not see my interview in Kaamyab?', a: 'The server has no interviews API yet. Interviews, availability, hiring events, tags and automations are saved in this browser only. They are not shared with other devices, and clearing the browser data removes them.' },
  { q: 'Why can I not pause a job?', a: 'Pausing and reopening need a server endpoint that does not exist yet. You can close or delete a job.' },
]
</script>

<template>
  <div>
    <PageHeader title="Help" subtitle="Quick answers about the employer workspace." />
    <div class="stack" style="--gap: 10px">
      <details v-for="t in TOPICS" :key="t.q" class="card">
        <summary>{{ t.q }}</summary>
        <p class="small muted">{{ t.a }}</p>
      </details>
    </div>
  </div>
</template>

<style scoped>
summary { padding: 14px 18px; font-weight: 600; cursor: pointer; }
details p { padding: 0 18px 16px; }
</style>
