<script lang="ts">
	import { Download, HardDrive, Monitor, Moon, Sun, Trash2, Upload } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import Modal from '#lib/components/ui/Modal.svelte';
	import { settings, THEMES } from '#lib/stores/settings.svelte.ts';
	import { storage } from '#lib/storage/index.ts';
	import { formatBytes } from '#lib/storage/assets.ts';
	import { downloadText, exportBackup, importFiles } from '#lib/editor/transfer.ts';
	import { pickFiles } from '#lib/editor/files.ts';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { notifyError, toaster } from '#lib/stores/toast.ts';
	import type { ColorMode } from '#lib/types.ts';

	let { open = $bindable(false) }: { open: boolean } = $props();
	let usage = $state<{ used: number; quota: number | null } | null>(null);
	let busy = $state(false);

	$effect(() => {
		if (open) storage.usage?.().then((u) => (usage = u));
	});

	const modes: { id: ColorMode; label: string; icon: any }[] = [
		{ id: 'light', label: 'Light', icon: Sun },
		{ id: 'dark', label: 'Dark', icon: Moon },
		{ id: 'system', label: 'System', icon: Monitor }
	];

	async function backup() {
		busy = true;
		try {
			downloadText(
				`youroffice-backup-${new Date().toISOString().slice(0, 10)}.json`,
				await exportBackup(),
				'application/json'
			);
		} catch (err) {
			notifyError(err, 'Backup failed');
		} finally {
			busy = false;
		}
	}

	async function restore() {
		const files = await pickFiles('.json,application/json', false);
		if (!files.length) return;
		busy = true;
		try {
			const docs = await importFiles(files);
			toaster.success({ title: 'Backup restored', description: `${docs.length} pages imported` });
		} catch (err) {
			notifyError(err, 'Restore failed');
		} finally {
			busy = false;
		}
	}

	async function wipe() {
		if (
			!confirm(
				'Delete ALL pages, versions and files stored in this browser? This cannot be undone.'
			)
		)
			return;
		for (const d of [...documents.all]) await documents.deleteForever(d.id);
		for (const a of await storage.listAssets()) await storage.deleteAsset(a.id);
		open = false;
		goto('/');
	}
</script>

<Modal bind:open title="Settings" width="44rem">
	<div class="space-y-6">
		<section class="space-y-2">
			<h3 class="text-sm font-semibold opacity-70">Appearance</h3>
			<div class="grid grid-cols-3 gap-1 rounded-lg bg-surface-100-900 p-1">
				{#each modes as m (m.id)}
					<button
						class="btn btn-sm {settings.mode === m.id
							? 'preset-filled-surface-50-950 shadow'
							: 'hover:preset-tonal'}"
						onclick={() => (settings.mode = m.id)}
					>
						<m.icon class="size-4" />
						{m.label}
					</button>
				{/each}
			</div>
		</section>

		<section class="space-y-2">
			<h3 class="text-sm font-semibold opacity-70">Theme</h3>
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{#each THEMES as t (t)}
					<button
						data-theme={t}
						class="flex flex-col gap-2 card border-2 bg-surface-50-950 p-2 text-left transition hover:scale-[1.02] {settings.theme ===
						t
							? 'border-primary-500'
							: 'border-surface-200-800'}"
						onclick={() => (settings.theme = t)}
					>
						<span class="text-sm font-medium capitalize">{t}</span>
						<span class="flex gap-1">
							<span class="h-3 flex-1 rounded-full bg-primary-500"></span>
							<span class="h-3 flex-1 rounded-full bg-secondary-500"></span>
							<span class="h-3 flex-1 rounded-full bg-tertiary-500"></span>
							<span class="h-3 flex-1 rounded-full bg-surface-500"></span>
						</span>
					</button>
				{/each}
			</div>
		</section>

		<section class="space-y-2">
			<h3 class="text-sm font-semibold opacity-70">Editor</h3>
			<label class="flex items-center gap-3">
				<input type="checkbox" class="checkbox" bind:checked={settings.spellcheck} />
				<span>Check spelling while typing</span>
			</label>
			<label class="flex items-center gap-3">
				<input type="checkbox" class="checkbox" bind:checked={settings.toolbarOpen} />
				<span>Show formatting toolbar</span>
			</label>
			<label class="flex items-center gap-3">
				<input type="checkbox" class="checkbox" bind:checked={settings.outlineOpen} />
				<span>Show document outline</span>
			</label>
		</section>

		<section class="space-y-3">
			<h3 class="text-sm font-semibold opacity-70">Storage</h3>
			<div class="flex items-center gap-3 card border border-surface-200-800 p-3">
				<HardDrive class="size-5 opacity-70" />
				<div class="text-sm">
					<div class="font-medium">{storage.label}</div>
					<div class="opacity-70">
						{#if usage}
							{formatBytes(usage.used)} used{usage.quota ? ` of ${formatBytes(usage.quota)}` : ''}
						{:else}
							Calculating…
						{/if}
						· {documents.active.length} pages
					</div>
				</div>
			</div>
			<p class="text-xs opacity-60">
				Pages are saved in this browser's local storage and uploaded files in its IndexedDB.
				Clearing site data removes them, so export a backup regularly. Cloud storage (e.g. Google
				Drive) can be added later through the storage provider interface.
			</p>
			<div class="flex flex-wrap gap-2">
				<button class="btn preset-tonal" disabled={busy} onclick={backup}>
					<Download class="size-4" /> Export backup
				</button>
				<button class="btn preset-tonal" disabled={busy} onclick={restore}>
					<Upload class="size-4" /> Restore backup
				</button>
				<button class="ml-auto btn preset-tonal-error" disabled={busy} onclick={wipe}>
					<Trash2 class="size-4" /> Delete all data
				</button>
			</div>
		</section>
	</div>
</Modal>
