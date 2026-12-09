import type { Editor } from '@tiptap/core';
import { assetRef, uploadAsset } from '#lib/storage/assets.ts';
import { notifyError, toaster } from '#lib/stores/toast.ts';

/** Open the native file chooser and resolve with the chosen files. */
export function pickFiles(accept = '*/*', multiple = true): Promise<File[]> {
	return new Promise((resolve) => {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = accept;
		input.multiple = multiple;
		input.onchange = () => resolve(Array.from(input.files ?? []));
		input.oncancel = () => resolve([]);
		input.click();
	});
}

export const MAX_FILE_SIZE = 50 * 1024 * 1024;

/**
 * Store files in browser storage and insert them into the document: images become image blocks,
 * everything else becomes an attachment card. `pos` inserts at a position (drag and drop).
 */
export async function insertFiles(editor: Editor, files: File[], pos?: number) {
	for (const file of files) {
		if (file.size > MAX_FILE_SIZE) {
			toaster.warning({
				title: 'File too large',
				description: `${file.name} is over 50 MB and was skipped.`
			});
			continue;
		}
		try {
			const meta = await uploadAsset(file);
			const src = assetRef(meta.id);
			const node = file.type.startsWith('image/')
				? { type: 'image', attrs: { src, alt: file.name.replace(/\.[^.]+$/, '') } }
				: {
						type: 'fileAttachment',
						attrs: { src, name: meta.name, size: meta.size, mime: meta.type }
					};
			const chain = editor.chain().focus();
			if (typeof pos === 'number') chain.insertContentAt(pos, node);
			else chain.insertContent(node);
			chain.run();
		} catch (err) {
			notifyError(err, `Could not add ${file.name}`);
		}
	}
}
