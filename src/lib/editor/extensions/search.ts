import { Extension } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface SearchResult {
	from: number;
	to: number;
}

export interface SearchStorage {
	term: string;
	caseSensitive: boolean;
	results: SearchResult[];
	index: number;
}

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		search: {
			setSearchTerm: (term: string) => ReturnType;
			setSearchCaseSensitive: (value: boolean) => ReturnType;
			nextSearchResult: () => ReturnType;
			previousSearchResult: () => ReturnType;
			replaceSearchResult: (replacement: string) => ReturnType;
			replaceAllSearchResults: (replacement: string) => ReturnType;
			clearSearch: () => ReturnType;
		};
	}
	interface Storage {
		search: SearchStorage;
	}
}

const key = new PluginKey<DecorationSet>('yoSearch');

function escapeRegExp(s: string) {
	return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Find matches inside each text block, mapping string offsets back to document positions. */
function find(doc: PMNode, term: string, caseSensitive: boolean): SearchResult[] {
	if (!term) return [];
	const re = new RegExp(escapeRegExp(term), caseSensitive ? 'g' : 'gi');
	const results: SearchResult[] = [];
	doc.descendants((node, pos) => {
		if (!node.isTextblock) return true;
		let text = '';
		node.forEach((child) => {
			// Non-text inline nodes occupy exactly one position; keep offsets aligned.
			text += child.isText ? child.text : '￼'.repeat(child.nodeSize);
		});
		for (const m of text.matchAll(re)) {
			const from = pos + 1 + (m.index ?? 0);
			results.push({ from, to: from + m[0].length });
		}
		return false;
	});
	return results;
}

export const Search = Extension.create<object, SearchStorage>({
	name: 'search',

	addStorage() {
		return { term: '', caseSensitive: false, results: [], index: 0 };
	},

	addCommands() {
		const refresh = (tr: import('@tiptap/pm/state').Transaction) => tr.setMeta(key, true);
		const focusResult = (
			{ tr, dispatch, editor }: import('@tiptap/core').CommandProps,
			index: number
		) => {
			const s = editor.storage.search;
			if (!s.results.length) return false;
			s.index = (index + s.results.length) % s.results.length;
			const r = s.results[s.index];
			if (dispatch) {
				tr.setSelection(TextSelection.create(tr.doc, r.from, r.to));
				refresh(tr);
				requestAnimationFrame(() => {
					editor.view.dom
						.querySelector('.yo-search-current')
						?.scrollIntoView({ block: 'center', behavior: 'smooth' });
				});
			}
			return true;
		};

		return {
			setSearchTerm:
				(term) =>
				({ tr, editor, dispatch }) => {
					const s = editor.storage.search;
					s.term = term;
					s.index = 0;
					if (dispatch) refresh(tr);
					return true;
				},
			setSearchCaseSensitive:
				(value) =>
				({ tr, editor, dispatch }) => {
					editor.storage.search.caseSensitive = value;
					if (dispatch) refresh(tr);
					return true;
				},
			nextSearchResult: () => (props) => focusResult(props, props.editor.storage.search.index + 1),
			previousSearchResult: () => (props) =>
				focusResult(props, props.editor.storage.search.index - 1),
			replaceSearchResult:
				(replacement) =>
				({ tr, editor, dispatch }) => {
					const s = editor.storage.search;
					const r = s.results[s.index];
					if (!r) return false;
					if (dispatch) {
						if (replacement) tr.insertText(replacement, r.from, r.to);
						else tr.delete(r.from, r.to);
						refresh(tr);
					}
					return true;
				},
			replaceAllSearchResults:
				(replacement) =>
				({ tr, editor, dispatch }) => {
					const s = editor.storage.search;
					if (!s.results.length) return false;
					if (dispatch) {
						// Replace back-to-front so earlier positions stay valid.
						for (const r of [...s.results].reverse()) {
							if (replacement) tr.insertText(replacement, r.from, r.to);
							else tr.delete(r.from, r.to);
						}
						refresh(tr);
					}
					return true;
				},
			clearSearch:
				() =>
				({ tr, editor, dispatch }) => {
					Object.assign(editor.storage.search, { term: '', results: [], index: 0 });
					if (dispatch) refresh(tr);
					return true;
				}
		};
	},

	addProseMirrorPlugins() {
		const storage = this.storage;
		return [
			new Plugin<DecorationSet>({
				key,
				state: {
					init: () => DecorationSet.empty,
					apply(tr, old) {
						if (!tr.docChanged && !tr.getMeta(key)) return old.map(tr.mapping, tr.doc);
						storage.results = find(tr.doc, storage.term, storage.caseSensitive);
						if (storage.index >= storage.results.length) storage.index = 0;
						return DecorationSet.create(
							tr.doc,
							storage.results.map((r, i) =>
								Decoration.inline(r.from, r.to, {
									class:
										i === storage.index ? 'yo-search-match yo-search-current' : 'yo-search-match'
								})
							)
						);
					}
				},
				props: {
					decorations(state) {
						return key.getState(state);
					}
				}
			})
		];
	}
});
