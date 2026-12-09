<script lang="ts">
	import { FileText, Globe, Hash, Paperclip, Upload } from '@lucide/svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import type { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import { editorUi } from '#lib/editor/ui.svelte.ts';
	import { docIdFromHref } from '#lib/editor/links.ts';
	import { pickFiles } from '#lib/editor/files.ts';
	import { assetRef, formatBytes, isAssetRef, uploadAsset } from '#lib/storage/assets.ts';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { notifyError } from '#lib/stores/toast.ts';

	let { handle, docId }: { handle: EditorHandle; docId: string } = $props();

	type Tab = 'web' | 'page' | 'heading' | 'file';
	let tab = $state<Tab>('web');
	let url = $state('');
	let text = $state('');
	let pageQuery = $state('');
	let fileLabel = $state('');
	let hasSelection = $state(false);
	let existing = $state(false);

	const tabs: { id: Tab; label: string; icon: any }[] = [
		{ id: 'web', label: 'Web', icon: Globe },
		{ id: 'page', label: 'Page', icon: FileText },
		{ id: 'heading', label: 'Heading', icon: Hash },
		{ id: 'file', label: 'File', icon: Paperclip }
	];

	const pages = $derived(
		documents.active
			.filter((d) => d.id !== docId)
			.filter((d) =>
				documents.displayTitle(d).toLowerCase().includes(pageQuery.trim().toLowerCase())
			)
			.sort((a, b) => b.updatedAt - a.updatedAt)
			.slice(0, 50)
	);

	// Initialise from the current selection whenever the dialog opens.
	$effect(() => {
		if (!editorUi.linkDialog) return;
		const ed = handle.editor;
		if (!ed) return;
		const href = (ed.getAttributes('link').href as string | undefined) ?? '';
		existing = !!href;
		const { from, to, empty } = ed.state.selection;
		hasSelection = !empty || existing;
		text = empty ? '' : ed.state.doc.textBetween(from, to, ' ');
		url = href;
		pageQuery = '';
		fileLabel = '';
		tab = docIdFromHref(href)
			? 'page'
			: href.startsWith('#')
				? 'heading'
				: isAssetRef(href)
					? 'file'
					: 'web';
	});

	function apply(href: string, label?: string) {
		const ed = handle.editor;
		if (!ed || !href) return;
		if (tab === 'web' && !/^([a-z][a-z0-9+.-]*:|\/|#|mailto:)/i.test(href))
			href = `https://${href}`;
		const chain = ed.chain().focus();
		if (hasSelection) {
			chain.extendMarkRange('link').setLink({ href }).run();
		} else {
			const display = text.trim() || label || href;
			chain
				.insertContent([
					{ type: 'text', text: display, marks: [{ type: 'link', attrs: { href } }] },
					{ type: 'text', text: ' ' }
				])
				.run();
		}
		editorUi.linkDialog = false;
	}

	function removeLink() {
		handle.editor?.chain().focus().extendMarkRange('link').unsetLink().run();
		editorUi.linkDialog = false;
	}

	async function uploadForLink() {
		const [file] = await pickFiles('*/*', false);
		if (!file) return;
		try {
			const meta = await uploadAsset(file);
			fileLabel = `${meta.name} (${formatBytes(meta.size)})`;
			apply(assetRef(meta.id), `📎 ${meta.name}`);
		} catch (err) {
			notifyError(err, 'Upload failed');
		}
	}
</script>

<Modal bind:open={editorUi.linkDialog} title={existing ? 'Edit link' : 'Insert link'} width="34rem">
	<div class="space-y-4">
		<div class="grid grid-cols-4 gap-1 rounded-lg bg-surface-100-900 p-1">
			{#each tabs as t (t.id)}
				<button
					type="button"
					class="btn btn-sm {tab === t.id
						? 'preset-filled-surface-50-950 shadow'
						: 'hover:preset-tonal'}"
					onclick={() => (tab = t.id)}
				>
					<t.icon class="size-4" />
					{t.label}
				</button>
			{/each}
		</div>

		{#if !hasSelection}
			<label class="label">
				<span class="label-text">Text to display</span>
				<input class="input" bind:value={text} placeholder="Defaults to the link target" />
			</label>
		{/if}

		{#if tab === 'web'}
			<form
				class="space-y-3"
				onsubmit={(e) => {
					e.preventDefault();
					apply(url.trim());
				}}
			>
				<label class="label">
					<span class="label-text">URL</span>
					<!-- svelte-ignore a11y_autofocus -->
					<input class="input" bind:value={url} placeholder="https://example.com" autofocus />
				</label>
				<div class="flex justify-end gap-2">
					{#if existing}
						<button type="button" class="btn preset-tonal-error" onclick={removeLink}>
							Remove link
						</button>
					{/if}
					<button type="submit" class="btn preset-filled-primary-500" disabled={!url.trim()}>
						Apply
					</button>
				</div>
			</form>
		{:else if tab === 'page'}
			<input class="input" bind:value={pageQuery} placeholder="Search pages…" />
			<ul class="max-h-72 space-y-0.5 overflow-y-auto">
				{#each pages as p (p.id)}
					<li>
						<button
							class="btn w-full justify-start hover:preset-tonal"
							onclick={() =>
								apply(`/doc/${p.id}`, `${p.icon || '📄'} ${documents.displayTitle(p)}`)}
						>
							<span>{p.icon || '📄'}</span>
							<span class="truncate">{documents.displayTitle(p)}</span>
							<span class="ml-auto truncate text-xs opacity-50">
								{documents
									.breadcrumbs(p.id)
									.map((b) => documents.displayTitle(b))
									.join(' / ')}
							</span>
						</button>
					</li>
				{:else}
					<li class="py-6 text-center text-sm opacity-60">No pages found</li>
				{/each}
			</ul>
		{:else if tab === 'heading'}
			<ul class="max-h-72 space-y-0.5 overflow-y-auto">
				{#each handle.toc as h (h.id)}
					<li>
						<button
							class="btn w-full justify-start hover:preset-tonal"
							style="padding-left: {0.75 + (h.level - 1) * 1}rem"
							onclick={() => apply(`#${h.id}`, h.textContent)}
						>
							<Hash class="size-3.5 opacity-50" />
							<span class="truncate">{h.textContent}</span>
						</button>
					</li>
				{:else}
					<li class="py-6 text-center text-sm opacity-60">This document has no headings yet.</li>
				{/each}
			</ul>
		{:else}
			<div class="space-y-3 text-center">
				<p class="text-sm opacity-70">
					Upload a document (PDF, Word, spreadsheet, anything) and link to it. The file is stored in
					this browser alongside the page.
				</p>
				<button class="btn preset-filled-primary-500" onclick={uploadForLink}>
					<Upload class="size-4" /> Choose file
				</button>
				{#if fileLabel}<p class="text-sm">{fileLabel}</p>{/if}
			</div>
		{/if}
	</div>
</Modal>
