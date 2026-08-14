<template>
  <div class="login">
    <form class="login__card" @submit.prevent="submit">
      <div class="login__mark">R</div>
      <h1 style="font-size: 20px">Sign in to RESDO Admin</h1>
      <p class="muted" style="margin: 6px 0 22px; font-size: 13px">
        Manage every word and image on the RESDO website.
      </p>

      <div v-if="error" class="alert alert--error">{{ error }}</div>

      <div class="field">
        <label class="field__label" for="email">Email</label>
        <input id="email" v-model="email" class="input" type="email" autocomplete="username" required />
      </div>

      <div class="field">
        <label class="field__label" for="password">Password</label>
        <input id="password" v-model="password" class="input" type="password" autocomplete="current-password" required />
      </div>

      <button class="btn btn--primary btn--block" type="submit" :disabled="busy" style="margin-top: 6px">
        {{ busy ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../lib/api'
import { ensureSchema, refreshCounters } from '../lib/state'

const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await api.login(email.value, password.value)
    // Load the form schema up front so the first page opens instantly.
    await ensureSchema(true)
    refreshCounters()
    router.push(route.query.next || '/')
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>
