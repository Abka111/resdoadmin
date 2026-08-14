<template>
  <!-- Nested object: render its children inside a bordered group. -->
  <div v-if="field.type === 'group'" class="field">
    <div class="group">
      <div class="group__title">{{ field.label }}</div>
      <FieldRenderer
        v-for="child in field.fields"
        :key="child.key"
        :model="groupValue"
        :field="child"
      />
    </div>
  </div>

  <!-- Repeatable list of objects. -->
  <div v-else-if="field.type === 'list'" class="field">
    <label class="field__label">{{ field.label }}</label>

    <div v-for="(item, index) in listValue" :key="index" class="list-item">
      <div class="list-item__head">
        <span class="list-item__index">{{ index + 1 }}</span>
        <span class="list-item__name">{{ itemTitle(item, index) }}</span>
        <div class="list-item__tools">
          <button class="icon-btn" type="button" title="Move up" :disabled="index === 0" @click="move(index, -1)">
            <span class="material-symbols-outlined">arrow_upward</span>
          </button>
          <button class="icon-btn" type="button" title="Move down" :disabled="index === listValue.length - 1" @click="move(index, 1)">
            <span class="material-symbols-outlined">arrow_downward</span>
          </button>
          <button class="icon-btn" type="button" title="Duplicate" @click="duplicate(index)">
            <span class="material-symbols-outlined">content_copy</span>
          </button>
          <button class="icon-btn icon-btn--danger" type="button" title="Remove" @click="remove(index)">
            <span class="material-symbols-outlined">delete</span>
          </button>
        </div>
      </div>
      <div class="list-item__body">
        <FieldRenderer
          v-for="child in field.fields"
          :key="child.key"
          :model="item"
          :field="child"
        />
      </div>
    </div>

    <button class="btn btn--sm" type="button" @click="addItem">
      <span class="material-symbols-outlined">add</span> Add {{ singular }}
    </button>
    <p v-if="field.help" class="field__help">{{ field.help }}</p>
  </div>

  <!-- Repeatable list of plain strings (e.g. bullet points). -->
  <div v-else-if="field.type === 'stringlist'" class="field">
    <label class="field__label">{{ field.label }}</label>
    <div v-for="(_, index) in stringListValue" :key="index" class="row" style="margin-bottom: 6px">
      <input class="input" :value="stringListValue[index]" @input="setString(index, $event.target.value)" />
      <button class="icon-btn" type="button" title="Move up" :disabled="index === 0" @click="move(index, -1, stringListValue)">
        <span class="material-symbols-outlined">arrow_upward</span>
      </button>
      <button class="icon-btn" type="button" title="Move down" :disabled="index === stringListValue.length - 1" @click="move(index, 1, stringListValue)">
        <span class="material-symbols-outlined">arrow_downward</span>
      </button>
      <button class="icon-btn icon-btn--danger" type="button" title="Remove" @click="stringListValue.splice(index, 1)">
        <span class="material-symbols-outlined">delete</span>
      </button>
    </div>
    <button class="btn btn--sm" type="button" @click="stringListValue.push('')">
      <span class="material-symbols-outlined">add</span> Add line
    </button>
  </div>

  <!-- Leaf fields. -->
  <div v-else class="field">
    <label class="field__label" :for="inputId">{{ field.label }}</label>

    <ImageField
      v-if="field.type === 'image'"
      :model-value="stringValue"
      @update:model-value="write"
    />

    <IconField
      v-else-if="field.type === 'icon'"
      :model-value="stringValue"
      @update:model-value="write"
    />

    <select
      v-else-if="field.type === 'select'"
      :id="inputId"
      class="select"
      :value="stringValue"
      @change="write($event.target.value)"
    >
      <option v-for="option in field.options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>

    <textarea
      v-else-if="field.type === 'textarea' || field.type === 'html'"
      :id="inputId"
      class="textarea"
      :class="{ 'textarea--code': field.type === 'html' }"
      :rows="field.type === 'html' ? 4 : 3"
      :value="stringValue"
      @input="write($event.target.value)"
    ></textarea>

    <input
      v-else
      :id="inputId"
      class="input"
      :type="field.type === 'number' ? 'number' : 'text'"
      :list="field.type === 'link' ? 'resdo-link-suggestions' : undefined"
      :value="stringValue"
      @input="write($event.target.value)"
    />

    <p v-if="field.help" class="field__help">{{ field.help }}</p>
  </div>
</template>

<script setup>
import { computed, watchEffect } from 'vue'
import ImageField from './ImageField.vue'
import IconField from './IconField.vue'

const props = defineProps({
  /** The object this field lives on; edits are written straight into it. */
  model: { type: Object, required: true },
  field: { type: Object, required: true }
})

const inputId = computed(() => `f-${props.field.key}-${Math.random().toString(36).slice(2, 7)}`)

// Documents saved before a field existed simply have no value for it, so every
// accessor below creates the missing shape rather than rendering nothing.
watchEffect(() => {
  const { key, type } = props.field
  const current = props.model[key]
  if (type === 'group' && (current === undefined || current === null)) props.model[key] = {}
  else if ((type === 'list' || type === 'stringlist') && !Array.isArray(current)) props.model[key] = []
  else if (!['group', 'list', 'stringlist'].includes(type) && current === undefined) props.model[key] = ''
})

const groupValue = computed(() => props.model[props.field.key] ?? {})

const listValue = computed(() => {
  const value = props.model[props.field.key]
  return Array.isArray(value) ? value : []
})

const stringListValue = listValue

const stringValue = computed(() => {
  const value = props.model[props.field.key]
  return value === undefined || value === null ? '' : String(value)
})

const singular = computed(() => {
  const label = (props.field.label || 'item').toLowerCase()
  return label.endsWith('s') ? label.slice(0, -1) : label
})

function write(value) {
  props.model[props.field.key] = value
}

function setString(index, value) {
  stringListValue.value[index] = value
}

function itemTitle(item, index) {
  const key = props.field.item_label
  const value = key ? item?.[key] : ''
  return value ? String(value) : `Item ${index + 1}`
}

/** A fresh list entry shaped like the schema says, so every input renders. */
function blankItem(fields = []) {
  const item = {}
  for (const child of fields) {
    if (child.type === 'group') item[child.key] = blankItem(child.fields)
    else if (child.type === 'list' || child.type === 'stringlist') item[child.key] = []
    else if (child.type === 'select') item[child.key] = child.options?.[0]?.value ?? ''
    else item[child.key] = ''
  }
  return item
}

function addItem() {
  listValue.value.push(blankItem(props.field.fields))
}

function duplicate(index) {
  listValue.value.splice(index + 1, 0, JSON.parse(JSON.stringify(listValue.value[index])))
}

function remove(index) {
  listValue.value.splice(index, 1)
}

function move(index, delta, target = listValue.value) {
  const next = index + delta
  if (next < 0 || next >= target.length) return
  const [entry] = target.splice(index, 1)
  target.splice(next, 0, entry)
}
</script>
