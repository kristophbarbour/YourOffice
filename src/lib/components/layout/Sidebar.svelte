<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		ChevronRight,
		ChevronsLeft,
		FilePlus,
		Keyboard,
		NotebookPen,
		Plus,
		RotateCcw,
		Search,
		Settings,
		Trash2,
		Upload,
		X
	} from '@lucide/svelte';
	import DocTreeItem from './DocTreeItem.svelte';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { settings } from '#lib/stores/settings.svelte.ts';
	import { notifyError, toaster } from '#lib/stores/toast.ts';
	import { editorUi } from '#lib/editor/ui.svelte.ts';
	import { importFiles } from '#lib/editor/transfer.ts';
	import { pickFiles } from '#lib/editor/files.ts';

	let { onsearch, onsettings }: { onsearch: () => void; onsettings: () => void } = $props();

	let trashOpen = $state(false);
	let rootDrop = $state(false);

	const roots = $derived(documents.children(null));

	async function newPage() {
		const doc = await documents.create();
		goto(`/doc/${doc.id}`);
	}

	async function importDocs() {
		const files = await pickFiles(
			'.md,.markdown,.txt,.html,.htm,.json,text/markdown,text/plain,text/html'
		);
		if (!files.length) return;
		try {
			const created = await importFiles(files);
			toaster.success({
				title: `Imported ${created.length} page${created.length === 1 ? '' : 's'}`
			});
			if (created[0]) goto(`/doc/${created[0].id}`);
		} catch (err) {
			notifyError(err, 'Import failed');
		}
	}

	const sectionHead =
		'flex items-center gap-1 px-2 pt-4 pb-1 text-xs font-semibold tracking-wide uppercase opacity-60';
	const navBtn =
		'flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm hover:bg-surface-200-800/60';
</script>

<aside
	class="no-print flex h-full w-64 shrink-0 flex-col border-r border-surface-200-800 bg-surface-100-900"
	aria-label="Workspace"
>
	<div class="flex h-12 items-center gap-2 px-3">
		<span class="flex size-7 items-center justify-center rounded-lg preset-filled-primary-500">
			<NotebookPen class="size-4" />
		</span>
		<a href="/" class="flex-1 truncate font-semibold">YourOffice</a>
		<button
			class="btn-icon btn-icon-sm hover:preset-tonal"
			title="Hide sidebar (Ctrl+\)"
			onclick={() => (settings.sidebarOpen = false)}
		>
			<ChevronsLeft />
		</button>
	</div>

	<div class="space-y-0.5 px-2">
		<button class={navBtn} onclick={onsearch}>
			<Search class="size-4 opacity-70" /> Search
			<kbd class="ml-auto kbd text-[10px] opacity-70">Ctrl P</kbd>
		</button>
		<button class={navBtn} onclick={newPage}>
			<FilePlus class="size-4 opacity-70" /> New page
			<kbd class="ml-auto kbd text-[10px] opacity-70">Ctrl Alt N</kbd>
		</button>
		<button class={navBtn} onclick={importDocs}>
			<Upload class="size-4 opacity-70" /> Import
		</button>
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
		{#if documents.favorites.length}
			<div class={sectionHead}>Favorites</div>
			<ul role="tree" aria-label="Favorites">
				{#each documents.favorites as doc (doc.id)}
					<DocTreeItem {doc} showChildren={false} />
				{/each}
			</ul>
		{/if}

		<div
			class="{sectionHead} rounded-md {rootDrop ? 'ring-2 ring-primary-500' : ''}"
			role="presentation"
			ondragover={(e) => {
				if (e.dataTransfer?.types.includes('application/x-yo-doc')) {
					e.preventDefault();
					rootDrop = true;
				}
			}}
			ondragleave={() => (rootDrop = false)}
			ondrop={(e) => {
				e.preventDefault();
				rootDrop = false;
				const id = e.dataTransfer?.getData('application/x-yo-doc');
				if (id) documents.move(id, null);
			}}
		>
			<span class="flex-1">Pages</span>
			<button
				class="flex size-5 items-center justify-center rounded opacity-80 hover:preset-tonal"
				title="New page"
				onclick={newPage}
			>
				<Plus class="size-4" />
			</button>
		</div>
		<ul role="tree" aria-label="Pages">
			{#each roots as doc (doc.id)}
				<DocTreeItem {doc} />
			{:else}
				<li class="px-2 py-3 text-sm opacity-60">No pages yet.</li>
			{/each}
		</ul>

		<button class="{sectionHead} w-full hover:opacity-100" onclick={() => (trashOpen = !trashOpen)}>
			<ChevronRight class="size-3.5 transition-transform {trashOpen ? 'rotate-90' : ''}" />
			<span class="flex-1 text-left">Trash</span>
			{#if documents.trashed.length}<span class="badge preset-tonal text-[10px]">
					{documents.trashed.length}
				</span>{/if}
		</button>
		{#if trashOpen}
			<ul class="space-y-0.5">
				{#each documents.trashed as doc (doc.id)}
					<li
						class="group flex h-8 items-center gap-1 rounded-md pr-1 pl-2 text-sm hover:bg-surface-200-800/60"
					>
						<span class="w-5 text-center opacity-60">{doc.icon || '📄'}</span>
						<span class="flex-1 truncate opacity-70">{documents.displayTitle(doc)}</span>
						<button
							class="flex size-6 items-center justify-center rounded hover:preset-tonal"
							title="Restore"
							onclick={() => documents.restore(doc.id)}
						>
							<RotateCcw class="size-3.5" />
						</button>
						<button
							class="flex size-6 items-center justify-center rounded hover:preset-tonal-error"
							title="Delete forever"
							onclick={() => {
								if (confirm(`Permanently delete “${documents.displayTitle(doc)}”?`))
									documents.deleteForever(doc.id);
							}}
						>
							<X class="size-3.5" />
						</button>
					</li>
				{:else}
					<li class="px-2 py-2 text-sm opacity-50">Trash is empty.</li>
				{/each}
				{#if documents.trashed.length}
					<li>
						<button
							class="mt-1 btn w-full preset-tonal-error btn-sm"
							onclick={() => {
								if (confirm('Permanently delete everything in the trash?')) documents.emptyTrash();
							}}
						>
							<Trash2 class="size-3.5" /> Empty trash
						</button>
					</li>
				{/if}
			</ul>
		{/if}
	</div>

	<div class="space-y-0.5 border-t border-surface-200-800 p-2">
		<button class={navBtn} onclick={() => (editorUi.shortcutsOpen = true)}>
			<Keyboard class="size-4 opacity-70" /> Shortcuts
		</button>
		<button class={navBtn} onclick={onsettings}>
			<Settings class="size-4 opacity-70" /> Settings & themes
		</button>
	</div>
</aside>
