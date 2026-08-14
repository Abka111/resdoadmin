<template>
  <aside class="sidebar">
    <div class="sidebar__brand">
      <div class="sidebar__mark">R</div>
      <div>
        <div class="sidebar__title">RESDO Admin</div>
        <div class="sidebar__subtitle">Website content</div>
      </div>
    </div>

    <nav class="sidebar__nav">
      <RouterLink class="sidebar__link" to="/">
        <span class="material-symbols-outlined">dashboard</span> Dashboard
      </RouterLink>

      <div class="sidebar__label">Pages</div>
      <RouterLink
        v-for="page in schemaState.pages"
        :key="page.key"
        class="sidebar__link"
        :to="`/pages/${page.key}`"
             >
        <span class="material-symbols-outlined">{{ page.icon || 'article' }}</span> {{ page.label }}
      </RouterLink>

      <div class="sidebar__label">Library</div>
      <RouterLink class="sidebar__link" to="/posts">
        <span class="material-symbols-outlined">newspaper</span> Blog posts
      </RouterLink>
      <RouterLink class="sidebar__link" to="/media">
        <span class="material-symbols-outlined">photo_library</span> Media
      </RouterLink>
      <RouterLink class="sidebar__link" to="/messages">
        <span class="material-symbols-outlined">inbox</span> Messages
        <span v-if="counters.unread" class="sidebar__badge">{{ counters.unread }}</span>
      </RouterLink>
      <RouterLink class="sidebar__link" to="/settings">
        <span class="material-symbols-outlined">settings</span> Settings
      </RouterLink>
    </nav>

    <div class="sidebar__foot">
      <div class="sidebar__user">
        <strong>{{ session.user?.name || 'Administrator' }}</strong>
        {{ session.user?.email }}
      </div>
      <button class="btn btn--block btn--sm" @click="handleSignOut">
        <span class="material-symbols-outlined">logout</span> Sign out
      </button>
    </div>
  </aside>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { session, signOut } from '../lib/api'
import { schemaState, ensureSchema, counters, refreshCounters } from '../lib/state'
import { notifyError } from '../lib/toast'

const router = useRouter()
const route = useRoute()

onMounted(async () => {
  try {
    await ensureSchema()
    await refreshCounters()
  } catch (error) {
    notifyError(error)
  }
})

// If that first fetch failed — the API restarting, a flaky connection — the
// page list would stay empty until a full reload. Retry quietly on navigation.
watch(
  () => route.fullPath,
  () => {
    if (!schemaState.loaded && !schemaState.loading) {
      ensureSchema().catch(() => {})
    }
  }
)

function handleSignOut() {
  signOut()
  router.push('/login')
}
</script>
