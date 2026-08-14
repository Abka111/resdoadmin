import { reactive, computed } from 'vue'

const API_BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:8080').replace(/\/$/, '')

/** Where the public website runs, used for preview links and local images. */
export const SITE_BASE = (import.meta.env.VITE_SITE_BASE || 'http://localhost:3000').replace(/\/$/, '')

const TOKEN_KEY = 'resdo_admin_token'
const USER_KEY = 'resdo_admin_user'

export const session = reactive({
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: JSON.parse(localStorage.getItem(USER_KEY) || 'null')
})

export const isSignedIn = computed(() => Boolean(session.token))

function persist() {
  if (session.token) {
    localStorage.setItem(TOKEN_KEY, session.token)
    localStorage.setItem(USER_KEY, JSON.stringify(session.user))
  } else {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }
}

export function signOut() {
  session.token = ''
  session.user = null
  persist()
}

/** Thrown for any non-2xx response; `message` is safe to show to an editor. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, { method = 'GET', body, raw } = {}) {
  const headers = {}
  if (session.token) headers.Authorization = `Bearer ${session.token}`
  if (body !== undefined && !raw) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: raw ? body : body !== undefined ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new ApiError('Cannot reach the RESDO backend. Is it running?', 0)
  }

  if (response.status === 401 && session.token) {
    signOut()
    throw new ApiError('Your session expired. Please sign in again.', 401)
  }
  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(payload?.error || `Request failed (${response.status})`, response.status)
  }
  return payload
}

export const api = {
  base: API_BASE,

  /** Turns a stored path into something an <img> can load. */
  mediaUrl(src) {
    if (!src) return ''
    const value = String(src).trim()
    if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:')) return value
    if (value.startsWith('/uploads/')) return `${API_BASE}${value}`
    // Images living in the website's own public folder.
    return `${SITE_BASE}${value.startsWith('/') ? value : `/${value}`}`
  },

  async login(email, password) {
    const data = await request('/api/v1/auth/login', { method: 'POST', body: { email, password } })
    session.token = data.token
    session.user = data.user
    persist()
    return data.user
  },

  me: () => request('/api/v1/auth/me'),

  overview: () => request('/api/v1/admin/overview'),
  schema: () => request('/api/v1/admin/schema'),

  page: (key) => request(`/api/v1/admin/content/${key}`),
  savePage: (key, data) => request(`/api/v1/admin/content/${key}`, { method: 'PUT', body: { data } }),
  resetPage: (key) => request(`/api/v1/admin/content/${key}/reset`, { method: 'POST' }),
  revisions: (key) => request(`/api/v1/admin/content/${key}/revisions`),
  restoreRevision: (id) => request(`/api/v1/admin/revisions/${id}/restore`, { method: 'POST' }),

  posts: () => request('/api/v1/admin/posts'),
  post: (id) => request(`/api/v1/admin/posts/${id}`),
  createPost: (payload) => request('/api/v1/admin/posts', { method: 'POST', body: payload }),
  updatePost: (id, payload) => request(`/api/v1/admin/posts/${id}`, { method: 'PUT', body: payload }),
  deletePost: (id) => request(`/api/v1/admin/posts/${id}`, { method: 'DELETE' }),
  previewSlug: (title, slug) => request('/api/v1/admin/posts/slug', { method: 'POST', body: { title, slug } }),

  media: () => request('/api/v1/admin/media'),
  uploadMedia: (file, alt = '') => {
    const form = new FormData()
    form.append('file', file)
    form.append('alt', alt)
    return request('/api/v1/admin/media', { method: 'POST', body: form, raw: true })
  },
  updateMedia: (id, alt) => request(`/api/v1/admin/media/${id}`, { method: 'PATCH', body: { alt } }),
  deleteMedia: (id) => request(`/api/v1/admin/media/${id}`, { method: 'DELETE' }),

  messages: () => request('/api/v1/admin/messages'),
  markMessage: (id, isRead) => request(`/api/v1/admin/messages/${id}`, { method: 'PATCH', body: { is_read: isRead } }),
  deleteMessage: (id) => request(`/api/v1/admin/messages/${id}`, { method: 'DELETE' }),

  users: () => request('/api/v1/admin/users'),
  createUser: (payload) => request('/api/v1/admin/users', { method: 'POST', body: payload }),
  deleteUser: (id) => request(`/api/v1/admin/users/${id}`, { method: 'DELETE' }),
  updateAccount: (payload) => request('/api/v1/admin/account', { method: 'PUT', body: payload }).then((data) => {
    session.token = data.token
    session.user = data.user
    persist()
    return data.user
  }),
  changePassword: (payload) => request('/api/v1/admin/account/password', { method: 'PUT', body: payload })
}
