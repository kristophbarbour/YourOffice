<script lang="ts">
	import { History, RotateCcw, Save, Trash2 } from '@lucide/svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import type { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import { editorUi } from '#lib/editor/ui.svelte.ts';
	import { storage } from '#lib/storage/index.ts';
	import { notifyError, toaster } from '#lib/stores/toast.ts';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import type { DocVersion } from '#lib/types.ts';
	import { uid } from '#lib/utils/id.ts';
	import { Editor } from '@tiptap/core';
	import { buildExtensions } from '#lib/editor/extensions/index.ts';
	import { resolveAssetUrl } from '#lib/storage/assets.ts';

	let { handle, docId }: { handle: EditorHandle; docId: string } = $props();

	let versions = $state<DocVersion[]>([]);
	let selected = $state<DocVersion | null>(null);
	let label = $state('');
	let previewHtml = $state('');

	async function refresh() {
		versions = await storage.listVersions(docId);
		if (selected && !versions.some((v) => v.id === selected!.id)) selected = null;
	}

	$effect(() => {
		if (editorUi.historyOpen) {
			label = '';
			selected = null;
			refresh();
		}
	});

	$effect(() => {
		const v = selected;
		if (!v) {
			previewHtml = '';
			return;
		}
		const ed = new Editor({
			extensions: buildExtensions({ headless: true }),
			content: v.content ?? ''
		});
		let html = ed.getHTML();
		ed.destroy();
		// Stored files are referenced as asset:<id>; swap them for object URLs before rendering.
		const refs = [...new Set(html.match(/asset:[\w-]+/g) ?? [])];
		previewHtml = html.replace(/src="asset:/g, 'data-src="asset:');
		(async () => {
			for (const ref of refs) {
				const url = await resolveAssetUrl(ref);
				if (url) html = html.split(ref).join(url);
			}
			if (selected === v) previewHtml = html;
		})();
	});

	export async function saveVersion(versionLabel: string | null = null) {
		const ed = handle.editor;
		if (!ed) return;
		try {
			await storage.saveVersion({
				id: uid('v'),
				docId,
				title: documents.displayTitle(documents.get(docId)),
				label: versionLabel,
				createdAt: Date.now(),
				content: ed.getJSON()
			});
			await refresh();
			toaster.success({ title: 'Version saved', description: versionLabel ?? undefined });
		} catch (err) {
			notifyError(err, 'Could not save version');
		}
	}

	async function restore(v: DocVersion) {
		const ed = handle.editor;
		if (!ed) return;
		await saveVersion('Before restore');
		ed.commands.setContent(v.content ?? '', { emitUpdate: true });
		editorUi.historyOpen = false;
		toaster.success({ title: 'Version restored', description: fmt(v.createdAt) });
	}

	async function remove(v: DocVersion) {
		await storage.deleteVersion(docId, v.id);
		await refresh();
	}

	const fmt = (t: number) =>
		new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<Modal bind:open={editorUi.historyOpen} title="Version history" width="60rem">
	<div class="grid min-h-[24rem] gap-4 md:grid-cols-[18rem_1fr]">
		<aside class="space-y-3">
			<form
				class="flex gap-2"
				onsubmit={(e) => {
					e.preventDefault();
					saveVersion(label.trim() || null);
					label = '';
				}}
			>
				<input
					class="input h-9 flex-1 text-sm"
					bind:value={label}
					placeholder="Version name (optional)"
				/>
				<button
					class="btn preset-filled-primary-500 btn-sm"
					type="submit"
					title="Save current version"
				>
					<Save class="size-4" />
				</button>
			</form>
			<ul class="max-h-[26rem] space-y-1 overflow-y-auto">
				{#each versions as v (v.id)}
					<li>
						<button
							class="w-full rounded-lg px-3 py-2 text-left text-sm {selected?.id === v.id
								? 'preset-tonal-primary'
								: 'hover:preset-tonal'}"
							onclick={() => (selected = v)}
						>
							<div class="font-medium">{v.label ?? 'Autosave'}</div>
							<div class="text-xs opacity-60">{fmt(v.createdAt)}</div>
						</button>
					</li>
				{:else}
					<li class="flex flex-col items-center gap-2 py-10 text-center text-sm opacity-60">
						<History class="size-6" />
						No versions yet. Press Ctrl/⌘+S to save one.
					</li>
				{/each}
			</ul>
		</aside>
		<section class="flex min-w-0 flex-col rounded-lg border border-surface-200-800">
			{#if selected}
				<div
					class="flex items-center justify-between gap-2 border-b border-surface-200-800 px-3 py-2"
				>
					<div class="min-w-0 truncate text-sm">
						<strong>{selected.label ?? 'Autosave'}</strong>
						<span class="opacity-60">· {fmt(selected.createdAt)}</span>
					</div>
					<div class="flex gap-1">
						<button class="btn preset-tonal-error btn-sm" onclick={() => remove(selected!)}>
							<Trash2 class="size-4" /> Delete
						</button>
						<button class="btn preset-filled-primary-500 btn-sm" onclick={() => restore(selected!)}>
							<RotateCcw class="size-4" /> Restore
						</button>
					</div>
				</div>
				<div class="yo-prose max-h-[26rem] overflow-y-auto p-4 text-sm">
					{@html previewHtml}
				</div>
			{:else}
				<div class="m-auto p-6 text-sm opacity-60">Select a version to preview it.</div>
			{/if}
		</section>
	</div>
</Modal>
