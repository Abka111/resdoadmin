<template>
  <div class="modal__backdrop" @click.self="$emit('close')">
    <div class="modal">
      <div class="modal__head">
        <span class="material-symbols-outlined">photo_library</span>
        <h2 style="font-size: 15px">Choose an image</h2>
        <div class="spacer"></div>
        <label class="btn btn--primary btn--sm">
          <span class="material-symbols-outlined">upload</span>
          {{ uploading ? 'Uploading…' : 'Upload' }}
          <input type="file" accept="image/*" hidden :disabled="uploading" @change="upload" />
        </label>
        <button class="icon-btn" type="button" aria-label="Close" @click="$emit('close')">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>

      <div class="modal__body">
        <div v-if="error" class="alert alert--error">{{ error }}</div>

        <div v-if="loading" class="empty">Loading images…</div>

        <template v-else>
          <div v-if="library.length" class="grid grid--media" style="margin-bottom: 22px">
            <button v-for="item in library" :key="item.id" type="button" class="media-tile" @click="$emit('pick', item.url)">
              <div class="media-tile__thumb"><img :src="api.mediaUrl(item.url)" :alt="item.alt || item.original_name" /></div>
              <div class="media-tile__meta">
                <div class="media-tile__name">{{ item.original_name || item.filename }}</div>
                <div class="media-tile__sub">{{ formatSize(item.size) }}</div>
              </div>
            </button>
          </div>
          <p v-else class="empty" style="padding: 20px">
            No uploads yet. Use the Upload button, or pick one of the images already on the site below.
          </p>

          <div class="card">
            <div class="card__head">
              <h2>Images already on the website</h2>
            </div>
            <div class="card__body">
              <div class="grid grid--media">
                <button v-for="src in bundled" :key="src" type="button" class="media-tile" @click="$emit('pick', src)">
                  <div class="media-tile__thumb"><img :src="api.mediaUrl(src)" :alt="src" /></div>
                  <div class="media-tile__meta">
                    <div class="media-tile__name">{{ src.split('/').pop() }}</div>
                    <div class="media-tile__sub">{{ src.split('/')[2] }}</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="modal__foot">
        <button class="btn" type="button" @click="$emit('close')">Cancel</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../lib/api'
import { bundledImages } from '../lib/bundledImages'

defineEmits(['pick', 'close'])

const library = ref([])
const bundled = bundledImages
const loading = ref(true)
const uploading = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  try {
    const data = await api.media()
    library.value = data.media
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function upload(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  uploading.value = true
  error.value = ''
  try {
    const media = await api.uploadMedia(file)
    library.value.unshift(media)
  } catch (err) {
    error.value = err.message
  } finally {
    uploading.value = false
  }
}

function formatSize(bytes) {
  if (!bytes) return ''
  const kb = bytes / 1024
  return kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`
}

onMounted(load)
</script>
