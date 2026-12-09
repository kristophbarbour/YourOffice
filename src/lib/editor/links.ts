import { goto } from '$app/navigation';
import { documents } from '#lib/stores/documents.svelte.ts';
import { isAssetRef, openAsset } from '#lib/storage/assets.ts';
import { notifyError } from '#lib/stores/toast.ts';
import { scrollToHeading } from './extensions/toc-block';

const DOC_LINK = /^\/doc\/([\w-]+)/;

export function docIdFromHref(href: string): string | null {
	return DOC_LINK.exec(href)?.[1] ?? null;
}

/** Human-friendly description of a link target for the link bubble. */
export function describeLink(href: string): { glyph: string; label: string } {
	if (!href) return { glyph: '🔗', label: '' };
	const docId = docIdFromHref(href);
	if (docId) {
		const doc = documents.get(docId);
		return {
			glyph: doc?.icon || '📄',
			label: doc ? documents.displayTitle(doc) : 'Missing page'
		};
	}
	if (href.startsWith('#')) {
		const el = document.querySelector(`[data-toc-id="${CSS.escape(href.slice(1))}"]`);
		return { glyph: '#', label: el?.textContent || href };
	}
	if (isAssetRef(href)) return { glyph: '📎', label: 'Attached file' };
	return { glyph: '🔗', label: href.replace(/^https?:\/\//, '') };
}

/** Follow a link from inside the editor: pages, headings, stored files or the web. */
export function openLink(href: string) {
	if (!href) return;
	const docId = docIdFromHref(href);
	if (docId) {
		goto(`/doc/${docId}`);
	} else if (href.startsWith('#')) {
		scrollToHeading(href.slice(1));
	} else if (isAssetRef(href)) {
		openAsset(href).catch((e) => notifyError(e, 'Could not open file'));
	} else {
		window.open(href, '_blank', 'noopener,noreferrer');
	}
}
