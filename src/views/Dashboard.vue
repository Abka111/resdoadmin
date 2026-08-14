<template>
  <header class="topbar">
    <div>
      <h1>Dashboard</h1>
      <div class="topbar__meta">Welcome back{{ session.user?.name ? `, ${session.user.name.split(' ')[0]}` : '' }}</div>
    </div>
    <div class="topbar__actions">
      <a class="btn btn--sm" :href="SITE_BASE" target="_blank" rel="noopener">
        <span class="material-symbols-outlined">open_in_new</span> Open website
      </a>
    </div>
  </header>

  <div class="content stack">
    <div v-if="error" class="alert alert--error">{{ error }}</div>

    <div class="grid grid--stats">
      <div class="card stat">
        <div class="stat__value">{{ overview.pages ?? '—' }}</div>
        <div class="stat__label">Editable pages</div>
      </div>
      <RouterLink class="card stat" to="/posts" style="text-decoration: none; color: inherit">
        <div class="stat__value">{{ overview.published_posts ?? '—' }}</div>
        <div class="stat__label">
          Published posts<template v-if="draftCount"> · {{ draftCount }} draft</template>
        </div>
      </RouterLink>
      <div class="card stat">
        <div class="stat__value">{{ overview.media_count ?? '—' }}</div>
        <div class="stat__label">Uploaded images</div>
      </div>
      <div class="card stat">
        <div class="stat__value">{{ overview.message_count ?? '—' }}</div>
        <div class="stat__label">Contact messages</div>
      </div>
      <div class="card stat">
        <div class="stat__value">{{ overview.unread_messages ?? '—' }}</div>
        <div class="stat__label">Unread messages</div>
      </div>
    </div>

    <div class="card">
      <div class="card__head">
        <span class="material-symbols-outlined" style="color: var(--brand)">edit_document</span>
        <h2>Edit a page</h2>
      </div>
      <div class="card__body">
        <div class="grid grid--pages">
          <RouterLink
            v-for="page in schemaState.pages"
            :key="page.key"
            class="card"
            :to="`/pages/${page.key}`"
            style="padding: 14px; text-decoration: none; color: inherit; display: block"
          >
            <div class="row">
              <span class="material-symbols-outlined" style="color: var(--brand)">{{ page.icon || 'article' }}</span>
              <strong style="font-size: 14px">{{ page.label }}</strong>
            </div>
            <p class="muted" style="font-size: 12.5px; margin-top: 6px">{{ page.description }}</p>
            <p class="muted" style="font-size: 11.5px; margin-top: 8px">
              Updated {{ formatDate(overview.updated?.[page.key]?.updated_at) }}
            </p>
          </RouterLink>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card__head">
        <span class="material-symbols-outlined" style="color: var(--brand)">inbox</span>
        <h2>Latest messages</h2>
        <div class="spacer"></div>
        <RouterLink class="btn btn--sm" to="/messages">View all</RouterLink>
      </div>
      <div class="card__body">
        <p v-if="!overview.recent_messages?.length" class="empty">No contact messages yet.</p>
        <table v-else class="table">
          <thead>
            <tr><th>From</th><th>Subject</th><th>Received</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="message in overview.recent_messages" :key="message.id">
              <td>
                <strong>{{ message.name }}</strong><br />
                <span class="muted" style="font-size: 12px">{{ message.email }}</span>
              </td>
              <td>{{ message.subject || '—' }}</td>
              <td class="muted">{{ formatDate(message.created_at) }}</td>
              <td style="text-align: right">
                <span v-if="!message.is_read" class="badge badge--new">New</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { api, session, SITE_BASE } from '../lib/api'
import { schemaState, ensureSchema, refreshCounters } from '../lib/state'

const overview = ref({})
const error = ref('')

const draftCount = computed(() =>
  Math.max(0, (overview.value.post_count ?? 0) - (overview.value.published_posts ?? 0))
)

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

onMounted(async () => {
  try {
    await ensureSchema()
    overview.value = await api.overview()
    refreshCounters()
  } catch (err) {
    error.value = err.message
  }
})
</script>
