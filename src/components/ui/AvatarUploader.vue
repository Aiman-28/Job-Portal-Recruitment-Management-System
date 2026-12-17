<script setup>
import { ref } from 'vue'
import AppIcon from './AppIcon.vue'
import UserAvatar from './UserAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { settingsService } from '@/services/settingsService'
import { validateFile } from '@/utils/files'
import { AVATAR_RULES } from '@/utils/constants'

/**
 * Click (or drop an image on) the avatar to upload: POST api/v1/users/avatar.
 * Shows a progress ring and updates the header immediately.
 */
const props = defineProps({ size: { type: Number, default: 104 } })
const emit = defineEmits(['uploaded'])
const auth = useAuthStore()
const toast = useToastStore()
const input = ref(null)
const uploading = ref(false)
const progress = ref(0)
const dragging = ref(false)
const error = ref('')

function pick() { if (!uploading.value) input.value?.click() }

async function upload(file) {
  error.value = validateFile(file, AVATAR_RULES, 'Photo') || ''
  if (error.value) return toast.error(error.value, 'Invalid image')
  const preview = URL.createObjectURL(file)
  const before = auth.user?.avatar_url || null
  auth.setAvatar(preview) // show it right away
  uploading.value = true
  progress.value = 0
  try {
    const url = await settingsService.uploadAvatar(file, (e) => { if (e.total) progress.value = Math.round((e.loaded / e.total) * 100) })
    // Keep the local preview if the server's URL can't be displayed (e.g. storage 403).
    if (url) auth.setAvatar(url)
    auth.avatarBlocked = url ? null : auth.avatarBlocked
    toast.success('Profile photo updated.')
    emit('uploaded')
  } catch (e) {
    auth.setAvatar(before)
    error.value = e.errors?.avatar || e.message
    toast.error(error.value, 'Upload failed')
  } finally {
    uploading.value = false
    if (input.value) input.value.value = ''
  }
}
function onDrop(e) {
  dragging.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) upload(f)
}
const R = 46
const C = 2 * Math.PI * R
</script>

<template>
  <div class="au">
    <button
      type="button" class="ring" :class="{ dragging, busy: uploading }" :style="{ width: `${props.size}px`, height: `${props.size}px` }"
      :aria-label="uploading ? 'Uploading photo' : 'Change profile photo'" :disabled="uploading"
      @click="pick" @dragover.prevent="dragging = true" @dragleave.prevent="dragging = false" @drop.prevent="onDrop"
    >
      <UserAvatar :user="auth.user" size="xl" class="pic" />
      <span class="overlay"><AppIcon name="camera" :size="22" /><span>{{ auth.user?.avatar_url ? 'Change' : 'Upload' }}</span></span>
      <svg v-if="uploading" class="progress" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" :r="R" class="track" />
        <circle cx="50" cy="50" :r="R" class="bar" :stroke-dasharray="C" :stroke-dashoffset="C - (C * progress) / 100" />
      </svg>
      <span class="badge-cam"><AppIcon name="camera" :size="14" /></span>
    </button>
    <input ref="input" type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" @change="upload($event.target.files[0])" />
    <p class="xs muted hint">{{ uploading ? `Uploading… ${progress}%` : 'Click or drop a photo · JPG, PNG, WebP · max 2 MB' }}</p>
  </div>
</template>

<style scoped>
.au { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.ring { position: relative; border: 0; padding: 4px; border-radius: 50%; cursor: pointer; background: conic-gradient(from 180deg, #2563eb, #6366f1, #7c3aed, #2563eb); transition: transform .3s var(--ease-spring), box-shadow .3s; box-shadow: 0 14px 30px -14px rgba(37, 99, 235, .7); }
.ring:hover:not(:disabled), .ring.dragging { transform: scale(1.05); }
.ring.dragging { box-shadow: 0 0 0 6px rgba(37, 99, 235, .2); }
.ring:disabled { cursor: progress; }
.pic { width: 100% !important; height: 100% !important; font-size: 1.8rem; border: 4px solid #fff; }
.overlay { position: absolute; inset: 8px; border-radius: 50%; background: rgba(17, 24, 39, .55); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: .75rem; font-weight: 600; opacity: 0; transition: opacity .25s; }
.ring:hover:not(:disabled) .overlay, .ring:focus-visible .overlay, .ring.dragging .overlay { opacity: 1; }
.badge-cam { position: absolute; right: 2px; bottom: 6px; width: 30px; height: 30px; border-radius: 50%; background: var(--grad-primary); color: #fff; display: grid; place-items: center; border: 3px solid #fff; transition: transform .3s var(--ease-spring); }
.ring:hover .badge-cam { transform: rotate(-12deg) scale(1.1); }
.progress { position: absolute; inset: -4px; width: calc(100% + 8px); height: calc(100% + 8px); transform: rotate(-90deg); }
.progress circle { fill: none; stroke-width: 5; }
.track { stroke: rgba(255, 255, 255, .5); }
.bar { stroke: #22c55e; stroke-linecap: round; transition: stroke-dashoffset .2s; }
.hint { text-align: center; }
</style>
