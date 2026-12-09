# YourOffice

A Notion / lightweight Google Docs style document editor built with **Svelte 5**, **SvelteKit**,
**Skeleton** (theming) and **Lucide** (icons) on top of the **TipTap 3** (ProseMirror) editor.
Everything is stored in the browser for now; storage sits behind a provider interface so a
Google Drive back-end can be plugged in later.

## Features

**Writing & formatting**

- Rich text: bold, italic, underline, strikethrough, inline code, sub/superscript, highlight colours, text colours
- Font family (16 web/system fonts), font size (stepper + presets), line spacing, alignment
- Headings (H1–H4), bulleted / numbered / nested task lists, quotes, dividers, callouts (note, tip, warning, danger, success)
- Code blocks with syntax highlighting and a language picker
- Tables with resizable columns, header rows/columns, merge/split cells, add/remove rows & columns
- Markdown shortcuts while typing (`#`, `-`, `1.`, `[ ]`, `>`, ` ``` `, `---`, `**bold**`, …) and smart typography
- `/` command menu for inserting any block, floating bubble toolbar on selection

**Media, files & references**

- Images: upload, paste, drag & drop or insert by URL; drag handles to resize, align left/centre/right, alt text
- File attachments: any document (PDF, Word, spreadsheet, zip…) becomes a card with Open / Download
- Links to web pages, to other pages (`[[` or the link dialog), to headings in the page, or to uploaded files
- `Ctrl/⌘ + click` follows links; a link bubble shows where a link points, with open / copy / edit / remove

**Structure & navigation**

- Live table of contents block (insert with `/toc`), plus a sticky outline panel with scroll-spy
- Nested pages (sub-pages) in a sidebar tree with drag & drop to re-parent, favourites, rename, duplicate
- Trash with restore / permanent delete, breadcrumbs, recent pages on the home screen
- Quick search (`Ctrl/⌘ + P`) across page titles and content

**Document tools**

- Autosave with status indicator, version history (`Ctrl/⌘ + S` to save a named version, automatic snapshots, preview and restore)
- Find & replace with match case (`Ctrl/⌘ + F`)
- Word / character count and reading time
- Page icon (emoji), cover (gradients or uploaded image), page font (sans / serif / mono), small text, full width, focus mode
- Export to Markdown (images embedded), HTML, print / PDF, copy as Markdown
- Import Markdown, text and HTML files; full workspace backup & restore (JSON, includes files)

**Theming**

- All 24 Skeleton themes plus light / dark / system mode, switchable from **Settings & themes**

## Storage

| What                             | Where                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Pages, metadata, version history | `localStorage` (`yo:*` keys)                                                                    |
| Uploaded images and files        | IndexedDB (`youroffice-assets`) — browser-local like `localStorage`, but sized for binary files |

Documents reference stored files as `asset:<id>` URLs, so content stays small and portable.

All persistence goes through the async `StorageProvider` interface in
[`src/lib/storage/provider.ts`](src/lib/storage/provider.ts). To add Google Drive (or any other
back-end), implement that interface and swap the instance exported from
[`src/lib/storage/index.ts`](src/lib/storage/index.ts) — no UI changes are needed.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # type-check (svelte-check)
npm run build      # static SPA in ./build (adapter-static, index.html fallback)
npm run preview
```

The build is a static single-page app; host `build/` anywhere that serves `index.html` for unknown paths.

## Project layout

```
src/
  lib/
    storage/        StorageProvider interface, local implementation, asset helpers
    stores/         documents, settings, toasts (Svelte 5 runes)
    editor/
      extensions/   custom TipTap extensions: image, attachment, callout, TOC block,
                    code block, find & replace, file drop, slash + page-link menus
      commands.ts   slash-command catalogue and page-link suggestions
      transfer.ts   Markdown / HTML import & export, backups
      editor.css    theme-aware content styles
    components/
      editor/       DocumentView, Toolbar, bubbles, outline, find bar, header
      dialogs/      link, image, history, search, settings, shortcuts
      layout/       sidebar and page tree
  routes/           / (home) and /doc/[id]
```

## Keyboard shortcuts

Press `Ctrl/⌘ + /` in the app for the full list. Highlights: `/` commands, `[[` page link,
`Ctrl/⌘ + K` link, `Ctrl/⌘ + F` find, `Ctrl/⌘ + S` save version, `Ctrl/⌘ + P` search,
`Ctrl/⌘ + Alt + N` new page, `Ctrl/⌘ + \` toggle sidebar.
