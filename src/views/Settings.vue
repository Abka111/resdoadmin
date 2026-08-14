<template>
  <header class="topbar">
    <div>
      <h1>Settings</h1>
      <div class="topbar__meta">Your account and the people who can edit the website</div>
    </div>
  </header>

  <div class="content stack">
    <div class="card">
      <div class="card__head">
        <span class="material-symbols-outlined" style="color: var(--brand)">account_circle</span>
        <h2>Your details</h2>
      </div>
      <div class="card__body" style="max-width: 460px">
        <form @submit.prevent="saveProfile">
          <div class="field">
            <label class="field__label" for="name">Name</label>
            <input id="name" v-model="profile.name" class="input" />
          </div>
          <div class="field">
            <label class="field__label" for="email">Email</label>
            <input id="email" v-model="profile.email" class="input" type="email" required />
          </div>
          <button class="btn btn--primary btn--sm" type="submit" :disabled="savingProfile">
            {{ savingProfile ? 'Saving…' : 'Save details' }}
          </button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card__head">
        <span class="material-symbols-outlined" style="color: var(--brand)">lock</span>
        <h2>Change password</h2>
      </div>
      <div class="card__body" style="max-width: 460px">
        <form @submit.prevent="savePassword">
          <div class="field">
            <label class="field__label" for="current">Current password</label>
            <input id="current" v-model="passwords.current_password" class="input" type="password" autocomplete="current-password" required />
          </div>
          <div class="field">
            <label class="field__label" for="next">New password</label>
            <input id="next" v-model="passwords.new_password" class="input" type="password" autocomplete="new-password" minlength="8" required />
            <p class="field__help">At least 8 characters.</p>
          </div>
          <button class="btn btn--primary btn--sm" type="submit" :disabled="savingPassword">
            {{ savingPassword ? 'Updating…' : 'Update password' }}
          </button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card__head">
        <span class="material-symbols-outlined" style="color: var(--brand)">group</span>
        <h2>Administrators</h2>
      </div>
      <div class="card__body">
        <table class="table" style="margin-bottom: 18px">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Added</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td>{{ user.name || '—' }}</td>
              <td>{{ user.email }}</td>
              <td class="muted">{{ formatDate(user.created_at) }}</td>
              <td style="text-align: right">
                <span v-if="user.id === session.user?.id" class="badge">You</span>
                <button v-else class="btn btn--sm btn--danger" type="button" @click="removeUser(user)">Remove</button>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="group" style="max-width: 460px">
          <div class="group__title">Add an administrator</div>
          <form @submit.prevent="addUser">
            <div class="field">
              <label class="field__label" for="new-name">Name</label>
              <input id="new-name" v-model="newUser.name" class="input" />
            </div>
            <div class="field">
              <label class="field__label" for="new-email">Email</label>
              <input id="new-email" v-model="newUser.email" class="input" type="email" required />
            </div>
            <div class="field">
              <label class="field__label" for="new-password">Password</label>
              <input id="new-password" v-model="newUser.password" class="input" type="password" minlength="8" required />
            </div>
            <button class="btn btn--primary btn--sm" type="submit" :disabled="addingUser">
              {{ addingUser ? 'Adding…' : 'Add administrator' }}
            </button>
          </form>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card__head">
        <span class="material-symbols-outlined">info</span>
        <h2>Connections</h2>
      </div>
      <div class="card__body">
        <table class="table">
          <tbody>
            <tr><td>Backend API</td><td class="muted">{{ api.base }}</td></tr>
            <tr><td>Public website</td><td class="muted">{{ SITE_BASE }}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { api, session, SITE_BASE } from '../lib/api'
import { notify, notifyError } from '../lib/toast'

const users = ref([])
const profile = reactive({ name: session.user?.name || '', email: session.user?.email || '' })
const passwords = reactive({ current_password: '', new_password: '' })
const newUser = reactive({ name: '', email: '', password: '' })
const savingProfile = ref(false)
const savingPassword = ref(false)
const addingUser = ref(false)

async function loadUsers() {
  try {
    const data = await api.users()
    users.value = data.users
  } catch (err) {
    notifyError(err)
  }
}

async function saveProfile() {
  savingProfile.value = true
  try {
    await api.updateAccount({ name: profile.name, email: profile.email })
    await loadUsers()
    notify('Details saved')
  } catch (err) {
    notifyError(err)
  } finally {
    savingProfile.value = false
  }
}

async function savePassword() {
  savingPassword.value = true
  try {
    await api.changePassword({ ...passwords })
    passwords.current_password = ''
    passwords.new_password = ''
    notify('Password updated')
  } catch (err) {
    notifyError(err)
  } finally {
    savingPassword.value = false
  }
}

async function addUser() {
  addingUser.value = true
  try {
    await api.createUser({ ...newUser })
    newUser.name = ''
    newUser.email = ''
    newUser.password = ''
    await loadUsers()
    notify('Administrator added')
  } catch (err) {
    notifyError(err)
  } finally {
    addingUser.value = false
  }
}

async function removeUser(user) {
  if (!confirm(`Remove ${user.email}? They will lose access immediately.`)) return
  try {
    await api.deleteUser(user.id)
    await loadUsers()
    notify('Administrator removed')
  } catch (err) {
    notifyError(err)
  }
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

onMounted(loadUsers)
</script>
