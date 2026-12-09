import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';

export const lowlight = createLowlight(common);

export const LANGUAGES = [
	'plaintext',
	...lowlight
		.listLanguages()
		.filter((l) => l !== 'plaintext')
		.sort()
];

/** Syntax highlighted code block with a language picker. */
export const CodeBlock = CodeBlockLowlight.extend({
	addNodeView() {
		return ({ node, editor, getPos }) => {
			let current = node;
			const dom = document.createElement('div');
			dom.className = 'yo-code-block';

			const select = document.createElement('select');
			select.className = 'yo-code-lang';
			select.contentEditable = 'false';
			for (const lang of LANGUAGES) {
				const opt = document.createElement('option');
				opt.value = lang;
				opt.textContent = lang;
				select.append(opt);
			}
			const auto = document.createElement('option');
			auto.value = '';
			auto.textContent = 'auto';
			select.prepend(auto);

			const pre = document.createElement('pre');
			const code = document.createElement('code');
			pre.append(code);
			dom.append(select, pre);

			const sync = () => {
				select.value = current.attrs.language ?? '';
				code.className = current.attrs.language ? `language-${current.attrs.language}` : '';
			};
			sync();

			select.addEventListener('change', () => {
				const pos = typeof getPos === 'function' ? getPos() : undefined;
				if (typeof pos !== 'number') return;
				editor.view.dispatch(
					editor.state.tr.setNodeMarkup(pos, undefined, {
						...current.attrs,
						language: select.value || null
					})
				);
			});

			return {
				dom,
				contentDOM: code,
				update(updated) {
					if (updated.type !== current.type) return false;
					current = updated;
					sync();
					return true;
				},
				stopEvent: (e) => e.target === select,
				ignoreMutation: (m) => select.contains(m.target as HTMLElement)
			};
		};
	}
}).configure({ lowlight, defaultLanguage: null });
