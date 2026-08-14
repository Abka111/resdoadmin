import { reactive } from 'vue'

export const toasts = reactive([])

let nextId = 1

export function notify(message, kind = 'ok') {
  const id = nextId++
  toasts.push({ id, message, kind })
  setTimeout(() => {
    const index = toasts.findIndex((t) => t.id === id)
    if (index !== -1) toasts.splice(index, 1)
  }, kind === 'error' ? 6000 : 3000)
}

export const notifyError = (error) =>
  notify(error?.message || 'Something went wrong', 'error')
