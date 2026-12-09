import { Extension } from '@tiptap/core';
import { editorUi } from '../ui.svelte';

/** Editor shortcuts that open UI around the editor (page-wide ones live in DocumentView). */
export const AppShortcuts = Extension.create({
	name: 'appShortcuts',
	addKeyboardShortcuts() {
		return {
			'Mod-k': () => {
				editorUi.linkDialog = true;
				return true;
			},
			'Mod-/': () => {
				editorUi.shortcutsOpen = !editorUi.shortcutsOpen;
				return true;
			}
		};
	}
});
