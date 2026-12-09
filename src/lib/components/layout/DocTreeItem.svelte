<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		ChevronRight,
		Copy,
		Ellipsis,
		FilePlus,
		Pencil,
		Star,
		StarOff,
		Trash2,
		ArrowUpToLine
	} from '@lucide/svelte';
	import Self from './DocTreeItem.svelte';
	import DropdownMenu, { type DropdownItem } from '#lib/components/ui/DropdownMenu.svelte';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { settings } from '#lib/stores/settings.svelte.ts';
	import { toaster } from '#lib/stores/toast.ts';
	import type { DocMeta } from '#lib/types.ts';

	let {
		doc,
		depth = 0,
		showChildren = true
	}: { doc: DocMeta; depth?: number; showChildren?: boolean } = $props();

	const children = $derived(showChildren ? documents.children(doc.id) : []);
	const expanded = $derived(!!settings.expanded[doc.id]);
	const active = $derived(page.params.id === doc.id);
	let renaming = $state(false);
	let draft = $state('');
	let dropTarget = $state(false);

	function toggle() {
		settings.expanded[doc.id] = !expanded;
	}

	async function addChild() {
		const child = await documents.create({ parentId: doc.id });
		settings.expanded[doc.id] = true;
		goto(`/doc/${child.id}`);
	}

	function startRename() {
		draft = doc.title;
		renaming = true;
	}

	async function commitRename() {
		if (!renaming) return;
		renaming = false;
		if (draft !== doc.title) await documents.update(doc.id, { title: draft.trim() });
	}

	async function trash() {
		await documents.trash(doc.id);
		toaster.info({ title: `“${documents.displayTitle(doc)}” moved to trash` });
		if (active || documents.breadcrumbs(page.params.id ?? '').some((d) => d.id === doc.id))
			goto('/');
	}

	const items: DropdownItem[] = $derived([
		{ value: 'add', label: 'Add sub-page', icon: FilePlus, onSelect: addChild },
		{ value: 'rename', label: 'Rename', icon: Pencil, onSelect: startRename },
		{
			value: 'fav',
			label: doc.favorite ? 'Remove from favorites' : 'Add to favorites',
			icon: doc.favorite ? StarOff : Star,
			onSelect: () => documents.update(doc.id, { favorite: !doc.favorite }, false)
		},
		{
			value: 'dup',
			label: 'Duplicate',
			icon: Copy,
			onSelect: async () => {
				const c = await documents.duplicate(doc.id);
				if (c) goto(`/doc/${c.id}`);
			}
		},
		...(doc.parentId
			? [
					{
						value: 'root',
						label: 'Move to top level',
						icon: ArrowUpToLine,
						onSelect: () => documents.move(doc.id, null)
					}
				]
			: []),
		{
			value: 'trash',
			label: 'Move to trash',
			icon: Trash2,
			danger: true,
			separator: true,
			onSelect: trash
		}
	]);
</script>

<li>
	<div
		class="group flex h-8 items-center gap-0.5 rounded-md pr-1 text-sm transition {active
			? 'preset-tonal-primary font-medium'
			: 'hover:bg-surface-200-800/60'} {dropTarget ? 'ring-2 ring-primary-500' : ''}"
		style="padding-left: {0.25 + depth * 0.9}rem"
		draggable={!renaming}
		role="treeitem"
		aria-selected={active}
		aria-expanded={children.length ? expanded : undefined}
		tabindex="-1"
		ondragstart={(e) => {
			e.dataTransfer?.setData('application/x-yo-doc', doc.id);
			e.dataTransfer!.effectAllowed = 'move';
		}}
		ondragover={(e) => {
			if (e.dataTransfer?.types.includes('application/x-yo-doc')) {
				e.preventDefault();
				dropTarget = true;
			}
		}}
		ondragleave={() => (dropTarget = false)}
		ondrop={(e) => {
			e.preventDefault();
			e.stopPropagation();
			dropTarget = false;
			const id = e.dataTransfer?.getData('application/x-yo-doc');
			if (id && id !== doc.id) {
				documents.move(id, doc.id);
				settings.expanded[doc.id] = true;
			}
		}}
	>
		{#if showChildren}
			<button
				class="flex size-5 shrink-0 items-center justify-center rounded hover:bg-surface-300-700/60 {children.length
					? ''
					: 'opacity-0 group-hover:opacity-40'}"
				aria-label={expanded ? 'Collapse' : 'Expand'}
				onclick={toggle}
			>
				<ChevronRight class="size-3.5 transition-transform {expanded ? 'rotate-90' : ''}" />
			</button>
		{/if}
		{#if renaming}
			<!-- svelte-ignore a11y_autofocus -->
			<input
				class="input h-6 flex-1 px-1 text-sm"
				bind:value={draft}
				autofocus
				onblur={commitRename}
				onkeydown={(e) => {
					if (e.key === 'Enter') commitRename();
					if (e.key === 'Escape') renaming = false;
				}}
			/>
		{:else}
			<a
				href="/doc/{doc.id}"
				class="flex min-w-0 flex-1 items-center gap-1.5 py-1"
				ondblclick={(e) => {
					e.preventDefault();
					startRename();
				}}
			>
				<span class="w-5 shrink-0 text-center">{doc.icon || '📄'}</span>
				<span class="truncate">{documents.displayTitle(doc)}</span>
			</a>
			<div
				class="flex shrink-0 items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100"
			>
				<DropdownMenu
					{items}
					title="Page actions"
					triggerClass="flex size-6 items-center justify-center rounded hover:bg-surface-300-700/60"
				>
					{#snippet trigger()}<Ellipsis class="size-4" />{/snippet}
				</DropdownMenu>
				{#if showChildren}
					<button
						class="flex size-6 items-center justify-center rounded hover:bg-surface-300-700/60"
						title="Add sub-page"
						onclick={addChild}
					>
						<FilePlus class="size-3.5" />
					</button>
				{/if}
			</div>
		{/if}
	</div>
	{#if expanded && children.length}
		<ul role="group">
			{#each children as child (child.id)}
				<Self doc={child} depth={depth + 1} />
			{/each}
		</ul>
	{/if}
</li>
