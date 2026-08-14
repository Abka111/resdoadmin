<template>
  <RouterView v-if="route.meta.public || !isSignedIn" />

  <div v-else class="shell">
    <AppSidebar />
    <div class="main">
      <RouterView />
    </div>
    <AppBottomNav />
  </div>

  <div class="toast-wrap">
    <div v-for="toast in toasts" :key="toast.id" class="toast" :class="{ 'toast--error': toast.kind === 'error' }">
      <span class="material-symbols-outlined">{{ toast.kind === 'error' ? 'error' : 'check_circle' }}</span>
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from './components/AppSidebar.vue'
import AppBottomNav from './components/AppBottomNav.vue'
import { isSignedIn } from './lib/api'
import { toasts } from './lib/toast'

const route = useRoute()

watch(
  () => route.meta.title,
  (title) => {
    document.title = title ? `${title} · RESDO Admin` : 'RESDO Admin'
  },
  { immediate: true }
)
</script>
