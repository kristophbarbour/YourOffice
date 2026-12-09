import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { insertFiles } from '../files';

/** Paste or drop files (images, PDFs, anything) straight into the document. */
export const FileDrop = Extension.create({
	name: 'fileDrop',
	addProseMirrorPlugins() {
		const editor = this.editor;
		return [
			new Plugin({
				key: new PluginKey('yoFileDrop'),
				props: {
					handlePaste(_view, event) {
						const files = Array.from(event.clipboardData?.files ?? []);
						if (!files.length) return false;
						event.preventDefault();
						insertFiles(editor, files);
						return true;
					},
					handleDrop(view, event, _slice, moved) {
						if (moved) return false;
						const files = Array.from(event.dataTransfer?.files ?? []);
						if (!files.length) return false;
						event.preventDefault();
						const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
						insertFiles(editor, files, coords?.pos);
						return true;
					}
				}
			})
		];
	}
});
