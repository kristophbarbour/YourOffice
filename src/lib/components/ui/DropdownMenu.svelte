<script lang="ts" module>
	import type { Component } from 'svelte';

	export interface DropdownItem {
		value: string;
		label: string;
		icon?: Component<any>;
		/** Text glyph (emoji) instead of an icon. */
		glyph?: string;
		shortcut?: string;
		disabled?: boolean;
		danger?: boolean;
		checked?: boolean;
		/** Draw a separator above this item. */
		separator?: boolean;
		/** Inline style applied to the label (font previews). */
		style?: string;
		onSelect: () => void;
	}
</script>

<script lang="ts">
	import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import { Check } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		items: DropdownItem[];
		trigger: Snippet;
		triggerClass?: string;
		title?: string;
		disabled?: boolean;
		placement?: 'bottom-start' | 'bottom-end' | 'bottom' | 'right-start' | 'top-start';
		contentClass?: string;
	}

	let {
		items,
		trigger,
		triggerClass = 'btn btn-sm hover:preset-tonal',
		title,
		disabled = false,
		placement = 'bottom-start',
		contentClass = ''
	}: Props = $props();
</script>

<Menu
	onSelect={(d) => items.find((i) => i.value === d.value)?.onSelect()}
	positioning={{ placement, gutter: 4 }}
>
	<Menu.Trigger class={triggerClass} {title} aria-label={title} {disabled}>
		{@render trigger()}
	</Menu.Trigger>
	<Portal>
		<Menu.Positioner class="z-50!">
			<Menu.Content class="max-h-[70vh] gap-0.5! overflow-y-auto text-sm {contentClass}">
				{#each items as item (item.value)}
					{#if item.separator}
						<Menu.Separator />
					{/if}
					<Menu.Item
						value={item.value}
						disabled={item.disabled}
						class="cursor-pointer gap-6 {item.danger ? 'text-error-600-400' : ''}"
					>
						<span class="flex min-w-0 items-center gap-2" style={item.style}>
							{#if item.icon}
								<item.icon class="size-4 shrink-0 opacity-75" />
							{:else if item.glyph}
								<span class="w-4 shrink-0 text-center">{item.glyph}</span>
							{/if}
							<Menu.ItemText class="truncate">{item.label}</Menu.ItemText>
						</span>
						{#if item.checked}
							<Check class="size-4 shrink-0 text-primary-600-400" />
						{:else if item.shortcut}
							<kbd class="kbd text-[10px] opacity-70">{item.shortcut}</kbd>
						{/if}
					</Menu.Item>
				{/each}
			</Menu.Content>
		</Menu.Positioner>
	</Portal>
</Menu>
