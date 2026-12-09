import type { Editor } from '@tiptap/core';
import {
	Calendar,
	CircleCheck,
	FilePlus,
	FileText,
	Heading1,
	Heading2,
	Heading3,
	Image,
	ImagePlus,
	Info,
	Lightbulb,
	List,
	ListOrdered,
	ListTodo,
	ListTree,
	Minus,
	OctagonX,
	Paperclip,
	Pilcrow,
	Quote,
	SquareCode,
	Table,
	TriangleAlert
} from '@lucide/svelte';
import { documents } from '#lib/stores/documents.svelte.ts';
import { insertFiles, pickFiles } from './files';
import { filterItems } from './extensions/suggestion-menu';
import { editorUi, type MenuItem } from './ui.svelte';

export const SLASH_ITEMS: MenuItem[] = [
	{
		id: 'text',
		title: 'Text',
		description: 'Plain paragraph',
		icon: Pilcrow,
		group: 'Basic blocks',
		keywords: ['paragraph', 'p'],
		run: (e, r) => e.chain().focus().deleteRange(r).setParagraph().run()
	},
	{
		id: 'h1',
		title: 'Heading 1',
		description: 'Large section heading',
		icon: Heading1,
		group: 'Basic blocks',
		keywords: ['title', 'h1', '#'],
		run: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 1 }).run()
	},
	{
		id: 'h2',
		title: 'Heading 2',
		description: 'Medium section heading',
		icon: Heading2,
		group: 'Basic blocks',
		keywords: ['subtitle', 'h2', '##'],
		run: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 2 }).run()
	},
	{
		id: 'h3',
		title: 'Heading 3',
		description: 'Small section heading',
		icon: Heading3,
		group: 'Basic blocks',
		keywords: ['h3', '###'],
		run: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 3 }).run()
	},
	{
		id: 'bullet',
		title: 'Bulleted list',
		description: 'Simple bulleted list',
		icon: List,
		group: 'Basic blocks',
		keywords: ['ul', 'unordered', '-'],
		run: (e, r) => e.chain().focus().deleteRange(r).toggleBulletList().run()
	},
	{
		id: 'numbered',
		title: 'Numbered list',
		description: 'List with numbering',
		icon: ListOrdered,
		group: 'Basic blocks',
		keywords: ['ol', 'ordered', '1.'],
		run: (e, r) => e.chain().focus().deleteRange(r).toggleOrderedList().run()
	},
	{
		id: 'todo',
		title: 'To-do list',
		description: 'Track tasks with checkboxes',
		icon: ListTodo,
		group: 'Basic blocks',
		keywords: ['task', 'checkbox', 'check', '[]'],
		run: (e, r) => e.chain().focus().deleteRange(r).toggleTaskList().run()
	},
	{
		id: 'quote',
		title: 'Quote',
		description: 'Capture a quotation',
		icon: Quote,
		group: 'Basic blocks',
		keywords: ['blockquote', '>'],
		run: (e, r) => e.chain().focus().deleteRange(r).toggleBlockquote().run()
	},
	{
		id: 'code',
		title: 'Code block',
		description: 'Code with syntax highlighting',
		icon: SquareCode,
		group: 'Basic blocks',
		keywords: ['pre', 'snippet', '```'],
		run: (e, r) => e.chain().focus().deleteRange(r).toggleCodeBlock().run()
	},
	{
		id: 'divider',
		title: 'Divider',
		description: 'Visual separator',
		icon: Minus,
		group: 'Basic blocks',
		keywords: ['hr', 'rule', 'line', '---'],
		run: (e, r) => e.chain().focus().deleteRange(r).setHorizontalRule().run()
	},
	{
		id: 'table',
		title: 'Table',
		description: '3 × 3 table with header row',
		icon: Table,
		group: 'Basic blocks',
		keywords: ['grid', 'rows', 'columns'],
		run: (e, r) =>
			e.chain().focus().deleteRange(r).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
	},
	{
		id: 'callout-note',
		title: 'Callout',
		description: 'Highlighted note box',
		icon: Info,
		group: 'Callouts',
		keywords: ['note', 'info', 'admonition'],
		run: (e, r) => e.chain().focus().deleteRange(r).setCallout('note').run()
	},
	{
		id: 'callout-tip',
		title: 'Tip callout',
		icon: Lightbulb,
		group: 'Callouts',
		keywords: ['hint', 'idea'],
		run: (e, r) => e.chain().focus().deleteRange(r).setCallout('tip').run()
	},
	{
		id: 'callout-warning',
		title: 'Warning callout',
		icon: TriangleAlert,
		group: 'Callouts',
		keywords: ['caution', 'alert'],
		run: (e, r) => e.chain().focus().deleteRange(r).setCallout('warning').run()
	},
	{
		id: 'callout-danger',
		title: 'Danger callout',
		icon: OctagonX,
		group: 'Callouts',
		keywords: ['error', 'stop'],
		run: (e, r) => e.chain().focus().deleteRange(r).setCallout('danger').run()
	},
	{
		id: 'callout-success',
		title: 'Success callout',
		icon: CircleCheck,
		group: 'Callouts',
		keywords: ['done', 'important'],
		run: (e, r) => e.chain().focus().deleteRange(r).setCallout('success').run()
	},
	{
		id: 'image-upload',
		title: 'Image',
		description: 'Upload from your computer',
		icon: ImagePlus,
		group: 'Media',
		keywords: ['picture', 'photo', 'upload', 'img'],
		run: async (e, r) => {
			e.chain().focus().deleteRange(r).run();
			const files = await pickFiles('image/*');
			if (files.length) await insertFiles(e, files);
		}
	},
	{
		id: 'image-url',
		title: 'Image from URL',
		description: 'Embed an image link',
		icon: Image,
		group: 'Media',
		keywords: ['picture', 'link', 'embed'],
		run: (e, r) => {
			e.chain().focus().deleteRange(r).run();
			editorUi.imageDialog = true;
		}
	},
	{
		id: 'file',
		title: 'File attachment',
		description: 'Upload a document or any file',
		icon: Paperclip,
		group: 'Media',
		keywords: ['upload', 'pdf', 'doc', 'attachment'],
		run: async (e, r) => {
			e.chain().focus().deleteRange(r).run();
			const files = await pickFiles('*/*');
			if (files.length) await insertFiles(e, files);
		}
	},
	{
		id: 'toc',
		title: 'Table of contents',
		description: 'Linked outline of headings',
		icon: ListTree,
		group: 'Advanced',
		keywords: ['toc', 'outline', 'index'],
		run: (e, r) => e.chain().focus().deleteRange(r).insertTableOfContents().run()
	},
	{
		id: 'page-link',
		title: 'Link to page',
		description: 'Reference another page',
		icon: FileText,
		group: 'Advanced',
		keywords: ['mention', 'reference', '[['],
		run: (e, r) => e.chain().focus().deleteRange(r).insertContent('[[').run()
	},
	{
		id: 'subpage',
		title: 'New sub-page',
		description: 'Create a nested page and link it',
		icon: FilePlus,
		group: 'Advanced',
		keywords: ['page', 'child', 'nested'],
		run: async (e, r) => {
			const parentId = currentDocId?.() ?? null;
			const doc = await documents.create({ parentId, title: 'Untitled' });
			e.chain()
				.focus()
				.deleteRange(r)
				.insertContent([
					{
						type: 'text',
						text: `📄 ${documents.displayTitle(doc)}`,
						marks: [{ type: 'link', attrs: { href: `/doc/${doc.id}` } }]
					},
					{ type: 'text', text: ' ' }
				])
				.run();
		}
	},
	{
		id: 'date',
		title: "Today's date",
		description: new Date().toLocaleDateString(),
		icon: Calendar,
		group: 'Advanced',
		keywords: ['now', 'time', 'today'],
		run: (e, r) =>
			e
				.chain()
				.focus()
				.deleteRange(r)
				.insertContent(
					new Date().toLocaleDateString(undefined, {
						weekday: 'long',
						year: 'numeric',
						month: 'long',
						day: 'numeric'
					})
				)
				.run()
	}
];

/** Lets commands know which document is open (for nested pages). Set by the editor page. */
let currentDocId: (() => string | null) | null = null;
export function setCurrentDocResolver(fn: () => string | null) {
	currentDocId = fn;
}

export function slashItems(query: string): MenuItem[] {
	return filterItems(SLASH_ITEMS, query).slice(0, 30);
}

export function pageItems(query: string, _editor: Editor): MenuItem[] {
	const q = query.trim().toLowerCase();
	const current = currentDocId?.();
	const pages = documents.active
		.filter((d) => d.id !== current)
		.filter((d) => !q || documents.displayTitle(d).toLowerCase().includes(q))
		.sort((a, b) => b.updatedAt - a.updatedAt)
		.slice(0, 8);

	const linkTo = (id: string, title: string, icon: string): MenuItem['run'] => {
		return (e, r) =>
			e
				.chain()
				.focus()
				.deleteRange(r)
				.insertContent([
					{
						type: 'text',
						text: `${icon || '📄'} ${title}`,
						marks: [{ type: 'link', attrs: { href: `/doc/${id}` } }]
					},
					{ type: 'text', text: ' ' }
				])
				.run();
	};

	const items: MenuItem[] = pages.map((d) => ({
		id: d.id,
		title: documents.displayTitle(d),
		glyph: d.icon || '📄',
		description: documents
			.breadcrumbs(d.id)
			.map((p) => documents.displayTitle(p))
			.join(' / '),
		group: 'Pages',
		run: linkTo(d.id, documents.displayTitle(d), d.icon)
	}));

	if (q) {
		items.push({
			id: '__new',
			title: `Create “${query.trim()}”`,
			description: 'New page linked here',
			icon: FilePlus,
			group: 'New',
			run: async (e, r) => {
				const doc = await documents.create({ title: query.trim(), parentId: current ?? null });
				linkTo(doc.id, doc.title, doc.icon)(e, r);
			}
		});
	}
	return items;
}
