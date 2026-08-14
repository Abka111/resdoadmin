<template>
  <header class="topbar">
    <div>
      <h1>Blog posts</h1>
      <div class="topbar__meta">{{ published }} published · {{ drafts }} draft{{ drafts === 1 ? '' : 's' }}</div>
    </div>
    <div class="topbar__actions">
      <a class="btn btn--sm" :href="`${SITE_BASE}/blog`" target="_blank" rel="noopener">
        <span class="material-symbols-outlined">open_in_new</span> View blog
      </a>
      <RouterLink class="btn btn--primary btn--sm" to="/posts/new">
        <span class="material-symbols-outlined">add</span> New post
      </RouterLink>
    </div>
  </header>

  <div class="content">
    <div v-if="error" class="alert alert--error">{{ error }}</div>

    <div class="row" style="margin-bottom: 14px; flex-wrap: wrap">
      <input v-model="search" class="input" style="max-width: 280px" placeholder="Search posts…" />
      <button class="btn btn--sm" :class="{ 'btn--primary': filter === 'all' }" @click="filter = 'all'">All</button>
      <button class="btn btn--sm" :class="{ 'btn--primary': filter === 'published' }" @click="filter = 'published'">Published</button>
      <button class="btn btn--sm" :class="{ 'btn--primary': filter === 'draft' }" @click="filter = 'draft'">Drafts</button>
    </div>

    <div class="card">
      <p v-if="loading" class="empty">Loading posts…</p>
      <p v-else-if="!visible.length" class="empty">
        <template v-if="posts.length">No posts match that filter.</template>
        <template v-else>No posts yet. Use “New post” to write the first one.</template>
      </p>

      <RouterLink v-for="post in visible" :key="post.id" class="post-row" :to="`/posts/${post.id}`">
        <div class="post-row__thumb">
          <img v-if="post.cover_image" :src="api.mediaUrl(post.cover_image)" :alt="''" />
          <span v-else class="material-symbols-outlined">article</span>
        </div>
        <div class="post-row__main">
          <div class="post-row__title">{{ post.title }}</div>
          <div class="post-row__meta">
            /blog/{{ post.slug }} · {{ post.reading_minutes }} min ·
            {{ post.published_at ? formatDate(post.published_at) : 'not scheduled' }}
          </div>
        </div>
        <span class="badge" :class="post.status === 'published' ? 'badge--live' : 'badge--draft'">
          {{ post.status === 'published' ? 'Published' : 'Draft' }}
        </span>
        <span class="material-symbols-outlined" style="color: var(--ink-faint)">chevron_right</span>
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { api, SITE_BASE } from '../lib/api'

const posts = ref([])
const loading = ref(true)
const error = ref('')
const filter = ref('all')
const search = ref('')

const published = computed(() => posts.value.filter((p) => p.status === 'published').length)
const drafts = computed(() => posts.value.length - published.value)

const visible = computed(() => {
  const term = search.value.trim().toLowerCase()
  return posts.value.filter((post) => {
    if (filter.value !== 'all' && post.status !== filter.value) return false
    if (!term) return true
    return `${post.title} ${post.slug} ${post.excerpt} ${(post.tags || []).join(' ')}`
      .toLowerCase()
      .includes(term)
  })
})

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

onMounted(async () => {
  try {
    const data = await api.posts()
    posts.value = data.posts
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
})
</script>
