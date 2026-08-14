<template>
  <header class="topbar">
    <div>
      <h1>{{ schema?.label || 'Page' }}</h1>
      <div class="topbar__meta">
        <template v-if="updatedAt">Last saved {{ formatDate(updatedAt) }}<template v-if="updatedBy"> by {{ updatedBy }}</template></template>
        <template v-else>Loading…</template>
      </div>
    </div>
    <div class="topbar__actions">
      <a v-if="schema?.path" class="btn btn--sm" :href="`${SITE_BASE}${schema.path}`" target="_blank" rel="noopener">
        <span class="material-symbols-outlined">open_in_new</span> View page
      </a>
      <button class="btn btn--sm" type="button" @click="showRevisions = true">
        <span class="material-symbols-outlined">history</span> History
      </button>
      <button class="btn btn--sm" type="button" :disabled="!dirty || saving" @click="reload">
        Discard
      </button>
      <button class="btn btn--primary btn--sm" type="button" :disabled="!dirty || saving" @click="save">
        <span class="material-symbols-outlined">save</span>
        {{ saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved' }}
      </button>
    </div>
  </header>

  <div class="content">
    <div v-if="error" class="alert alert--error">{{ error }}</div>

    <p v-if="schema?.description" class="muted" style="margin-bottom: 18px">{{ schema.description }}</p>

    <div v-if="loading" class="card"><div class="empty">Loading page content…</div></div>

    <template v-else-if="doc">
      <div class="row" style="margin-bottom: 16px; flex-wrap: wrap">
        <button
          v-for="(group, index) in schema.groups"
          :key="index"
          type="button"
          class="btn btn--sm"
          :class="{ 'btn--primary': activeTab === index }"
          @click="activeTab = index"
        >
          {{ group.label }}
        </button>
        <div class="spacer"></div>
        <button class="btn btn--sm" type="button" :class="{ 'btn--primary': activeTab === 'json' }" @click="openJson">
          <span class="material-symbols-outlined">data_object</span> JSON
        </button>
      </div>

      <!-- Generated form for the selected section. -->
      <div v-if="activeTab !== 'json'" class="card">
        <div class="card__head">
          <span class="material-symbols-outlined" style="color: var(--brand)">edit_note</span>
          <h2>{{ currentGroup.label }}</h2>
        </div>
        <div class="card__body">
          <FieldRenderer
            v-for="field in currentGroup.fields"
            :key="field.key"
            :model="groupModel(currentGroup)"
            :field="field"
          />
        </div>
      </div>

      <!-- Escape hatch: edit the raw document. -->
      <div v-else class="card">
        <div class="card__head">
          <span class="material-symbols-outlined">data_object</span>
          <h2>Raw content</h2>
          <div class="spacer"></div>
          <button class="btn btn--sm" type="button" @click="applyJson">Apply to form</button>
        </div>
        <div class="card__body">
          <p class="muted" style="margin-bottom: 10px; font-size: 12.5px">
            Everything on this page as stored. Edit with care, then apply and save.
          </p>
          <div v-if="jsonError" class="alert alert--error">{{ jsonError }}</div>
          <textarea v-model="jsonDraft" class="textarea textarea--code" rows="26"></textarea>
        </div>
      </div>

      <div class="card" style="margin-top: 16px">
        <div class="card__body row">
          <div>
            <strong style="font-size: 13.5px">Restore original copy</strong>
            <p class="muted" style="font-size: 12.5px">
              Replaces this page with the wording the site launched with. Your current version stays in History.
            </p>
          </div>
          <div class="spacer"></div>
          <button class="btn btn--danger btn--sm" type="button" @click="resetPage">Reset page</button>
        </div>
      </div>
    </template>
  </div>

  <div v-if="showRevisions" class="modal__backdrop" @click.self="showRevisions = false">
    <div class="modal" style="width: min(560px, 100%)">
      <div class="modal__head">
        <span class="material-symbols-outlined">history</span>
        <h2 style="font-size: 15px">Previous versions</h2>
      </div>
      <div class="modal__body">
        <p v-if="!revisions.length" class="empty">No earlier versions yet.</p>
        <table v-else class="table">
          <thead>
            <tr><th>Saved</th><th>By</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="revision in revisions" :key="revision.id">
              <td>{{ formatDate(revision.created_at) }}</td>
              <td class="muted">{{ revision.author || 'seed' }}</td>
              <td style="text-align: right">
                <button class="btn btn--sm" type="button" @click="restore(revision.id)">Restore</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="modal__foot">
        <button class="btn" type="button" @click="showRevisions = false">Close</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import FieldRenderer from '../components/FieldRenderer.vue'
import { api, SITE_BASE } from '../lib/api'
import { ensureSchema, pageSchema } from '../lib/state'
import { notify, notifyError } from '../lib/toast'

const route = useRoute()

const schema = ref(null)
const doc = ref(null)
const saved = ref('')
const updatedAt = ref('')
const updatedBy = ref('')
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const activeTab = ref(0)
const revisions = ref([])
const showRevisions = ref(false)
const jsonDraft = ref('')
const jsonError = ref('')

const dirty = computed(() => Boolean(doc.value) && JSON.stringify(doc.value) !== saved.value)

const currentGroup = computed(() =>
  typeof activeTab.value === 'number' ? schema.value?.groups?.[activeTab.value] ?? { fields: [] } : { fields: [] }
)

/**
 * A group with an empty key edits the document root — that is how the gallery
 * photo list and the vision/mission cards sit at the top level.
 */
function groupModel(group) {
  if (!group.key) return doc.value
  if (typeof doc.value[group.key] !== 'object' || doc.value[group.key] === null) doc.value[group.key] = {}
  return doc.value[group.key]
}

async function load() {
  loading.value = true
  error.value = ''
  activeTab.value = 0
  try {
    await ensureSchema()
    schema.value = pageSchema(route.params.key)
    if (!schema.value) {
      error.value = 'That page is not managed by this admin panel.'
      return
    }
    const data = await api.page(route.params.key)
    doc.value = data.data
    saved.value = JSON.stringify(data.data)
    updatedAt.value = data.updated_at
    updatedBy.value = data.updated_by
    api.revisions(route.params.key).then((r) => { revisions.value = r.revisions }).catch(() => {})
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const reload = load

async function save() {
  saving.value = true
  error.value = ''
  try {
    const result = await api.savePage(route.params.key, doc.value)
    saved.value = JSON.stringify(doc.value)
    updatedAt.value = result.updated_at
    updatedBy.value = result.updated_by
    notify('Page saved — the website is updated')
    api.revisions(route.params.key).then((r) => { revisions.value = r.revisions }).catch(() => {})
  } catch (err) {
    error.value = err.message
    notifyError(err)
  } finally {
    saving.value = false
  }
}

async function resetPage() {
  if (!confirm('Replace this page with the original wording? Your current version is kept in History.')) return
  try {
    await api.resetPage(route.params.key)
    await load()
    notify('Page reset to the original copy')
  } catch (err) {
    notifyError(err)
  }
}

async function restore(id) {
  if (!confirm('Restore this version? The current one is kept in History.')) return
  try {
    await api.restoreRevision(id)
    showRevisions.value = false
    await load()
    notify('Version restored')
  } catch (err) {
    notifyError(err)
  }
}

function openJson() {
  jsonDraft.value = JSON.stringify(doc.value, null, 2)
  jsonError.value = ''
  activeTab.value = 'json'
}

function applyJson() {
  try {
    const parsed = JSON.parse(jsonDraft.value)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('The document must be a JSON object')
    }
    doc.value = parsed
    jsonError.value = ''
    activeTab.value = 0
    notify('Applied — remember to save')
  } catch (err) {
    jsonError.value = err.message
  }
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

watch(() => route.params.key, load, { immediate: true })

onBeforeRouteLeave(() => {
  if (dirty.value) return confirm('You have unsaved changes. Leave this page anyway?')
  return true
})
</script>
