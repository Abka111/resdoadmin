<template>
  <header class="topbar">
    <div>
      <h1>Messages</h1>
      <div class="topbar__meta">{{ unread }} unread of {{ messages.length }}</div>
    </div>
    <div class="topbar__actions">
      <button class="btn btn--sm" type="button" :class="{ 'btn--primary': onlyUnread }" @click="onlyUnread = !onlyUnread">
        <span class="material-symbols-outlined">filter_alt</span> Unread only
      </button>
      <button class="btn btn--sm" type="button" @click="load">
        <span class="material-symbols-outlined">refresh</span> Refresh
      </button>
    </div>
  </header>

  <div class="content">
    <div v-if="error" class="alert alert--error">{{ error }}</div>

    <p v-if="loading" class="empty">Loading…</p>
    <p v-else-if="!visible.length" class="empty">
      {{ onlyUnread ? 'No unread messages.' : 'No one has written in through the contact form yet.' }}
    </p>

    <article
      v-for="message in visible"
      :key="message.id"
      class="message"
      :class="{ 'message--unread': !message.is_read }"
    >
      <div class="message__head">
        <span class="message__from">{{ message.name }}</span>
        <a :href="`mailto:${message.email}`">{{ message.email }}</a>
        <span v-if="message.subject" class="badge">{{ message.subject }}</span>
        <span v-if="!message.is_read" class="badge badge--new">New</span>
        <div class="spacer"></div>
        <span class="muted" style="font-size: 12px">{{ formatDate(message.created_at) }}</span>
      </div>
      <p class="message__body">{{ message.message }}</p>
      <div class="row" style="margin-top: 10px">
        <button class="btn btn--sm" type="button" @click="toggleRead(message)">
          {{ message.is_read ? 'Mark unread' : 'Mark read' }}
        </button>
        <a class="btn btn--sm" :href="replyLink(message)">
          <span class="material-symbols-outlined">reply</span> Reply
        </a>
        <div class="spacer"></div>
        <button class="btn btn--sm btn--danger" type="button" @click="remove(message)">Delete</button>
      </div>
    </article>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { api } from '../lib/api'
import { refreshCounters } from '../lib/state'
import { notifyError } from '../lib/toast'

const messages = ref([])
const unread = ref(0)
const loading = ref(true)
const onlyUnread = ref(false)
const error = ref('')

const visible = computed(() =>
  onlyUnread.value ? messages.value.filter((m) => !m.is_read) : messages.value
)

async function load() {
  loading.value = true
  try {
    const data = await api.messages()
    messages.value = data.messages
    unread.value = data.unread
    refreshCounters()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function toggleRead(message) {
  try {
    await api.markMessage(message.id, !message.is_read)
    message.is_read = !message.is_read
    unread.value += message.is_read ? -1 : 1
    refreshCounters()
  } catch (err) {
    notifyError(err)
  }
}

async function remove(message) {
  if (!confirm(`Delete the message from ${message.name}? This cannot be undone.`)) return
  try {
    await api.deleteMessage(message.id)
    messages.value = messages.value.filter((m) => m.id !== message.id)
    if (!message.is_read) unread.value -= 1
    refreshCounters()
  } catch (err) {
    notifyError(err)
  }
}

function replyLink(message) {
  const subject = encodeURIComponent(`Re: your message to RESDO`)
  return `mailto:${message.email}?subject=${subject}`
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

onMounted(load)
</script>
