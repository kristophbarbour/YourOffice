import type { Editor, Range } from '@tiptap/core';

/** Shared, reactive UI state that editor extensions write and Svelte components render. */

export interface MenuItem {
	id: string;
	title: string;
	description?: string;
	/** Lucide icon component. */
	icon?: unknown;
	/** Emoji/text shown instead of an icon. */
	glyph?: string;
	group?: string;
	keywords?: string[];
	run: (editor: Editor, range: Range) => void;
}

export interface SuggestionMenuState {
	open: boolean;
	items: MenuItem[];
	index: number;
	rect: DOMRect | null;
	query: string;
	/** Executes the item at the given index. */
	select: ((index: number) => void) | null;
}

const empty = (): SuggestionMenuState => ({
	open: false,
	items: [],
	index: 0,
	rect: null,
	query: '',
	select: null
});

export const slashMenu: SuggestionMenuState = $state(empty());
export const pageMenu: SuggestionMenuState = $state(empty());

export function resetMenu(menu: SuggestionMenuState) {
	Object.assign(menu, empty());
}

/** Commands the editor can ask the surrounding page to perform (open dialogs, etc). */
export const editorUi = $state({
	linkDialog: false,
	imageDialog: false,
	findOpen: false,
	shortcutsOpen: false,
	historyOpen: false,
	/** Bumped by Mod-S; the page listens and saves a version. */
	saveVersionRequest: 0
});
