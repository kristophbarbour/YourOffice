<script lang="ts">
	import { goto } from '$app/navigation';
	import { FilePlus, Star, Upload } from '@lucide/svelte';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { importFiles } from '#lib/editor/transfer.ts';
	import { pickFiles } from '#lib/editor/files.ts';
	import { notifyError } from '#lib/stores/toast.ts';

	async function newPage() {
		const doc = await documents.create();
		goto(`/doc/${doc.id}`);
	}

	async function importDocs() {
		const files = await pickFiles('.md,.markdown,.txt,.html,.htm,.json');
		if (!files.length) return;
		try {
			const [first] = await importFiles(files);
			if (first) goto(`/doc/${first.id}`);
		} catch (err) {
			notifyError(err, 'Import failed');
		}
	}

	const greeting = (() => {
		const h = new Date().getHours();
		return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
	})();

	const fmt = (t: number) =>
		new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<div class="h-full overflow-y-auto">
	<div class="mx-auto max-w-4xl space-y-10 px-6 py-14">
		<header class="space-y-2">
			<h1 class="text-3xl font-bold">{greeting} 👋</h1>
			<p class="opacity-70">Pick up where you left off, or start something new.</p>
		</header>

		<div class="grid gap-3 sm:grid-cols-2">
			<button
				class="flex items-center gap-4 card border border-surface-200-800 p-4 text-left transition hover:preset-tonal"
				onclick={newPage}
			>
				<span class="flex size-10 items-center justify-center rounded-lg preset-filled-primary-500">
					<FilePlus class="size-5" />
				</span>
				<span>
					<span class="block font-semibold">New page</span>
					<span class="block text-sm opacity-70">Start from a blank document</span>
				</span>
			</button>
			<button
				class="flex items-center gap-4 card border border-surface-200-800 p-4 text-left transition hover:preset-tonal"
				onclick={importDocs}
			>
				<span
					class="flex size-10 items-center justify-center rounded-lg preset-filled-secondary-500"
				>
					<Upload class="size-5" />
				</span>
				<span>
					<span class="block font-semibold">Import</span>
					<span class="block text-sm opacity-70">Markdown, text, HTML or a backup</span>
				</span>
			</button>
		</div>

		{#if documents.favorites.length}
			<section class="space-y-3">
				<h2 class="flex items-center gap-2 text-sm font-semibold uppercase opacity-60">
					<Star class="size-4" /> Favorites
				</h2>
				<div class="grid gap-3 sm:grid-cols-3">
					{#each documents.favorites as d (d.id)}
						<a
							href="/doc/{d.id}"
							class="card border border-surface-200-800 p-4 transition hover:preset-tonal"
						>
							<div class="text-2xl">{d.icon || '📄'}</div>
							<div class="mt-2 truncate font-medium">{documents.displayTitle(d)}</div>
						</a>
					{/each}
				</div>
			</section>
		{/if}

		<section class="space-y-3">
			<h2 class="text-sm font-semibold uppercase opacity-60">Recently edited</h2>
			{#if documents.recent.length}
				<ul
					class="divide-y divide-surface-200-800 overflow-hidden rounded-xl border border-surface-200-800"
				>
					{#each documents.recent as d (d.id)}
						<li>
							<a
								href="/doc/{d.id}"
								class="flex items-center gap-3 px-4 py-3 transition hover:preset-tonal"
							>
								<span class="text-xl">{d.icon || '📄'}</span>
								<span class="min-w-0 flex-1">
									<span class="block truncate font-medium">{documents.displayTitle(d)}</span>
									<span class="block truncate text-xs opacity-60">
										{documents
											.breadcrumbs(d.id)
											.map((b) => documents.displayTitle(b))
											.join(' / ') || 'Top level'}
									</span>
								</span>
								<span class="shrink-0 text-xs opacity-60">{fmt(d.updatedAt)}</span>
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="opacity-60">No pages yet. Create your first one above.</p>
			{/if}
		</section>
	</div>
</div>
