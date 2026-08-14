<template>
  <header class="topbar">
    <div>
      <h1>Media library</h1>
      <div class="topbar__meta">{{ items.length }} uploaded image{{ items.length === 1 ? '' : 's' }}</div>
    </div>
    <div class="topbar__actions">
      <label class="btn btn--primary btn--sm">
        <span class="material-symbols-outlined">upload</span>
        {{ uploading ? 'Uploading…' : 'Upload images' }}
        <input type="file" accept="image/*" multiple hidden :disabled="uploading" @change="onPick" />
      </label>
    </div>
  </header>

  <div class="content stack">
    <div v-if="error" class="alert alert--error">{{ error }}</div>

    <div
      class="dropzone"
      :class="{ 'dropzone--over': dragging }"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <span class="material-symbols-outlined" style="font-size: 30px">cloud_upload</span>
      <p style="margin-top: 6px">Drop images here to upload — JPEG, PNG, GIF, WebP or SVG, up to 10&nbsp;MB each.</p>
    </div>

    <div class="card">
      <div class="card__head"><h2>Uploads</h2></div>
      <div class="card__body">
        <p v-if="loading" class="empty">Loading…</p>
        <p v-else-if="!items.length" class="empty">Nothing uploaded yet.</p>
        <div v-else class="grid grid--media">
          <div v-for="item in items" :key="item.id" class="card" style="overflow: hidden">
            <div class="media-tile__thumb" style="height: 130px">
              <img :src="api.mediaUrl(item.url)" :alt="item.alt || item.original_name" />
            </div>
            <div style="padding: 10px">
              <div class="media-tile__name" :title="item.original_name">{{ item.original_name || item.filename }}</div>
              <div class="media-tile__sub">{{ formatSize(item.size) }} · {{ formatDate(item.created_at) }}</div>
              <input
                class="input"
                style="margin-top: 8px"
                :value="item.alt"
                placeholder="Describe this image"
                @change="saveAlt(item, $event.target.value)"
              />
              <div class="row" style="margin-top: 8px">
                <button class="btn btn--sm" type="button" @click="copyPath(item.url)">
                  <span class="material-symbols-outlined">content_copy</span> Path
                </button>
                <div class="spacer"></div>
                <button class="btn btn--sm btn--danger" type="button" @click="remove(item)">Delete</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../lib/api'
import { notify, notifyError } from '../lib/toast'

const items = ref([])
const loading = ref(true)
const uploading = ref(false)
const dragging = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  try {
    const data = await api.media()
    items.value = data.media
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function uploadAll(files) {
  uploading.value = true
  error.value = ''
  let uploaded = 0
  for (const file of files) {
    try {
      const media = await api.uploadMedia(file)
      items.value.unshift(media)
      uploaded += 1
    } catch (err) {
      // Report the first failure but keep going through the rest.
      error.value = `${file.name}: ${err.message}`
    }
  }
  uploading.value = false
  if (uploaded) notify(`Uploaded ${uploaded} image${uploaded === 1 ? '' : 's'}`)
}

function onPick(event) {
  const files = [...(event.target.files || [])]
  event.target.value = ''
  if (files.length) uploadAll(files)
}

function onDrop(event) {
  dragging.value = false
  const files = [...(event.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'))
  if (files.length) uploadAll(files)
}

async function saveAlt(item, alt) {
  try {
    const updated = await api.updateMedia(item.id, alt)
    item.alt = updated.alt
    notify('Description saved')
  } catch (err) {
    notifyError(err)
  }
}

async function remove(item) {
  if (!confirm(`Delete "${item.original_name || item.filename}"? Pages still using it will show a broken image.`)) return
  try {
    await api.deleteMedia(item.id)
    items.value = items.value.filter((m) => m.id !== item.id)
    notify('Image deleted')
  } catch (err) {
    notifyError(err)
  }
}

async function copyPath(url) {
  try {
    await navigator.clipboard.writeText(url)
    notify('Path copied')
  } catch {
    notify(url)
  }
}

function formatSize(bytes) {
  if (!bytes) return ''
  const kb = bytes / 1024
  return kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

onMounted(load)
</script>
