import type { Extensions } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TextStyleKit } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import Typography from '@tiptap/extension-typography';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import { CharacterCount, Focus, Placeholder } from '@tiptap/extensions';
import {
	TableOfContents,
	getHierarchicalIndexes,
	type TableOfContentData
} from '@tiptap/extension-table-of-contents';
import { Markdown } from '@tiptap/markdown';

import { YoImage } from './image';
import { FileAttachment } from './attachment';
import { Callout } from './callout';
import { TocBlock } from './toc-block';
import { CodeBlock } from './code-block';
import { Search } from './search';
import { FileDrop } from './file-drop';
import { AppShortcuts } from './shortcuts';
import { createSuggestionMenu } from './suggestion-menu';
import { pageItems, slashItems } from '../commands';
import { pageMenu, slashMenu } from '../ui.svelte';

export function slugify(text: string) {
	return (
		text
			.toLowerCase()
			.normalize('NFKD')
			.replace(/[̀-ͯ]/g, '')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 48) || 'section'
	);
}

interface BuildOptions {
	onTocUpdate?: (items: TableOfContentData) => void;
	/** Plain extensions only (no UI-bound menus) — used for headless export/import. */
	headless?: boolean;
}

export function buildExtensions({ onTocUpdate, headless = false }: BuildOptions = {}): Extensions {
	const extensions: Extensions = [
		StarterKit.configure({
			codeBlock: false,
			heading: { levels: [1, 2, 3, 4] },
			dropcursor: { width: 3, class: 'yo-dropcursor' },
			link: {
				openOnClick: false,
				autolink: true,
				linkOnPaste: true,
				defaultProtocol: 'https',
				HTMLAttributes: { rel: 'noopener noreferrer', target: null }
			}
		}),
		TextStyleKit,
		Highlight.configure({ multicolor: true }),
		TextAlign.configure({ types: ['heading', 'paragraph'] }),
		Subscript,
		Superscript,
		Typography,
		TaskList,
		TaskItem.configure({ nested: true }),
		TableKit.configure({ table: { resizable: true, lastColumnResizable: true } }),
		CharacterCount,
		TableOfContents.configure({
			// Readable, stable anchors: slug plus a short suffix to keep them unique.
			getId: (text) =>
				`${text.trim().length >= 4 ? slugify(text) : 'section'}-${Math.random().toString(36).slice(2, 6)}`,
			getIndex: getHierarchicalIndexes,
			scrollParent: () => document.querySelector('[data-editor-scroll]') ?? window,
			onUpdate: (items) => onTocUpdate?.(items)
		}),
		Markdown.configure({ markedOptions: { gfm: true, breaks: false } }),
		YoImage,
		FileAttachment,
		Callout,
		TocBlock,
		CodeBlock
	];

	if (!headless) {
		extensions.push(
			Placeholder.configure({
				placeholder: ({ node }) =>
					node.type.name === 'heading'
						? `Heading ${node.attrs.level}`
						: "Type '/' for commands, '[[' to link a page…",
				showOnlyCurrent: true
			}),
			Focus.configure({ className: 'has-focus', mode: 'shallowest' }),
			Search,
			FileDrop,
			AppShortcuts,
			createSuggestionMenu({
				name: 'slashMenu',
				char: '/',
				menu: slashMenu,
				items: (q) => slashItems(q)
			}),
			createSuggestionMenu({
				name: 'pageMenu',
				char: '[[',
				menu: pageMenu,
				items: pageItems,
				allowSpaces: true
			})
		);
	}
	return extensions;
}
