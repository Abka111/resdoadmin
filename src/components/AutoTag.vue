<template>
  <button
    v-if="manual"
    type="button"
    class="autotag autotag--manual"
    title="Go back to the automatic value"
    @click="$emit('reset')"
  >
    <span class="material-symbols-outlined">restart_alt</span> Edited — reset
  </button>
  <span v-else class="autotag" title="Written automatically as you type">
    <span class="material-symbols-outlined">auto_awesome</span> Auto
  </span>
</template>

<script setup>
defineProps({
  field: { type: String, required: true },
  manual: { type: Boolean, default: false }
})
defineEmits(['reset'])
</script>
