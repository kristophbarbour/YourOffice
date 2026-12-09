import { Node } from '@tiptap/core';
import type { TableOfContentDataItem } from '@tiptap/extension-table-of-contents';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		tocBlock: {
			insertTableOfContents: () => ReturnType;
		};
	}
}

export function scrollToHeading(id: string) {
	const el = document.querySelector(`[data-toc-id="${CSS.escape(id)}"]`);
	el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** An in-document table of contents that tracks the headings live. Markdown: `[TOC]`. */
export const TocBlock = Node.create({
	name: 'tocBlock',
	group: 'block',
	atom: true,
	selectable: true,
	draggable: true,

	parseHTML() {
		return [{ tag: 'nav[data-toc-block]' }];
	},

	renderHTML() {
		return ['nav', { 'data-toc-block': '', class: 'yo-toc-block' }];
	},

	markdownTokenizer: {
		name: 'tocBlock',
		level: 'block',
		start: (src: string) => src.search(/^\[TOC\]/im),
		tokenize(src) {
			const m = /^\[TOC\][ \t]*(?:\n|$)/i.exec(src);
			if (m) return { type: 'tocBlock', raw: m[0] };
		}
	},

	parseMarkdown(_token, h) {
		return h.createNode('tocBlock');
	},

	renderMarkdown() {
		return '[TOC]';
	},

	addCommands() {
		return {
			insertTableOfContents:
				() =>
				({ commands }) =>
					commands.insertContent({ type: this.name })
		};
	},

	addNodeView() {
		return ({ editor }) => {
			const dom = document.createElement('nav');
			dom.className = 'yo-toc-block';
			dom.contentEditable = 'false';

			const render = () => {
				const items: TableOfContentDataItem[] =
					(editor.storage as any).tableOfContents?.content ?? [];
				dom.replaceChildren();
				const title = document.createElement('div');
				title.className = 'yo-toc-title';
				title.textContent = 'Table of contents';
				dom.append(title);
				if (!items.length) {
					const empty = document.createElement('p');
					empty.className = 'yo-toc-empty';
					empty.textContent = 'Add headings to build the table of contents.';
					dom.append(empty);
					return;
				}
				const list = document.createElement('ul');
				for (const item of items) {
					const li = document.createElement('li');
					li.style.paddingLeft = `${(item.level - 1) * 1.1}rem`;
					const a = document.createElement('a');
					a.href = `#${item.id}`;
					a.textContent = item.textContent;
					a.addEventListener('click', (e) => {
						e.preventDefault();
						scrollToHeading(item.id);
					});
					li.append(a);
					list.append(li);
				}
				dom.append(list);
			};

			// The TableOfContents extension updates its storage after transactions; re-render then.
			let raf = 0;
			const schedule = () => {
				cancelAnimationFrame(raf);
				raf = requestAnimationFrame(render);
			};
			editor.on('update', schedule);
			editor.on('create', schedule);
			schedule();

			return {
				dom,
				selectNode: () => dom.classList.add('is-selected'),
				deselectNode: () => dom.classList.remove('is-selected'),
				stopEvent: (e) => (e.target as HTMLElement).tagName === 'A',
				ignoreMutation: () => true,
				destroy() {
					cancelAnimationFrame(raf);
					editor.off('update', schedule);
					editor.off('create', schedule);
				}
			};
		};
	}
});
