<script lang="ts">
	import { CaseSensitive, ChevronDown, ChevronUp, Replace, X } from '@lucide/svelte';
	import type { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import { editorUi } from '#lib/editor/ui.svelte.ts';

	let { handle }: { handle: EditorHandle } = $props();

	let term = $state('');
	let replacement = $state('');
	let caseSensitive = $state(false);
	let showReplace = $state(false);
	let input: HTMLInputElement | undefined = $state();

	const stats = $derived.by(() => {
		void handle.tick;
		const s = handle.editor?.storage.search;
		return { count: s?.results.length ?? 0, index: s?.index ?? 0 };
	});

	$effect(() => {
		if (!editorUi.findOpen) return;
		// Seed with the current selection, like most editors do.
		const ed = handle.editor;
		if (ed) {
			const { from, to } = ed.state.selection;
			const selected = ed.state.doc.textBetween(from, to, ' ');
			if (selected && selected.length < 100 && !selected.includes('\n')) term = selected;
		}
		queueMicrotask(() => input?.select());
		return () => handle.editor?.commands.clearSearch();
	});

	$effect(() => {
		if (!editorUi.findOpen) return;
		const ed = handle.editor;
		ed?.commands.setSearchCaseSensitive(caseSensitive);
		ed?.commands.setSearchTerm(term);
	});

	function close() {
		editorUi.findOpen = false;
		handle.editor?.commands.focus();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			close();
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (e.shiftKey) handle.editor?.commands.previousSearchResult();
			else handle.editor?.commands.nextSearchResult();
		}
	}
</script>

{#if editorUi.findOpen}
	<div
		class="no-print absolute top-2 right-4 z-30 w-[22rem] space-y-2 rounded-xl border border-surface-200-800 bg-surface-50-950 p-2 shadow-xl"
	>
		<div class="flex items-center gap-1">
			<input
				bind:this={input}
				bind:value={term}
				{onkeydown}
				class="input h-8 flex-1 px-2 text-sm"
				placeholder="Find in document"
				aria-label="Find"
			/>
			<span class="w-14 text-center text-xs tabular-nums opacity-60">
				{stats.count ? `${stats.index + 1}/${stats.count}` : term ? '0/0' : ''}
			</span>
			<button
				class="btn-icon btn-icon-sm hover:preset-tonal aria-pressed:preset-tonal-primary"
				title="Match case"
				aria-pressed={caseSensitive}
				onclick={() => (caseSensitive = !caseSensitive)}
			>
				<CaseSensitive />
			</button>
			<button
				class="btn-icon btn-icon-sm hover:preset-tonal"
				title="Previous (Shift+Enter)"
				onclick={() => handle.editor?.commands.previousSearchResult()}
			>
				<ChevronUp />
			</button>
			<button
				class="btn-icon btn-icon-sm hover:preset-tonal"
				title="Next (Enter)"
				onclick={() => handle.editor?.commands.nextSearchResult()}
			>
				<ChevronDown />
			</button>
			<button
				class="btn-icon btn-icon-sm hover:preset-tonal aria-pressed:preset-tonal-primary"
				title="Replace"
				aria-pressed={showReplace}
				onclick={() => (showReplace = !showReplace)}
			>
				<Replace />
			</button>
			<button class="btn-icon btn-icon-sm hover:preset-tonal" title="Close (Esc)" onclick={close}>
				<X />
			</button>
		</div>
		{#if showReplace}
			<div class="flex items-center gap-1">
				<input
					bind:value={replacement}
					class="input h-8 flex-1 px-2 text-sm"
					placeholder="Replace with"
					aria-label="Replace with"
					onkeydown={(e) => {
						if (e.key === 'Enter') {
							e.preventDefault();
							handle.editor?.commands.replaceSearchResult(replacement);
						} else if (e.key === 'Escape') close();
					}}
				/>
				<button
					class="btn preset-tonal btn-sm"
					disabled={!stats.count}
					onclick={() => handle.editor?.commands.replaceSearchResult(replacement)}
				>
					Replace
				</button>
				<button
					class="btn preset-filled-primary-500 btn-sm"
					disabled={!stats.count}
					onclick={() => handle.editor?.commands.replaceAllSearchResults(replacement)}
				>
					All
				</button>
			</div>
		{/if}
	</div>
{/if}
