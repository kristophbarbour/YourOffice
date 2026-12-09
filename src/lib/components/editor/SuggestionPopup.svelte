<script lang="ts">
	import type { SuggestionMenuState } from '#lib/editor/ui.svelte.ts';

	let { menu, emptyText = 'No results' }: { menu: SuggestionMenuState; emptyText?: string } =
		$props();

	let listEl: HTMLDivElement | undefined = $state();
	let height = $state(0);

	const WIDTH = 300;
	const pos = $derived.by(() => {
		const r = menu.rect;
		if (!r) return { left: 0, top: 0 };
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const left = Math.max(8, Math.min(r.left, vw - WIDTH - 8));
		const below = r.bottom + 6;
		const top = below + height > vh - 8 && r.top - height - 6 > 8 ? r.top - height - 6 : below;
		return { left, top };
	});

	// Keep the highlighted item in view while navigating with the keyboard.
	$effect(() => {
		const el = listEl?.querySelector<HTMLElement>(`[data-index="${menu.index}"]`);
		el?.scrollIntoView({ block: 'nearest' });
	});
</script>

{#if menu.open && menu.rect}
	<div
		bind:this={listEl}
		bind:clientHeight={height}
		class="no-print fixed z-50 max-h-80 overflow-y-auto rounded-xl border border-surface-200-800 bg-surface-50-950 p-1.5 text-sm shadow-2xl"
		style="left:{pos.left}px; top:{pos.top}px; width:{WIDTH}px"
		role="listbox"
		tabindex="-1"
		onmousedown={(e) => e.preventDefault()}
	>
		{#if menu.items.length === 0}
			<div class="px-3 py-2 opacity-60">{emptyText}</div>
		{/if}
		{#each menu.items as item, i (item.id)}
			{#if item.group && item.group !== menu.items[i - 1]?.group}
				<div class="px-2 pt-2 pb-1 text-[11px] font-semibold tracking-wide uppercase opacity-50">
					{item.group}
				</div>
			{/if}
			<button
				type="button"
				data-index={i}
				role="option"
				aria-selected={i === menu.index}
				class="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left {i === menu.index
					? 'preset-tonal-primary'
					: 'hover:preset-tonal'}"
				onmouseenter={() => (menu.index = i)}
				onclick={() => menu.select?.(i)}
			>
				<span
					class="flex size-8 shrink-0 items-center justify-center rounded-md border border-surface-200-800 bg-surface-100-900"
				>
					{#if item.icon}
						{@const Icon = item.icon as any}
						<Icon class="size-4" />
					{:else}
						<span>{item.glyph ?? '•'}</span>
					{/if}
				</span>
				<span class="min-w-0">
					<span class="block truncate font-medium">{item.title}</span>
					{#if item.description}
						<span class="block truncate text-xs opacity-60">{item.description}</span>
					{/if}
				</span>
			</button>
		{/each}
	</div>
{/if}
