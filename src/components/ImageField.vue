<template>
  <div class="image-field">
    <div class="image-field__preview">
      <img v-if="modelValue" :src="api.mediaUrl(modelValue)" :alt="''" @error="broken = true" />
      <span v-else class="material-symbols-outlined">image</span>
    </div>
    <div class="image-field__side">
      <input
        class="input"
        :value="modelValue"
        placeholder="/images/gallery/photo.jpg"
        @input="$emit('update:modelValue', $event.target.value)"
      />
      <div class="row">
        <button class="btn btn--sm" type="button" @click="picking = true">
          <span class="material-symbols-outlined">photo_library</span> Choose
        </button>
        <label class="btn btn--sm">
          <span class="material-symbols-outlined">upload</span>
          {{ uploading ? 'Uploading…' : 'Upload' }}
          <input type="file" accept="image/*" hidden :disabled="uploading" @change="upload" />
        </label>
        <button v-if="modelValue" class="btn btn--sm btn--ghost" type="button" @click="$emit('update:modelValue', '')">
          Clear
        </button>
      </div>
      <p v-if="broken && modelValue" class="field__help" style="color: var(--warn)">
        This image could not be loaded — check the path or pick another one.
      </p>
    </div>
  </div>

  <MediaPicker v-if="picking" @close="picking = false" @pick="choose" />
</template>

<script setup>
import { ref, watch } from 'vue'
import { api } from '../lib/api'
import { notifyError } from '../lib/toast'
import MediaPicker from './MediaPicker.vue'

const props = defineProps({ modelValue: { type: String, default: '' } })
const emit = defineEmits(['update:modelValue'])

const picking = ref(false)
const uploading = ref(false)
const broken = ref(false)

watch(() => props.modelValue, () => { broken.value = false })

function choose(url) {
  emit('update:modelValue', url)
  picking.value = false
}

async function upload(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  uploading.value = true
  try {
    const media = await api.uploadMedia(file)
    emit('update:modelValue', media.url)
  } catch (error) {
    notifyError(error)
  } finally {
    uploading.value = false
  }
}
</script>
