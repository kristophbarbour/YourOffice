<script lang="ts">
	import Modal from '#lib/components/ui/Modal.svelte';
	import type { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import { editorUi } from '#lib/editor/ui.svelte.ts';

	let { handle }: { handle: EditorHandle } = $props();
	let url = $state('');
	let alt = $state('');
	let previewOk = $state<boolean | null>(null);

	$effect(() => {
		if (editorUi.imageDialog) {
			url = '';
			alt = '';
			previewOk = null;
		}
	});

	function insert(e: SubmitEvent) {
		e.preventDefault();
		if (!url.trim()) return;
		handle.editor
			?.chain()
			.focus()
			.setImage({ src: url.trim(), alt: alt.trim() || undefined })
			.run();
		editorUi.imageDialog = false;
	}
</script>

<Modal bind:open={editorUi.imageDialog} title="Insert image from URL">
	<form class="space-y-4" onsubmit={insert}>
		<label class="label">
			<span class="label-text">Image URL</span>
			<!-- svelte-ignore a11y_autofocus -->
			<input class="input" bind:value={url} placeholder="https://…/picture.png" autofocus />
		</label>
		<label class="label">
			<span class="label-text">Alt text (for accessibility)</span>
			<input class="input" bind:value={alt} placeholder="What does the image show?" />
		</label>
		{#if url.trim()}
			<div
				class="flex justify-center rounded-lg border border-surface-200-800 bg-surface-100-900 p-2"
			>
				<img
					src={url.trim()}
					alt="Preview"
					class="max-h-48 rounded"
					onload={() => (previewOk = true)}
					onerror={() => (previewOk = false)}
				/>
			</div>
			{#if previewOk === false}
				<p class="text-sm text-warning-700-300">The image could not be loaded from that address.</p>
			{/if}
		{/if}
		<div class="flex justify-end">
			<button class="btn preset-filled-primary-500" type="submit" disabled={!url.trim()}>
				Insert
			</button>
		</div>
	</form>
</Modal>
