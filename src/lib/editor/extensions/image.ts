import Image from '@tiptap/extension-image';
import type { NodeViewRendererProps } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { resolveAssetUrl } from '#lib/storage/assets.ts';

export type ImageAlign = 'left' | 'center' | 'right';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		yoImage: {
			setImageAlign: (align: ImageAlign) => ReturnType;
			setImageWidth: (width: string | null) => ReturnType;
		};
	}
}

/**
 * Block image with drag-to-resize, alignment and `asset:` (browser storage) sources.
 */
export const YoImage = Image.extend({
	addOptions() {
		return { ...this.parent!(), inline: false, allowBase64: true };
	},

	addAttributes() {
		return {
			...this.parent!(),
			width: {
				default: null,
				parseHTML: (el) => el.getAttribute('width') || (el as HTMLElement).style.width || null,
				renderHTML: (attrs) => (attrs.width ? { style: `width: ${attrs.width}` } : {})
			},
			align: {
				default: 'center',
				parseHTML: (el) => el.getAttribute('data-align') || 'center',
				renderHTML: (attrs) => ({ 'data-align': attrs.align })
			}
		};
	},

	addCommands() {
		return {
			...this.parent!(),
			setImageAlign:
				(align) =>
				({ commands }) =>
					commands.updateAttributes(this.name, { align }),
			setImageWidth:
				(width) =>
				({ commands }) =>
					commands.updateAttributes(this.name, { width })
		};
	},

	addNodeView() {
		return ({ node, editor, getPos }: NodeViewRendererProps) => {
			let current: PMNode = node;

			const dom = document.createElement('div');
			dom.className = 'yo-image';
			dom.dataset.align = node.attrs.align ?? 'center';

			const frame = document.createElement('div');
			frame.className = 'yo-image-frame';

			const img = document.createElement('img');
			img.draggable = false;
			img.loading = 'lazy';

			const handleLeft = document.createElement('span');
			handleLeft.className = 'yo-image-handle yo-image-handle-left';
			const handleRight = document.createElement('span');
			handleRight.className = 'yo-image-handle yo-image-handle-right';

			frame.append(img, handleLeft, handleRight);
			dom.append(frame);

			const applyAttrs = (n: PMNode) => {
				dom.dataset.align = n.attrs.align ?? 'center';
				frame.style.width = n.attrs.width ?? '';
				img.alt = n.attrs.alt ?? '';
				img.title = n.attrs.title ?? '';
				const src = n.attrs.src as string | null;
				if (img.dataset.src !== src) {
					img.dataset.src = src ?? '';
					img.removeAttribute('src');
					dom.classList.remove('is-broken');
					resolveAssetUrl(src).then((url) => {
						if (img.dataset.src !== (src ?? '')) return;
						if (url) img.src = url;
						else dom.classList.add('is-broken');
					});
				}
			};
			img.onerror = () => dom.classList.add('is-broken');
			applyAttrs(node);

			// --- resizing ---
			const startResize = (event: PointerEvent, side: 'left' | 'right') => {
				if (!editor.isEditable) return;
				event.preventDefault();
				event.stopPropagation();
				const startX = event.clientX;
				const startWidth = frame.getBoundingClientRect().width;
				const maxWidth = dom.getBoundingClientRect().width;
				// Centered images grow from both sides, so a drag counts double.
				const factor = dom.dataset.align === 'center' ? 2 : 1;
				dom.classList.add('is-resizing');

				const onMove = (e: PointerEvent) => {
					const delta = (side === 'right' ? e.clientX - startX : startX - e.clientX) * factor;
					const w = Math.max(60, Math.min(maxWidth, startWidth + delta));
					frame.style.width = `${Math.round(w)}px`;
				};
				const onUp = () => {
					window.removeEventListener('pointermove', onMove);
					window.removeEventListener('pointerup', onUp);
					dom.classList.remove('is-resizing');
					const pos = typeof getPos === 'function' ? getPos() : undefined;
					if (typeof pos !== 'number') return;
					const pct = (frame.getBoundingClientRect().width / maxWidth) * 100;
					const width = pct >= 99 ? '100%' : `${Math.round(pct)}%`;
					editor
						.chain()
						.command(({ tr }) => {
							tr.setNodeMarkup(pos, undefined, { ...current.attrs, width });
							return true;
						})
						.setNodeSelection(pos)
						.run();
				};
				window.addEventListener('pointermove', onMove);
				window.addEventListener('pointerup', onUp);
			};
			handleLeft.addEventListener('pointerdown', (e) => startResize(e, 'left'));
			handleRight.addEventListener('pointerdown', (e) => startResize(e, 'right'));

			return {
				dom,
				update(updated: PMNode) {
					if (updated.type !== current.type) return false;
					current = updated;
					applyAttrs(updated);
					return true;
				},
				selectNode() {
					dom.classList.add('is-selected');
				},
				deselectNode() {
					dom.classList.remove('is-selected');
				},
				stopEvent(event: Event) {
					return (event.target as HTMLElement).classList?.contains('yo-image-handle') ?? false;
				},
				ignoreMutation() {
					return true;
				}
			};
		};
	}
});
