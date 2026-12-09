import { Extension, type Editor } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion, { exitSuggestion, type SuggestionProps } from '@tiptap/suggestion';
import { resetMenu, type MenuItem, type SuggestionMenuState } from '../ui.svelte';

interface Options {
	name: string;
	char: string;
	menu: SuggestionMenuState;
	items: (query: string, editor: Editor) => MenuItem[];
	allowSpaces?: boolean;
}

/**
 * Generic "type a trigger character, get a filtered popup" extension. The popup itself is a Svelte
 * component (SuggestionPopup.svelte) that renders the shared `menu` state.
 */
export function createSuggestionMenu({ name, char, menu, items, allowSpaces }: Options) {
	const pluginKey = new PluginKey(name);
	return Extension.create({
		name,
		addProseMirrorPlugins() {
			return [
				Suggestion<MenuItem, MenuItem>({
					editor: this.editor,
					char,
					pluginKey,
					allowSpaces,
					// Never open inside code blocks or inline code.
					allow: ({ state, range }) => {
						const $from = state.doc.resolve(range.from);
						if ($from.parent.type.spec.code) return false;
						return !state.schema.marks.code?.isInSet($from.marks());
					},
					items: ({ query, editor }) => items(query, editor),
					command: ({ editor, range, props }) => props.run(editor, range),
					render: () => {
						const sync = (p: SuggestionProps<MenuItem, MenuItem>) => {
							if (p.query !== menu.query) menu.index = 0;
							menu.open = true;
							menu.query = p.query;
							menu.items = p.items;
							menu.index = Math.min(menu.index, Math.max(0, p.items.length - 1));
							menu.rect = p.clientRect?.() ?? null;
							menu.select = (i: number) => {
								const item = p.items[i];
								if (item) p.command(item);
							};
						};
						return {
							onStart: (p) => {
								menu.index = 0;
								sync(p);
							},
							onUpdate: sync,
							onExit: () => resetMenu(menu),
							onKeyDown: ({ event, view }) => {
								if (event.key === 'Escape') {
									exitSuggestion(view, pluginKey);
									resetMenu(menu);
									return true;
								}
								const n = menu.items.length;
								if (!menu.open || n === 0) return false;
								if (event.key === 'ArrowDown') {
									menu.index = (menu.index + 1) % n;
									return true;
								}
								if (event.key === 'ArrowUp') {
									menu.index = (menu.index - 1 + n) % n;
									return true;
								}
								if (event.key === 'Enter' || event.key === 'Tab') {
									menu.select?.(menu.index);
									return true;
								}
								return false;
							}
						};
					}
				})
			];
		}
	});
}

/** Rank items by how well they match a query (title prefix > word prefix > keyword > substring). */
export function filterItems(list: MenuItem[], query: string): MenuItem[] {
	const q = query.trim().toLowerCase();
	if (!q) return list;
	const score = (item: MenuItem) => {
		const t = item.title.toLowerCase();
		if (t.startsWith(q)) return 4;
		if (t.split(/\s+/).some((w) => w.startsWith(q))) return 3;
		if (item.keywords?.some((k) => k.startsWith(q))) return 2;
		if (t.includes(q) || item.keywords?.some((k) => k.includes(q))) return 1;
		return 0;
	};
	return list
		.map((item) => ({ item, s: score(item) }))
		.filter((x) => x.s > 0)
		.sort((a, b) => b.s - a.s)
		.map((x) => x.item);
}
