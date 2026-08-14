/**
 * Slug and excerpt derivation, mirroring the Go implementation in
 * internal/richtext so the editor can preview live what the server will store.
 * The server remains the source of truth — it re-derives both on save and adds
 * a numeric suffix if a slug is already taken.
 */

export function slugify(title) {
  return String(title || '')
    .toLowerCase()
    .trim()
    // Drop accents and any other non-ASCII so the slug stays clean in a URL.
    .replace(/[^\x00-\x7F]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
}

export function plainText(html) {
  return String(html || '')
    .replace(/<\/?(p|div|br|li|h[1-6]|blockquote|pre|tr)[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export function summarise(html, max = 180) {
  const text = plainText(html)
  if (text.length <= max) return text
  let cut = text.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  if (lastSpace > max / 2) cut = cut.slice(0, lastSpace)
  return cut.replace(/[ ,.;:]+$/, '') + '…'
}
