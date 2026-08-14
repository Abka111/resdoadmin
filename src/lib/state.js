import { reactive } from 'vue'
import { api } from './api'

/**
 * The form description served by the backend. Every editor in this panel is
 * generated from it, so adding a field to a page means editing schema.json in
 * resdo_backend — no changes are needed here.
 */
export const schemaState = reactive({ pages: [], loaded: false, loading: false })

export async function ensureSchema(force = false) {
  if (schemaState.loading) return schemaState
  if (schemaState.loaded && !force) return schemaState
  schemaState.loading = true
  try {
    const data = await api.schema()
    schemaState.pages = data?.pages ?? []
    schemaState.loaded = true
  } finally {
    schemaState.loading = false
  }
  return schemaState
}

export function pageSchema(key) {
  return schemaState.pages.find((page) => page.key === key) || null
}

export const counters = reactive({ unread: 0 })

export async function refreshCounters() {
  try {
    const data = await api.overview()
    counters.unread = data?.unread_messages ?? 0
  } catch {
    // A counter is not worth interrupting the editor over.
  }
}
