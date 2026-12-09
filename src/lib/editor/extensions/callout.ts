import { Node, mergeAttributes } from '@tiptap/core';

export const CALLOUT_TYPES = {
	note: { glyph: 'ℹ️', label: 'Note', md: 'NOTE' },
	tip: { glyph: '💡', label: 'Tip', md: 'TIP' },
	warning: { glyph: '⚠️', label: 'Warning', md: 'WARNING' },
	danger: { glyph: '🚫', label: 'Danger', md: 'CAUTION' },
	success: { glyph: '✅', label: 'Success', md: 'IMPORTANT' }
} as const;

export type CalloutType = keyof typeof CALLOUT_TYPES;
const ORDER = Object.keys(CALLOUT_TYPES) as CalloutType[];

const fromMd = (tag: string): CalloutType =>
	(ORDER.find((k) => CALLOUT_TYPES[k].md === tag.toUpperCase()) ?? 'note') as CalloutType;

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		callout: {
			setCallout: (type?: CalloutType) => ReturnType;
			toggleCallout: (type?: CalloutType) => ReturnType;
			unsetCallout: () => ReturnType;
		};
	}
}

/** Highlighted box (Notion style), serialised as GitHub alert syntax `> [!NOTE]`. */
export const Callout = Node.create({
	name: 'callout',
	group: 'block',
	content: 'block+',
	defining: true,

	addAttributes() {
		return {
			type: {
				default: 'note',
				parseHTML: (el) => el.getAttribute('data-type') ?? 'note',
				renderHTML: (attrs) => ({ 'data-type': attrs.type })
			}
		};
	},

	parseHTML() {
		return [{ tag: 'div[data-callout]' }];
	},

	renderHTML({ HTMLAttributes }) {
		return ['div', mergeAttributes(HTMLAttributes, { 'data-callout': '', class: 'yo-callout' }), 0];
	},

	markdownTokenizer: {
		name: 'callout',
		level: 'block',
		start: (src: string) => src.search(/^> ?\[!/m),
		tokenize(src, _tokens, lexer) {
			const match = /^> ?\[!(\w+)\][^\n]*\n((?:>[^\n]*(?:\n|$))*)/.exec(src);
			if (!match) return;
			const body = match[2]
				.split('\n')
				.map((l) => l.replace(/^> ?/, ''))
				.join('\n')
				.trim();
			return {
				type: 'callout',
				raw: match[0],
				calloutType: fromMd(match[1]),
				tokens: lexer.blockTokens(body || ' ')
			};
		}
	},

	parseMarkdown(token, h) {
		const content = h.parseChildren(token.tokens ?? []);
		return h.createNode(
			'callout',
			{ type: token.calloutType },
			content.length ? content : [h.createNode('paragraph')]
		);
	},

	renderMarkdown(node, h) {
		const type = (node.attrs?.type ?? 'note') as CalloutType;
		const inner = h.renderChildren(node.content ?? [], '\n\n');
		const quoted = inner
			.split('\n')
			.map((l) => (l ? `> ${l}` : '>'))
			.join('\n');
		return `> [!${CALLOUT_TYPES[type]?.md ?? 'NOTE'}]\n${quoted}`;
	},

	addCommands() {
		return {
			setCallout:
				(type = 'note') =>
				({ commands }) =>
					commands.wrapIn(this.name, { type }),
			toggleCallout:
				(type = 'note') =>
				({ commands }) =>
					commands.toggleWrap(this.name, { type }),
			unsetCallout:
				() =>
				({ commands }) =>
					commands.lift(this.name)
		};
	},

	addNodeView() {
		return ({ node, editor, getPos }) => {
			let current = node;
			const dom = document.createElement('div');
			dom.className = 'yo-callout';
			dom.dataset.callout = '';
			const icon = document.createElement('button');
			icon.type = 'button';
			icon.className = 'yo-callout-icon';
			icon.contentEditable = 'false';
			icon.title = 'Change callout type';
			const content = document.createElement('div');
			content.className = 'yo-callout-content';
			dom.append(icon, content);

			const render = () => {
				const t = (current.attrs.type ?? 'note') as CalloutType;
				dom.dataset.type = t;
				icon.textContent = CALLOUT_TYPES[t]?.glyph ?? 'ℹ️';
			};
			render();

			icon.addEventListener('mousedown', (e) => e.preventDefault());
			icon.addEventListener('click', () => {
				if (!editor.isEditable) return;
				const pos = typeof getPos === 'function' ? getPos() : undefined;
				if (typeof pos !== 'number') return;
				const idx = ORDER.indexOf(current.attrs.type);
				const next = ORDER[(idx + 1) % ORDER.length];
				editor.view.dispatch(
					editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, type: next })
				);
			});

			return {
				dom,
				contentDOM: content,
				update(updated) {
					if (updated.type !== current.type) return false;
					current = updated;
					render();
					return true;
				},
				stopEvent: (e) => e.target === icon,
				ignoreMutation: (m) => icon.contains(m.target as HTMLElement)
			};
		};
	}
});
