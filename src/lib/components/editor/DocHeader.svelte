<script lang="ts">
	import { ImagePlus, Images, Smile, Trash2 } from '@lucide/svelte';
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import EmojiPicker from './EmojiPicker.svelte';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { assetRef, isAssetRef, resolveAssetUrl, uploadAsset } from '#lib/storage/assets.ts';
	import { pickFiles } from '#lib/editor/files.ts';
	import { notifyError } from '#lib/stores/toast.ts';
	import type { DocMeta } from '#lib/types.ts';

	interface Props {
		doc: DocMeta;
		onenter: () => void;
	}
	let { doc, onenter }: Props = $props();

	let title = $state('');
	let titleEl: HTMLTextAreaElement | undefined = $state();
	let coverOpen = $state(false);
	let coverUrl = $state<string | null>(null);
	let saveTimer: ReturnType<typeof setTimeout> | undefined;

	// Sync the local title when switching documents (not on every save).
	let lastId = '';
	$effect(() => {
		if (doc.id !== lastId) {
			lastId = doc.id;
			title = doc.title;
		}
	});

	$effect(() => {
		const c = doc.cover;
		if (c && (isAssetRef(c) || /^https?:/.test(c))) {
			resolveAssetUrl(c).then((u) => (coverUrl = u));
		} else coverUrl = null;
	});

	// Auto-grow the title textarea.
	$effect(() => {
		void title;
		if (!titleEl) return;
		titleEl.style.height = 'auto';
		titleEl.style.height = `${titleEl.scrollHeight}px`;
	});

	function onTitleInput() {
		clearTimeout(saveTimer);
		const id = doc.id;
		const value = title;
		saveTimer = setTimeout(() => documents.update(id, { title: value }), 300);
	}

	const GRADIENTS = [
		'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
		'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
		'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
		'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
		'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
		'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
		'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
		'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
		'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
		'linear-gradient(135deg, #0f2027 0%, #2c5364 100%)',
		'linear-gradient(120deg, #d4fc79 0%, #96e6a1 100%)',
		'linear-gradient(to right, #434343 0%, #000000 100%)'
	];

	function setCover(cover: string | null) {
		documents.update(doc.id, { cover });
		coverOpen = false;
	}

	async function uploadCover() {
		const [file] = await pickFiles('image/*', false);
		if (!file) return;
		try {
			const meta = await uploadAsset(file);
			setCover(assetRef(meta.id));
		} catch (err) {
			notifyError(err, 'Could not upload cover');
		}
	}

	const coverStyle = $derived(
		!doc.cover
			? ''
			: coverUrl
				? `background-image:url("${coverUrl}"); background-size:cover; background-position:center`
				: `background:${doc.cover}`
	);
</script>

{#snippet coverMenu(label: string, cls: string)}
	<Popover
		open={coverOpen}
		onOpenChange={(d) => (coverOpen = d.open)}
		positioning={{ placement: 'bottom-end' }}
	>
		<Popover.Trigger class={cls}><Images class="size-4" /> {label}</Popover.Trigger>
		<Portal>
			<Popover.Positioner class="z-50!">
				<Popover.Content
					class="w-80 space-y-3 card border border-surface-200-800 bg-surface-50-950 p-3 shadow-xl"
				>
					<div class="grid grid-cols-4 gap-2">
						{#each GRADIENTS as g (g)}
							<button
								class="h-12 rounded-md border border-surface-200-800"
								style="background:{g}"
								aria-label="Gradient cover"
								onclick={() => setCover(g)}
							></button>
						{/each}
					</div>
					<div class="flex gap-2">
						<button class="btn flex-1 preset-tonal btn-sm" onclick={uploadCover}>
							<ImagePlus class="size-4" /> Upload image
						</button>
						{#if doc.cover}
							<button class="btn preset-tonal-error btn-sm" onclick={() => setCover(null)}>
								<Trash2 class="size-4" /> Remove
							</button>
						{/if}
					</div>
				</Popover.Content>
			</Popover.Positioner>
		</Portal>
	</Popover>
{/snippet}

{#if doc.cover}
	<div class="group relative h-52 w-full print:h-32" style={coverStyle}>
		<div class="no-print absolute right-4 bottom-3 opacity-0 transition group-hover:opacity-100">
			{@render coverMenu('Change cover', 'btn btn-sm preset-filled-surface-50-950 shadow')}
		</div>
	</div>
{/if}

<div class="yo-page-width mx-auto px-6 sm:px-14 {doc.cover ? '' : 'pt-14'}">
	<div class="group">
		{#if doc.icon}
			<div class="relative z-10 {doc.cover ? '-mt-10' : ''} mb-2">
				<EmojiPicker
					triggerClass="rounded-xl p-1 text-6xl leading-none hover:bg-surface-200-800/60"
					onpick={(e) => documents.update(doc.id, { icon: e })}
				>
					{#snippet trigger()}{doc.icon}{/snippet}
				</EmojiPicker>
			</div>
		{/if}
		<div
			class="no-print flex min-h-8 gap-1 text-sm opacity-0 transition group-hover:opacity-70 focus-within:opacity-70 {doc.cover &&
			!doc.icon
				? 'pt-3'
				: ''}"
		>
			{#if !doc.icon}
				<EmojiPicker
					triggerClass="btn btn-sm hover:preset-tonal"
					onpick={(e) => documents.update(doc.id, { icon: e })}
				>
					{#snippet trigger()}<Smile class="size-4" /> Add icon{/snippet}
				</EmojiPicker>
			{/if}
			{#if !doc.cover}
				{@render coverMenu('Add cover', 'btn btn-sm hover:preset-tonal')}
			{/if}
		</div>
		<textarea
			bind:this={titleEl}
			bind:value={title}
			oninput={onTitleInput}
			onkeydown={(e) => {
				if (e.key === 'Enter' || e.key === 'ArrowDown') {
					e.preventDefault();
					onenter();
				}
			}}
			rows="1"
			placeholder="Untitled"
			aria-label="Page title"
			class="yo-title w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-4xl leading-tight font-bold outline-none placeholder:opacity-30 focus:ring-0 sm:text-[2.6rem]"
		></textarea>
	</div>
</div>
