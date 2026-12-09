<script lang="ts">
	import Modal from '#lib/components/ui/Modal.svelte';
	import { editorUi } from '#lib/editor/ui.svelte.ts';

	const mod =
		typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

	const groups: { title: string; items: [string, string][] }[] = [
		{
			title: 'General',
			items: [
				['Command menu', '/'],
				['Link to a page', '[['],
				['Quick search', `${mod}+P`],
				['New page', `${mod}+Alt+N`],
				['Find & replace', `${mod}+F`],
				['Save a version', `${mod}+S`],
				['Toggle sidebar', `${mod}+\\`],
				['Keyboard shortcuts', `${mod}+/`]
			]
		},
		{
			title: 'Text formatting',
			items: [
				['Bold', `${mod}+B`],
				['Italic', `${mod}+I`],
				['Underline', `${mod}+U`],
				['Strikethrough', `${mod}+Shift+S`],
				['Inline code', `${mod}+E`],
				['Highlight', `${mod}+Shift+H`],
				['Link', `${mod}+K`],
				['Subscript / superscript', `${mod}+, / ${mod}+.`]
			]
		},
		{
			title: 'Blocks',
			items: [
				['Normal text', `${mod}+Alt+0`],
				['Heading 1–4', `${mod}+Alt+1…4`],
				['Bulleted list', `${mod}+Shift+8`],
				['Numbered list', `${mod}+Shift+7`],
				['Checklist', `${mod}+Shift+9`],
				['Quote', `${mod}+Shift+B`],
				['Code block', `${mod}+Alt+C`],
				['Indent / outdent list', 'Tab / Shift+Tab']
			]
		},
		{
			title: 'Markdown shortcuts',
			items: [
				['Heading', '# ␣  ## ␣  ### ␣'],
				['Bulleted list', '- ␣'],
				['Numbered list', '1. ␣'],
				['Checklist', '[ ] ␣'],
				['Quote', '> ␣'],
				['Code block', '```'],
				['Divider', '---'],
				['Bold / italic', '**text**  *text*']
			]
		}
	];
</script>

<Modal bind:open={editorUi.shortcutsOpen} title="Keyboard shortcuts" width="46rem">
	<div class="grid gap-6 sm:grid-cols-2">
		{#each groups as g (g.title)}
			<section>
				<h3 class="mb-2 text-sm font-semibold opacity-70">{g.title}</h3>
				<dl class="space-y-1.5 text-sm">
					{#each g.items as [label, keys] (label)}
						<div class="flex items-center justify-between gap-4">
							<dt>{label}</dt>
							<dd><kbd class="kbd text-xs">{keys}</kbd></dd>
						</div>
					{/each}
				</dl>
			</section>
		{/each}
	</div>
</Modal>
