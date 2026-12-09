<script lang="ts">
	import { X } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		open: boolean;
		title: string;
		width?: string;
		children: Snippet;
		footer?: Snippet;
		onclose?: () => void;
	}

	let { open = $bindable(), title, width = '32rem', children, footer, onclose }: Props = $props();
	let el: HTMLDialogElement | undefined = $state();

	$effect(() => {
		if (!el) return;
		if (open && !el.open) el.showModal();
		else if (!open && el.open) el.close();
	});
</script>

<dialog
	bind:this={el}
	class="no-print dialog border border-surface-200-800 bg-surface-50-950 text-inherit shadow-2xl"
	style="--dialog-width: min({width}, calc(100vw - 2rem)); --dialog-max-width: calc(100vw - 2rem); max-height: calc(100vh - 4rem);"
	onclose={() => {
		open = false;
		onclose?.();
	}}
	onclick={(e) => {
		if (e.target === el) open = false;
	}}
>
	<header class="flex items-center justify-between gap-4">
		<h2 class="text-lg font-semibold">{title}</h2>
		<button
			class="btn-icon btn-icon-sm hover:preset-tonal"
			aria-label="Close"
			onclick={() => (open = false)}
		>
			<X />
		</button>
	</header>
	<article class="min-h-0 overflow-y-auto">
		{#if open}
			{@render children()}
		{/if}
	</article>
	{#if footer}
		<footer class="flex justify-end gap-2">
			{@render footer()}
		</footer>
	{/if}
</dialog>
