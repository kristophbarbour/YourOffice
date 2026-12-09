import type { JSONContent } from '@tiptap/core';

export type PageFont = 'sans' | 'serif' | 'mono';

/** Lightweight document information used for listings (sidebar, search, links). */
export interface DocMeta {
	id: string;
	title: string;
	/** Emoji shown next to the title. */
	icon: string;
	/** Cover: a CSS background value (gradient) or an `asset:<id>` / http(s) image reference. */
	cover: string | null;
	parentId: string | null;
	favorite: boolean;
	/** Timestamp when moved to the trash, or null when active. */
	trashedAt: number | null;
	createdAt: number;
	updatedAt: number;
	font: PageFont;
	fullWidth: boolean;
	smallText: boolean;
}

/** A full document: metadata plus editor content. */
export interface DocRecord extends DocMeta {
	/** ProseMirror JSON produced by the editor. */
	content: JSONContent | null;
	/**
	 * Markdown waiting to be converted into editor content. Imports and seeded documents set this;
	 * the editor converts it on first open and clears it.
	 */
	pendingMarkdown?: string | null;
}

export interface DocVersion {
	id: string;
	docId: string;
	title: string;
	label: string | null;
	createdAt: number;
	content: JSONContent | null;
}

export interface AssetMeta {
	id: string;
	name: string;
	type: string;
	size: number;
	createdAt: number;
}

export type ColorMode = 'light' | 'dark' | 'system';
