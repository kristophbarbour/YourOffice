<script lang="ts">
	import { ListTree } from '@lucide/svelte';
	import type { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import { scrollToHeading } from '#lib/editor/extensions/toc-block.ts';

	let { handle }: { handle: EditorHandle } = $props();

	const minLevel = $derived(Math.min(...handle.toc.map((h) => h.level), 6));
	const activeId = $derived(
		[...handle.toc].reverse().find((h) => h.isScrolledOver)?.id ?? handle.toc[0]?.id
	);
</script>

<nav
	class="no-print sticky top-0 hidden max-h-full w-60 shrink-0 overflow-y-auto py-10 pr-4 xl:block"
	aria-label="Outline"
>
	<div
		class="mb-2 flex items-center gap-2 px-2 text-xs font-semibold tracking-wide uppercase opacity-60"
	>
		<ListTree class="size-3.5" /> Outline
	</div>
	{#if handle.toc.length === 0}
		<p class="px-2 text-sm opacity-50">Headings you add will appear here.</p>
	{/if}
	<ul class="space-y-0.5 border-l border-surface-200-800">
		{#each handle.toc as item (item.id)}
			<li>
				<a
					href="#{item.id}"
					class="-ml-px block truncate border-l-2 py-1 pr-2 text-sm transition {item.id === activeId
						? 'border-primary-500 font-medium text-primary-700-300'
						: 'border-transparent opacity-70 hover:opacity-100'}"
					style="padding-left: {0.75 + (item.level - minLevel) * 0.85}rem"
					onclick={(e) => {
						e.preventDefault();
						scrollToHeading(item.id);
					}}
				>
					{item.textContent}
				</a>
			</li>
		{/each}
	</ul>
</nav>
