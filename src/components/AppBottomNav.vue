<template>
  <!-- Small screens get an app-style tab bar instead of the sidebar. -->
  <nav class="tabbar">
    <RouterLink class="tabbar__item" to="/" @click="sheetOpen = false">
      <span class="material-symbols-outlined">dashboard</span>
      <span class="tabbar__label">Home</span>
    </RouterLink>

    <button
      type="button"
      class="tabbar__item"
      :class="{ 'tabbar__item--active': sheetOpen || isPageRoute }"
      @click="sheetOpen = !sheetOpen"
    >
      <span class="material-symbols-outlined">article</span>
      <span class="tabbar__label">Pages</span>
    </button>

    <RouterLink class="tabbar__item" to="/posts" @click="sheetOpen = false">
      <span class="material-symbols-outlined">newspaper</span>
      <span class="tabbar__label">Blog</span>
    </RouterLink>

    <RouterLink class="tabbar__item" to="/media" @click="sheetOpen = false">
      <span class="material-symbols-outlined">photo_library</span>
      <span class="tabbar__label">Media</span>
    </RouterLink>

    <RouterLink class="tabbar__item" to="/messages" @click="sheetOpen = false">
      <span class="tabbar__icon-wrap">
        <span class="material-symbols-outlined">inbox</span>
        <span v-if="counters.unread" class="tabbar__dot">{{ counters.unread }}</span>
      </span>
      <span class="tabbar__label">Inbox</span>
    </RouterLink>
  </nav>

  <!-- Choosing which page to edit, as a bottom sheet. -->
  <Teleport to="body">
    <div v-if="sheetOpen" class="sheet__scrim" @click="sheetOpen = false"></div>
    <div v-if="sheetOpen" class="sheet">
      <div class="sheet__grab"></div>
      <div class="sheet__title">Edit a page</div>
      <RouterLink
        v-for="page in schemaState.pages"
        :key="page.key"
        class="sheet__row"
        :to="`/pages/${page.key}`"
        @click="sheetOpen = false"
      >
        <span class="material-symbols-outlined">{{ page.icon || 'article' }}</span>
        <span>
          <strong>{{ page.label }}</strong>
          <small>{{ page.description }}</small>
        </span>
        <span class="material-symbols-outlined sheet__chev">chevron_right</span>
      </RouterLink>

      <RouterLink class="sheet__row" to="/settings" @click="sheetOpen = false">
        <span class="material-symbols-outlined">settings</span>
        <span><strong>Settings</strong><small>Your account and other administrators</small></span>
        <span class="material-symbols-outlined sheet__chev">chevron_right</span>
      </RouterLink>

      <button class="btn btn--block" type="button" style="margin-top: 12px" @click="handleSignOut">
        <span class="material-symbols-outlined">logout</span> Sign out
      </button>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { signOut } from '../lib/api'
import { counters, schemaState } from '../lib/state'

const route = useRoute()
const router = useRouter()
const sheetOpen = ref(false)

const isPageRoute = computed(() => route.name === 'page')

watch(() => route.fullPath, () => { sheetOpen.value = false })

function handleSignOut() {
  sheetOpen.value = false
  signOut()
  router.push('/login')
}
</script>
