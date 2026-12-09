import { Editor, type JSONContent } from '@tiptap/core';
import DOMPurify from 'dompurify';
import { buildExtensions } from './extensions/index';
import { storage } from '#lib/storage/index.ts';
import { assetToDataUrl, blobToDataUrl, isAssetRef } from '#lib/storage/assets.ts';
import { documents } from '#lib/stores/documents.svelte.ts';
import type { AssetMeta, DocRecord } from '#lib/types.ts';

/** Run `fn` against a throw-away editor (no DOM mounted) loaded with `content`. */
function withHeadless<T>(
	content: JSONContent | string | null,
	fn: (e: Editor) => T,
	asMarkdown = false
): T {
	const editor = new Editor({ extensions: buildExtensions({ headless: true }) });
	try {
		if (content) {
			editor.commands.setContent(content, asMarkdown ? { contentType: 'markdown' } : {});
		}
		return fn(editor);
	} finally {
		editor.destroy();
	}
}

/** Resolve a document record to editor JSON, converting pending markdown if needed. */
export function docJSON(doc: DocRecord): JSONContent | null {
	if (doc.content) return doc.content;
	if (doc.pendingMarkdown) return markdownToJSON(doc.pendingMarkdown);
	return null;
}

export function markdownToJSON(md: string): JSONContent {
	return withHeadless(md, (e) => e.getJSON(), true);
}

export function htmlToJSON(html: string): JSONContent {
	const clean = DOMPurify.sanitize(html, { ADD_ATTR: ['data-type', 'data-callout', 'data-align'] });
	return withHeadless(clean, (e) => e.getJSON());
}

interface Heading {
	level: number;
	text: string;
	id: string | null;
}

function collectHeadings(json: JSONContent | null): Heading[] {
	const out: Heading[] = [];
	const text = (n: JSONContent): string => n.text ?? (n.content ?? []).map(text).join('');
	const walk = (n: JSONContent) => {
		if (n.type === 'heading') {
			out.push({ level: n.attrs?.level ?? 1, text: text(n), id: n.attrs?.id ?? null });
		}
		n.content?.forEach(walk);
	};
	if (json) walk(json);
	return out.filter((h) => h.text.trim());
}

/** Collect every `asset:` reference used by a document. */
export function collectAssetRefs(json: JSONContent | null): string[] {
	const refs = new Set<string>();
	const walk = (n: JSONContent) => {
		const src = n.attrs?.src;
		if (typeof src === 'string' && isAssetRef(src)) refs.add(src);
		if (typeof n.attrs?.cover === 'string' && isAssetRef(n.attrs.cover)) refs.add(n.attrs.cover);
		n.content?.forEach(walk);
	};
	if (json) walk(json);
	return [...refs];
}

async function inlineAssets(text: string, json: JSONContent | null): Promise<string> {
	for (const ref of collectAssetRefs(json)) {
		const data = await assetToDataUrl(ref);
		if (data) text = text.split(ref).join(data);
	}
	return text;
}

export async function docToMarkdown(doc: DocRecord, { embedAssets = true } = {}): Promise<string> {
	const json = docJSON(doc);
	let md = withHeadless(json, (e) => e.getMarkdown());
	const headings = collectHeadings(json);
	const toc = headings
		.map((h) => `${'  '.repeat(Math.max(0, h.level - 1))}- [${h.text}](#${h.id ?? ''})`)
		.join('\n');
	md = md.replace(/^\[TOC\]$/gm, toc);
	const title = documents.displayTitle(doc);
	md = `# ${doc.icon ? doc.icon + ' ' : ''}${title}\n\n${md}`;
	return embedAssets ? inlineAssets(md, json) : md;
}

const escapeHtml = (s: string) =>
	s.replace(
		/[&<>"']/g,
		(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
	);

export async function docToHtml(doc: DocRecord): Promise<string> {
	const json = docJSON(doc);
	let body = withHeadless(json, (e) => e.getHTML());
	const headings = collectHeadings(json);
	const tocHtml = `<nav class="toc"><strong>Table of contents</strong><ul>${headings
		.map(
			(h) =>
				`<li style="margin-left:${(h.level - 1) * 1.2}rem"><a href="#${escapeHtml(h.id ?? '')}">${escapeHtml(h.text)}</a></li>`
		)
		.join('')}</ul></nav>`;
	body = body.replace(/<nav[^>]*data-toc-block[^>]*><\/nav>/g, tocHtml);
	body = await inlineAssets(body, json);
	const title = escapeHtml(documents.displayTitle(doc));
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>
body { font-family: system-ui, sans-serif; line-height: 1.65; max-width: 760px; margin: 3rem auto; padding: 0 1.25rem; color: #1f2328; }
img { max-width: 100%; height: auto; border-radius: 6px; }
img[data-align="center"] { display: block; margin-inline: auto; }
img[data-align="right"] { display: block; margin-left: auto; }
pre { background: #f6f8fa; padding: 1rem; border-radius: 8px; overflow: auto; }
code { font-family: ui-monospace, 'Fira Code', monospace; font-size: .9em; }
blockquote { border-left: 4px solid #d0d7de; margin: 0; padding-left: 1rem; color: #57606a; }
table { border-collapse: collapse; width: 100%; } td, th { border: 1px solid #d0d7de; padding: .4rem .6rem; text-align: left; }
th { background: #f6f8fa; }
.yo-callout { border-radius: 8px; padding: .75rem 1rem; background: #eef4ff; border: 1px solid #c8d8ff; margin: 1rem 0; }
.yo-callout[data-type="warning"] { background: #fff8e6; border-color: #f5d48b; }
.yo-callout[data-type="danger"] { background: #ffeef0; border-color: #f5b5bd; }
.yo-callout[data-type="success"] { background: #ecfdf3; border-color: #a6e3bf; }
.yo-callout[data-type="tip"] { background: #f3f0ff; border-color: #d4c8ff; }
.yo-attachment { border: 1px solid #d0d7de; border-radius: 8px; padding: .6rem .9rem; margin: .75rem 0; }
.toc { border: 1px solid #d0d7de; border-radius: 8px; padding: .75rem 1rem; } .toc ul { list-style: none; padding: 0; margin: .5rem 0 0; }
ul[data-type="taskList"] { list-style: none; padding-left: .25rem; } ul[data-type="taskList"] li { display: flex; gap: .5rem; }
mark { border-radius: 3px; padding: 0 2px; }
</style>
</head>
<body>
<h1>${doc.icon ? escapeHtml(doc.icon) + ' ' : ''}${title}</h1>
${body}
</body>
</html>`;
}

export function downloadText(filename: string, text: string, mime = 'text/plain') {
	const blob = new Blob([text], { type: `${mime};charset=utf-8` });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFilename(name: string) {
	return name.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'Untitled';
}

// ----- whole-workspace backup ----------------------------------------------------------------

interface Backup {
	format: 'youroffice-backup';
	version: 1;
	exportedAt: number;
	documents: DocRecord[];
	assets: (AssetMeta & { dataUrl: string })[];
}

export async function exportBackup(): Promise<string> {
	const metas = await storage.listDocuments();
	const docs: DocRecord[] = [];
	for (const m of metas) {
		const d = await storage.getDocument(m.id);
		if (d) docs.push(d);
	}
	const assets: Backup['assets'] = [];
	for (const meta of await storage.listAssets()) {
		const rec = await storage.getAsset(meta.id);
		if (rec) assets.push({ ...meta, dataUrl: await blobToDataUrl(rec.blob) });
	}
	const backup: Backup = {
		format: 'youroffice-backup',
		version: 1,
		exportedAt: Date.now(),
		documents: docs,
		assets
	};
	return JSON.stringify(backup);
}

async function restoreBackup(backup: Backup): Promise<DocRecord[]> {
	// Assets keep new ids, so rewrite references in the documents that use them.
	const remap = new Map<string, string>();
	for (const a of backup.assets ?? []) {
		const blob = await (await fetch(a.dataUrl)).blob();
		const meta = await storage.putAsset(blob, a.name);
		remap.set(`asset:${a.id}`, `asset:${meta.id}`);
	}
	const idMap = new Map<string, string>();
	const created: DocRecord[] = [];
	for (const d of backup.documents) {
		let json = JSON.stringify(d);
		for (const [from, to] of remap) json = json.split(from).join(to);
		const { id, createdAt: _c, updatedAt: _u, ...rest } = JSON.parse(json) as DocRecord;
		const doc = await documents.create({ ...rest, parentId: null });
		idMap.set(id, doc.id);
		created.push({ ...doc, parentId: d.parentId });
	}
	// Re-link parents and internal page links to the new ids.
	for (const doc of created) {
		let content = doc.content ? JSON.stringify(doc.content) : null;
		if (content) {
			for (const [from, to] of idMap) content = content.split(`/doc/${from}`).join(`/doc/${to}`);
		}
		await documents.update(
			doc.id,
			{
				parentId: doc.parentId ? (idMap.get(doc.parentId) ?? null) : null,
				content: content ? JSON.parse(content) : doc.content
			},
			false
		);
	}
	return created;
}

/**
 * Import files: Markdown/text become new pages, HTML is converted, and `.json` backups restore a
 * whole workspace. Returns the created documents.
 */
export async function importFiles(
	files: File[],
	parentId: string | null = null
): Promise<DocRecord[]> {
	const created: DocRecord[] = [];
	for (const file of files) {
		const text = await file.text();
		const base = file.name.replace(/\.[^.]+$/, '');
		if (/\.json$/i.test(file.name)) {
			const data = JSON.parse(text);
			if (data?.format !== 'youroffice-backup')
				throw new Error(`${file.name} is not a YourOffice backup`);
			created.push(...(await restoreBackup(data)));
		} else if (/\.html?$/i.test(file.name)) {
			const title = /<title>([^<]*)<\/title>/i.exec(text)?.[1]?.trim() || base;
			const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(text)?.[1] ?? text;
			created.push(await documents.create({ title, parentId, content: htmlToJSON(body) }));
		} else {
			// Markdown or plain text. Promote a leading "# Title" to the page title.
			let md = text.replace(/^﻿/, '');
			let title = base;
			const m = /^#\s+(.+)\s*\n+/.exec(md);
			if (m) {
				title = m[1].trim();
				md = md.slice(m[0].length);
			}
			created.push(await documents.create({ title, parentId, pendingMarkdown: md }));
		}
	}
	return created;
}

/** Plain text of a document, used for full-text search. */
export function docPlainText(doc: DocRecord): string {
	if (!doc.content) return doc.pendingMarkdown ?? '';
	const parts: string[] = [];
	const walk = (n: JSONContent) => {
		if (n.text) parts.push(n.text);
		n.content?.forEach(walk);
		if (n.type && n.type !== 'text') parts.push(' ');
	};
	walk(doc.content);
	return parts.join('').replace(/\s+/g, ' ');
}
