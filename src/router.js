import { createRouter, createWebHashHistory } from 'vue-router'
import { isSignedIn } from './lib/api'

import Login from './views/Login.vue'
import Dashboard from './views/Dashboard.vue'
import PageEditor from './views/PageEditor.vue'
import Posts from './views/Posts.vue'

// The post editor pulls in TipTap, which is large. Loading it on demand keeps
// it out of the bundle everyone downloads at sign-in.
const PostEditor = () => import('./views/PostEditor.vue')
import MediaLibrary from './views/MediaLibrary.vue'
import Messages from './views/Messages.vue'
import Settings from './views/Settings.vue'

const routes = [
  { path: '/login', name: 'login', component: Login, meta: { public: true, title: 'Sign in' } },
  { path: '/', name: 'dashboard', component: Dashboard, meta: { title: 'Dashboard' } },
  { path: '/pages/:key', name: 'page', component: PageEditor, meta: { title: 'Edit page' } },
  { path: '/posts', name: 'posts', component: Posts, meta: { title: 'Blog posts' } },
  { path: '/posts/:id', name: 'post', component: PostEditor, meta: { title: 'Edit post' } },
  { path: '/media', name: 'media', component: MediaLibrary, meta: { title: 'Media library' } },
  { path: '/messages', name: 'messages', component: Messages, meta: { title: 'Messages' } },
  { path: '/settings', name: 'settings', component: Settings, meta: { title: 'Settings' } },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

// Hash history keeps the panel deployable as plain static files with no
// server-side rewrite rules.
export const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to) => {
  if (!to.meta.public && !isSignedIn.value) {
    return { name: 'login', query: to.fullPath !== '/' ? { next: to.fullPath } : undefined }
  }
  if (to.name === 'login' && isSignedIn.value) return { name: 'dashboard' }
  return true
})
