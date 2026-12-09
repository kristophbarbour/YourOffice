<script lang="ts">
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import { Ban } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		value?: string | null;
		colors: string[];
		trigger: Snippet;
		onpick: (color: string | null) => void;
		resetLabel?: string;
	}

	let { title, value = null, colors, trigger, onpick, resetLabel = 'Default' }: Props = $props();
	let open = $state(false);

	function pick(c: string | null) {
		onpick(c);
		open = false;
	}
</script>

<Popover {open} onOpenChange={(d) => (open = d.open)} positioning={{ placement: 'bottom-start' }}>
	<Popover.Trigger class="btn-icon btn-icon-sm hover:preset-tonal" {title} aria-label={title}>
		{@render trigger()}
	</Popover.Trigger>
	<Portal>
		<Popover.Positioner class="z-50!">
			<Popover.Content
				class="w-64 space-y-3 card border border-surface-200-800 bg-surface-50-950 p-3 shadow-xl"
			>
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold opacity-70">{title}</span>
					<button class="btn btn-sm hover:preset-tonal" onclick={() => pick(null)}>
						<Ban class="size-3.5" />
						{resetLabel}
					</button>
				</div>
				<div class="grid grid-cols-8 gap-1.5">
					{#each colors as c (c)}
						<button
							class="aspect-square rounded-md border border-black/10 transition hover:scale-110 dark:border-white/15 {value ===
							c
								? 'ring-2 ring-primary-500 ring-offset-1 ring-offset-surface-50-950'
								: ''}"
							style="background: {c}"
							title={c}
							aria-label={c}
							onclick={() => pick(c)}
						></button>
					{/each}
				</div>
				<label class="flex items-center justify-between gap-2 text-xs">
					<span class="opacity-70">Custom</span>
					<input
						type="color"
						class="h-7 w-14 cursor-pointer rounded border-0 bg-transparent"
						value={value && value.startsWith('#') && value.length === 7 ? value : '#000000'}
						onchange={(e) => pick((e.currentTarget as HTMLInputElement).value)}
					/>
				</label>
			</Popover.Content>
		</Popover.Positioner>
	</Portal>
</Popover>
