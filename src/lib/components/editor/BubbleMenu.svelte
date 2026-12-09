<script lang="ts">
	import type { Editor } from '@tiptap/core';
	import { BubbleMenuPlugin, type BubbleMenuPluginProps } from '@tiptap/extension-bubble-menu';
	import type { Snippet } from 'svelte';

	interface Props {
		editor: Editor;
		pluginKey: string;
		shouldShow: BubbleMenuPluginProps['shouldShow'];
		placement?: 'top' | 'bottom';
		children: Snippet;
	}

	let { editor, pluginKey, shouldShow, placement = 'top', children }: Props = $props();
	let el: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!el) return;
		const ed = editor;
		ed.registerPlugin(
			BubbleMenuPlugin({
				pluginKey,
				editor: ed,
				element: el,
				shouldShow,
				updateDelay: 80,
				options: { placement, offset: 8, flip: true, shift: { padding: 8 } }
			})
		);
		return () => {
			if (!ed.isDestroyed) ed.unregisterPlugin(pluginKey);
		};
	});
</script>

<div class="hidden">
	<div
		bind:this={el}
		class="no-print z-40 flex items-center gap-0.5 rounded-lg border border-surface-200-800 bg-surface-50-950 p-1 shadow-xl"
		style="visibility: hidden; position: absolute;"
	>
		{@render children()}
	</div>
</div>
