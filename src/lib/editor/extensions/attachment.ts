import { Node, mergeAttributes } from '@tiptap/core';
import { downloadAsset, formatBytes, openAsset } from '#lib/storage/assets.ts';
import { notifyError } from '#lib/stores/toast.ts';

export interface AttachmentAttrs {
	src: string;
	name: string;
	size: number;
	mime: string;
}

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		fileAttachment: {
			insertAttachment: (attrs: AttachmentAttrs) => ReturnType;
		};
	}
}

const ICONS: [RegExp, string][] = [
	[/pdf/, '📕'],
	[/image\//, '🖼️'],
	[/video\//, '🎬'],
	[/audio\//, '🎵'],
	[/zip|compressed|tar|rar|7z/, '🗜️'],
	[/sheet|excel|csv/, '📊'],
	[/presentation|powerpoint/, '📽️'],
	[/word|document|rtf|opendocument\.text/, '📝'],
	[/text\/|json|xml|markdown/, '📄']
];

export function fileGlyph(mime: string, name = ''): string {
	const probe = `${mime} ${name.split('.').pop() ?? ''}`.toLowerCase();
	return ICONS.find(([re]) => re.test(probe))?.[1] ?? '📎';
}

/** A block-level card that references an uploaded file (or external URL). */
export const FileAttachment = Node.create({
	name: 'fileAttachment',
	group: 'block',
	atom: true,
	draggable: true,
	selectable: true,

	addAttributes() {
		return {
			src: { default: '' },
			name: { default: 'file' },
			size: { default: 0 },
			mime: { default: '' }
		};
	},

	parseHTML() {
		return [
			{
				tag: 'div[data-file-attachment]',
				getAttrs: (el) => ({
					src: el.getAttribute('data-src') ?? '',
					name: el.getAttribute('data-name') ?? 'file',
					size: Number(el.getAttribute('data-size') ?? 0),
					mime: el.getAttribute('data-mime') ?? ''
				})
			}
		];
	},

	renderHTML({ node, HTMLAttributes }) {
		const { src, name, size, mime } = node.attrs;
		return [
			'div',
			mergeAttributes(HTMLAttributes, {
				'data-file-attachment': '',
				'data-src': src,
				'data-name': name,
				'data-size': size,
				'data-mime': mime,
				class: 'yo-attachment'
			}),
			['a', { href: src, download: name }, `📎 ${name} (${formatBytes(size)})`]
		];
	},

	renderMarkdown(node) {
		const { src, name } = node.attrs ?? {};
		return `[📎 ${name}](${src})`;
	},

	addCommands() {
		return {
			insertAttachment:
				(attrs) =>
				({ commands }) =>
					commands.insertContent({ type: this.name, attrs })
		};
	},

	addNodeView() {
		return ({ node }) => {
			let attrs = node.attrs as AttachmentAttrs;
			const dom = document.createElement('div');
			dom.className = 'yo-attachment';
			dom.contentEditable = 'false';

			const icon = document.createElement('span');
			icon.className = 'yo-attachment-icon';
			const info = document.createElement('div');
			info.className = 'yo-attachment-info';
			const title = document.createElement('div');
			title.className = 'yo-attachment-name';
			const meta = document.createElement('div');
			meta.className = 'yo-attachment-meta';
			info.append(title, meta);

			const actions = document.createElement('div');
			actions.className = 'yo-attachment-actions';
			const openBtn = document.createElement('button');
			openBtn.type = 'button';
			openBtn.textContent = 'Open';
			openBtn.className = 'btn btn-sm preset-tonal';
			const dlBtn = document.createElement('button');
			dlBtn.type = 'button';
			dlBtn.textContent = 'Download';
			dlBtn.className = 'btn btn-sm preset-filled-primary-500';
			actions.append(openBtn, dlBtn);

			dom.append(icon, info, actions);

			const render = () => {
				icon.textContent = fileGlyph(attrs.mime, attrs.name);
				title.textContent = attrs.name;
				const ext = attrs.name.includes('.') ? attrs.name.split('.').pop()!.toUpperCase() : '';
				meta.textContent = [ext, attrs.size ? formatBytes(attrs.size) : '']
					.filter(Boolean)
					.join(' · ');
			};
			render();

			openBtn.addEventListener('click', (e) => {
				e.preventDefault();
				openAsset(attrs.src).catch((err) => notifyError(err, 'Could not open file'));
			});
			dlBtn.addEventListener('click', (e) => {
				e.preventDefault();
				downloadAsset(attrs.src, attrs.name).catch((err) =>
					notifyError(err, 'Could not download file')
				);
			});

			return {
				dom,
				update(updated) {
					if (updated.type.name !== 'fileAttachment') return false;
					attrs = updated.attrs as AttachmentAttrs;
					render();
					return true;
				},
				selectNode: () => dom.classList.add('is-selected'),
				deselectNode: () => dom.classList.remove('is-selected'),
				stopEvent: (e) => (e.target as HTMLElement).tagName === 'BUTTON',
				ignoreMutation: () => true
			};
		};
	}
});
