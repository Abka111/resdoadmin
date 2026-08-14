<template>
  <div class="row" style="align-items: flex-start">
    <div
      class="image-field__preview"
      style="width: 46px; height: 40px"
      :title="modelValue || 'no icon'"
    >
      <span class="material-symbols-outlined" style="font-size: 24px; color: var(--brand)">
        {{ modelValue || 'block' }}
      </span>
    </div>
    <div style="flex: 1; min-width: 0">
      <input
        class="input"
        :value="modelValue"
        list="resdo-icon-suggestions"
        placeholder="e.g. school"
        @input="$emit('update:modelValue', $event.target.value)"
      />
      <p class="field__help">
        Any
        <a href="https://fonts.google.com/icons" target="_blank" rel="noopener">Material Symbols</a>
        name. Start typing for suggestions.
      </p>
    </div>
  </div>

  <datalist id="resdo-icon-suggestions">
    <option v-for="name in suggestions" :key="name" :value="name" />
  </datalist>
</template>

<script setup>
defineProps({ modelValue: { type: String, default: '' } })
defineEmits(['update:modelValue'])

// Icons already used across the RESDO site, offered as quick picks.
const suggestions = [
  'arrow_forward', 'balance', 'call', 'check_circle', 'diamond', 'eco', 'favorite',
  'flight_takeoff', 'groups', 'handshake', 'health_and_safety', 'hub', 'image',
  'location_on', 'mail', 'map', 'mark_as_unread', 'payments', 'psychology', 'school',
  'support', 'target', 'verified', 'visibility', 'volunteer_activism', 'water_drop'
]
</script>
