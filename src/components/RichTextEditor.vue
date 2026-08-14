<template>
  <div class="editor" :class="{ 'editor--focused': focused }">
    <div class="editor__toolbar">
      <button
        v-for="tool in tools"
        :key="tool.name"
        type="button"
        class="editor__tool"
        :class="{ 'editor__tool--on': tool.active?.() }"
        :title="tool.title"
        :aria-label="tool.title"
        @click="tool.run"
      >
        <span class="material-symbols-outlined">{{ tool.icon }}</span>
      </button>

      <span class="editor__divider"></span>

      <button type="button" class="editor__tool" title="Insert link" @click="promptLink">
        <span class="material-symbols-outlined">link</span>
      </button>
      <button
        type="button"
        class="editor__tool"
        title="Remove link"
        :disabled="!editor?.isActive('link')"
        @click="editor.chain().focus().unsetLink().run()"
      >
        <span class="material-symbols-outlined">link_off</span>
      </button>
      <button type="button" class="editor__tool" title="Insert image" @click="picking = true">
        <span class="material-symbols-outlined">image</span>
      </button>

      <span class="editor__divider"></span>

      <button type="button" class="editor__tool" title="Undo" @click="editor.chain().focus().undo().run()">
        <span class="material-symbols-outlined">undo</span>
      </button>
      <button type="button" class="editor__tool" title="Redo" @click="editor.chain().focus().redo().run()">
        <span class="material-symbols-outlined">redo</span>
      </button>
      <button type="button" class="editor__tool" title="Clear formatting" @click="editor.chain().focus().unsetAllMarks().clearNodes().run()">
        <span class="material-symbols-outlined">format_clear</span>
      </button>

      <span class="spacer"></span>
      <span class="editor__count">{{ wordCount }} words</span>
    </div>

    <EditorContent :editor="editor" class="editor__surface" />
  </div>

  <MediaPicker v-if="picking" @close="picking = false" @pick="insertImage" />
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import MediaPicker from './MediaPicker.vue'
import { api } from '../lib/api'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Write the story…' }
})
const emit = defineEmits(['update:modelValue', 'update:json'])

const focused = ref(false)
const picking = ref(false)
const wordCount = ref(0)

const editor = new Editor({
  content: props.modelValue || '',
  extensions: [
    // StarterKit v3 already bundles Link and Underline, so they are configured
    // here rather than added again (which would duplicate the extensions).
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener' } }
    }),
    Image.configure({ HTMLAttributes: { loading: 'lazy' } }),
    Placeholder.configure({ placeholder: props.placeholder })
  ],
  onUpdate({ editor }) {
    emit('update:modelValue', editor.isEmpty ? '' : editor.getHTML())
    emit('update:json', JSON.stringify(editor.getJSON()))
    wordCount.value = countWords(editor.getText())
  },
  onFocus() {
    focused.value = true
  },
  onBlur() {
    focused.value = false
  }
})

wordCount.value = countWords(editor.getText())

// Only push external changes in (e.g. loading a post), never the editor's own
// output, which would move the caret on every keystroke.
watch(
  () => props.modelValue,
  (value) => {
    if (!editor || editor.isDestroyed) return
    if ((value || '') !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false })
      wordCount.value = countWords(editor.getText())
    }
  }
)

const tools = [
  { name: 'bold', icon: 'format_bold', title: 'Bold', run: () => editor.chain().focus().toggleBold().run(), active: () => editor.isActive('bold') },
  { name: 'italic', icon: 'format_italic', title: 'Italic', run: () => editor.chain().focus().toggleItalic().run(), active: () => editor.isActive('italic') },
  { name: 'underline', icon: 'format_underlined', title: 'Underline', run: () => editor.chain().focus().toggleUnderline().run(), active: () => editor.isActive('underline') },
  { name: 'strike', icon: 'strikethrough_s', title: 'Strikethrough', run: () => editor.chain().focus().toggleStrike().run(), active: () => editor.isActive('strike') },
  { name: 'h2', icon: 'format_h2', title: 'Heading', run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: () => editor.isActive('heading', { level: 2 }) },
  { name: 'h3', icon: 'format_h3', title: 'Sub-heading', run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: () => editor.isActive('heading', { level: 3 }) },
  { name: 'bullet', icon: 'format_list_bulleted', title: 'Bullet list', run: () => editor.chain().focus().toggleBulletList().run(), active: () => editor.isActive('bulletList') },
  { name: 'ordered', icon: 'format_list_numbered', title: 'Numbered list', run: () => editor.chain().focus().toggleOrderedList().run(), active: () => editor.isActive('orderedList') },
  { name: 'quote', icon: 'format_quote', title: 'Quote', run: () => editor.chain().focus().toggleBlockquote().run(), active: () => editor.isActive('blockquote') },
  { name: 'code', icon: 'code', title: 'Code block', run: () => editor.chain().focus().toggleCodeBlock().run(), active: () => editor.isActive('codeBlock') },
  { name: 'rule', icon: 'horizontal_rule', title: 'Divider', run: () => editor.chain().focus().setHorizontalRule().run() }
]

function promptLink() {
  const current = editor.getAttributes('link').href || ''
  const url = window.prompt('Link address (leave empty to remove):', current)
  if (url === null) return
  if (url.trim() === '') {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    return
  }
  // A bare domain would otherwise be treated as a relative path.
  const href = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(url.trim()) ? url.trim() : `https://${url.trim()}`
  editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
}

function insertImage(url) {
  picking.value = false
  const alt = window.prompt('Describe this image (for screen readers):', '') || ''
  editor.chain().focus().setImage({ src: url, alt }).run()
}

function countWords(text) {
  const trimmed = (text || '').trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

// Exposed so the post editor can show what a reader would see.
defineExpose({ getHTML: () => editor.getHTML(), mediaUrl: api.mediaUrl })

onBeforeUnmount(() => editor?.destroy())
</script>
