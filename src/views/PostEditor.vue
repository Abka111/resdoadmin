<template>
  <header class="topbar">
    <div>
      <h1>{{ isNew ? 'New post' : 'Edit post' }}</h1>
      <div class="topbar__meta">
        <template v-if="form.slug">{{ SITE_BASE }}/blog/{{ form.slug }}</template>
        <template v-else>The web address is built from the title</template>
      </div>
    </div>
    <div class="topbar__actions">
      <a
        v-if="!isNew && form.status === 'published'"
        class="btn btn--sm"
        :href="`${SITE_BASE}/blog/${form.slug}`"
        target="_blank"
        rel="noopener"
      >
        <span class="material-symbols-outlined">open_in_new</span> View
      </a>
      <RouterLink class="btn btn--sm" to="/posts">Back</RouterLink>
      <button class="btn btn--sm" type="button" :disabled="saving" @click="save('draft')">
        Save draft
      </button>
      <button class="btn btn--primary btn--sm" type="button" :disabled="saving" @click="save('published')">
        <span class="material-symbols-outlined">publish</span>
        {{ saving ? 'Saving…' : form.status === 'published' ? 'Update' : 'Publish' }}
      </button>
    </div>
  </header>

  <div class="content">
    <div v-if="error" class="alert alert--error">{{ error }}</div>
    <p v-if="loading" class="empty">Loading post…</p>

    <div v-else class="editor-layout">
      <div class="stack">
        <div class="card">
          <div class="card__body">
            <div class="field">
              <label class="field__label" for="title">Title</label>
              <input
                id="title"
                v-model="form.title"
                class="input"
                style="font-size: 17px; font-weight: 600"
                placeholder="A headline for the story"
                @blur="fillSlug"
              />
            </div>
            <div class="field" style="margin-bottom: 0">
              <label class="field__label">Story</label>
              <RichTextEditor
                v-model="form.body"
                @update:json="form.body_json = $event"
              />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h2>Summary</h2></div>
          <div class="card__body">
            <div class="field" style="margin-bottom: 0">
              <label class="field__label" for="excerpt">Excerpt</label>
              <textarea
                id="excerpt"
                v-model="form.excerpt"
                class="textarea"
                rows="3"
                placeholder="Shown on the blog listing. Leave empty and one will be written from the story."
              ></textarea>
            </div>
          </div>
        </div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card__head"><h2>Publishing</h2></div>
          <div class="card__body">
            <div class="field">
              <label class="field__label">Status</label>
              <span class="badge" :class="form.status === 'published' ? 'badge--live' : 'badge--draft'">
                {{ form.status === 'published' ? 'Published' : 'Draft' }}
              </span>
            </div>
            <div class="field">
              <label class="field__label" for="published">Publish date</label>
              <input id="published" v-model="publishDate" class="input" type="datetime-local" />
              <p class="field__help">A future date keeps the post hidden until then.</p>
            </div>
            <div class="field">
              <label class="field__label" for="author">Author</label>
              <input id="author" v-model="form.author" class="input" placeholder="RESDO team" />
            </div>
            <div class="field" style="margin-bottom: 0">
              <label class="field__label" for="slug">Web address</label>
              <input id="slug" v-model="form.slug" class="input" placeholder="auto from title" />
              <p class="field__help">Changing this on a published post breaks existing links.</p>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h2>Cover image</h2></div>
          <div class="card__body">
            <ImageField v-model="form.cover_image" />
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h2>Tags</h2></div>
          <div class="card__body">
            <div class="tag-input" style="margin-bottom: 8px">
              <span v-for="(tag, i) in form.tags" :key="i" class="tag">
                {{ tag }}
                <button type="button" aria-label="Remove tag" @click="form.tags.splice(i, 1)">
                  <span class="material-symbols-outlined">close</span>
                </button>
              </span>
            </div>
            <input
              v-model="tagDraft"
              class="input"
              placeholder="Type a tag and press Enter"
              @keydown.enter.prevent="addTag"
            />
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h2>Search engine listing</h2></div>
          <div class="card__body">
            <div class="field">
              <label class="field__label" for="seo-title">SEO title</label>
              <input id="seo-title" v-model="form.seo_title" class="input" :placeholder="form.title" />
            </div>
            <div class="field" style="margin-bottom: 0">
              <label class="field__label" for="seo-desc">Meta description</label>
              <textarea id="seo-desc" v-model="form.seo_description" class="textarea" rows="3" :placeholder="form.excerpt"></textarea>
            </div>
          </div>
        </div>

        <div v-if="!isNew" class="card">
          <div class="card__body row">
            <div>
              <strong style="font-size: 13.5px">Delete post</strong>
              <p class="muted" style="font-size: 12.5px">This cannot be undone.</p>
            </div>
            <div class="spacer"></div>
            <button class="btn btn--danger btn--sm" type="button" @click="remove">Delete</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import RichTextEditor from '../components/RichTextEditor.vue'
import ImageField from '../components/ImageField.vue'
import { api, session, SITE_BASE } from '../lib/api'
import { notify, notifyError } from '../lib/toast'

const route = useRoute()
const router = useRouter()

const isNew = computed(() => route.params.id === 'new')
const loading = ref(!isNew.value)
const saving = ref(false)
const error = ref('')
const tagDraft = ref('')
const publishDate = ref('')
let saved = ''

const form = reactive({
  title: '',
  slug: '',
  excerpt: '',
  cover_image: '',
  body: '',
  body_json: '',
  status: 'draft',
  tags: [],
  author: session.user?.name || '',
  seo_title: '',
  seo_description: '',
  published_at: ''
})

const dirty = computed(() => JSON.stringify(form) !== saved)

function snapshot() {
  saved = JSON.stringify(form)
}
snapshot()

/** <input type="datetime-local"> wants local time without a zone suffix. */
function toLocalInput(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

async function load() {
  if (isNew.value) {
    loading.value = false
    snapshot()
    return
  }
  loading.value = true
  try {
    const post = await api.post(route.params.id)
    Object.assign(form, {
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      cover_image: post.cover_image,
      body: post.body,
      body_json: post.body_json,
      status: post.status,
      tags: post.tags || [],
      author: post.author,
      seo_title: post.seo_title,
      seo_description: post.seo_description,
      published_at: post.published_at || ''
    })
    publishDate.value = toLocalInput(post.published_at)
    snapshot()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function fillSlug() {
  if (form.slug || !form.title.trim()) return
  try {
    const { slug } = await api.previewSlug(form.title, '')
    form.slug = slug
  } catch {
    // A slug is generated server-side on save anyway.
  }
}

function addTag() {
  const tag = tagDraft.value.trim()
  if (tag && !form.tags.includes(tag)) form.tags.push(tag)
  tagDraft.value = ''
}

async function save(status) {
  if (!form.title.trim()) {
    error.value = 'Please give the post a title.'
    return
  }
  saving.value = true
  error.value = ''
  // Pending tag text should not be lost just because Enter was not pressed.
  if (tagDraft.value.trim()) addTag()

  const payload = {
    ...form,
    status,
    published_at: publishDate.value ? new Date(publishDate.value).toISOString() : form.published_at
  }

  try {
    const result = isNew.value
      ? await api.createPost(payload)
      : await api.updatePost(route.params.id, payload)

    form.status = result.status
    form.slug = result.slug
    form.excerpt = result.excerpt
    form.published_at = result.published_at || ''
    publishDate.value = toLocalInput(result.published_at)
    snapshot()

    notify(status === 'published' ? 'Post published — it is live on the site' : 'Draft saved')
    if (isNew.value) router.replace(`/posts/${result.id}`)
  } catch (err) {
    error.value = err.message
    notifyError(err)
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!confirm(`Delete “${form.title}”? This cannot be undone.`)) return
  try {
    await api.deletePost(route.params.id)
    saved = JSON.stringify(form) // stop the unsaved-changes prompt
    notify('Post deleted')
    router.push('/posts')
  } catch (err) {
    notifyError(err)
  }
}

watch(() => route.params.id, load, { immediate: true })

onBeforeRouteLeave(() => {
  if (dirty.value) return confirm('You have unsaved changes. Leave this post anyway?')
  return true
})
</script>
