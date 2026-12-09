import type { Editor } from '@tiptap/core';
import { untrack } from 'svelte';
import type { TableOfContentData } from '@tiptap/extension-table-of-contents';

/**
 * Wraps a TipTap editor for Svelte. TipTap mutates in place, so `tick` is bumped on every
 * transaction and anything reading editor state through the helpers below re-renders.
 */
export class EditorHandle {
	editor = $state.raw<Editor | null>(null);
	tick = $state(0);
	toc = $state.raw<TableOfContentData>([]);

	attach(editor: Editor) {
		this.editor = editor;
		// untrack: commands are often run from inside $effects; reading `tick` there would make the
		// effect depend on it and loop forever.
		const bump = () => untrack(() => this.tick++);
		editor.on('transaction', bump);
		editor.on('focus', bump);
		editor.on('blur', bump);
	}

	isActive(name: string | Record<string, unknown>, attrs?: Record<string, unknown>): boolean {
		void this.tick;
		if (!this.editor) return false;
		return typeof name === 'string'
			? this.editor.isActive(name, attrs)
			: this.editor.isActive(name);
	}

	attr<T = unknown>(type: string, key: string): T | undefined {
		void this.tick;
		return this.editor?.getAttributes(type)?.[key] as T | undefined;
	}

	can() {
		void this.tick;
		return this.editor?.can();
	}

	get chain() {
		return this.editor!.chain().focus();
	}
}
