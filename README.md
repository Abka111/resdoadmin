# RESDO Admin

The content management panel for the [RESDO](https://resdoeth.org) website.
Vue 3 + Vite, talking to the RESDO content API at
`https://backend.resdoeth.org`.

Everything on the public site — hero copy, images, impact figures, programme
cards, gallery photos, contact details, form labels and SEO descriptions — is
edited here. The site header and footer are deliberately left as code.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
```

By default it talks to a backend on `http://localhost:8080`. Point it somewhere
else with a `.env.local`:

```
VITE_API_BASE=https://backend.resdoeth.org
VITE_SITE_BASE=https://resdoeth.org
```

`.env.production` already holds the live values and is used by `npm run build`,
which emits static files into `dist/`.

## How the editors work

The panel does not hard-code any form. On sign-in it fetches a field schema
from the backend (`GET /api/v1/admin/schema`) and builds every editor from it,
so **a new editable field is added by editing the backend's `schema.json` — no
changes in this repo.**

`src/components/FieldRenderer.vue` renders one field and recurses, supporting:

| Type | Editor |
| --- | --- |
| `text`, `textarea`, `number` | plain inputs |
| `html` | monospace input for headings with inline markup |
| `image` | preview, media-library picker, direct upload |
| `icon` | Material Symbols name with a live preview |
| `link` | path input |
| `select` | dropdown from schema options |
| `group` | nested object, rendered as a bordered block |
| `list` | repeatable objects — add, reorder, duplicate, delete |
| `stringlist` | repeatable plain lines |

Other screens: dashboard, media library (drag-drop upload), contact-message
inbox, and account/administrator settings. Each page editor also has version
history, a reset-to-original action, and a raw-JSON escape hatch.

## Layout

Desktop gets a sidebar. Below 1024px the sidebar is replaced by an app-style
bottom tab bar — Home, Pages, Media, Inbox, Settings — with a bottom sheet for
choosing which page to edit.

## Structure

```
src/
  lib/          api client, session, toasts, shared state
  components/   FieldRenderer, ImageField, IconField, MediaPicker, nav
  views/        Login, Dashboard, PageEditor, MediaLibrary, Messages, Settings
  styles.css    design tokens and all component styling
```

## Deploying

`npm run build` produces a static `dist/` — serve it from any web host. The
origin it is served from must be listed in the backend's
`RESDO_ALLOWED_ORIGINS`, or the browser will block its API calls.
