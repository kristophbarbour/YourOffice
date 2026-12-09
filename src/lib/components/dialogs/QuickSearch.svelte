<script lang="ts">
	import { goto } from '$app/navigation';
	import { FilePlus, Search } from '@lucide/svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { storage } from '#lib/storage/index.ts';
	import { docPlainText } from '#lib/editor/transfer.ts';

	let { open = $bindable(false) }: { open: boolean } = $props();

	let query = $state('');
	let index = $state(0);
	let texts = $state<Record<string, string>>({});

	$effect(() => {
		if (!open) return;
		query = '';
		index = 0;
		// Load page bodies for full-text search.
		(async () => {
			const map: Record<string, string> = {};
			for (const d of documents.active) {
				const rec = await storage.getDocument(d.id);
				if (rec) map[d.id] = docPlainText(rec);
			}
			texts = map;
		})();
	});

	const results = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const list = documents.active.map((d) => {
			const title = documents.displayTitle(d);
			const body = texts[d.id] ?? '';
			let score = 0;
			let snippet = '';
			if (!q) score = d.updatedAt;
			else if (title.toLowerCase().startsWith(q)) score = 3e15;
			else if (title.toLowerCase().includes(q)) score = 2e15;
			else {
				const i = body.toLowerCase().indexOf(q);
				if (i >= 0) {
					score = 1e15;
					snippet = (i > 30 ? '…' : '') + body.slice(Math.max(0, i - 30), i + q.length + 50);
				}
			}
			return { d, title, score: score ? score + d.updatedAt / 1e3 : 0, snippet };
		});
		return list
			.filter((r) => r.score > 0)
			.sort((a, b) => b.score - a.score)
			.slice(0, 20);
	});

	async function choose(i: number) {
		const r = results[i];
		open = false;
		if (r) goto(`/doc/${r.d.id}`);
		else if (query.trim()) {
			const doc = await documents.create({ title: query.trim() });
			goto(`/doc/${doc.id}`);
		}
	}

	function onkeydown(e: KeyboardEvent) {
		const n = results.length + (query.trim() ? 1 : 0);
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			index = (index + 1) % Math.max(1, n);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			index = (index - 1 + n) % Math.max(1, n);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			choose(index);
		}
	}

	function highlight(text: string) {
		const q = query.trim();
		if (!q) return [{ t: text, m: false }];
		const out: { t: string; m: boolean }[] = [];
		const lower = text.toLowerCase();
		let pos = 0;
		let i: number;
		while ((i = lower.indexOf(q.toLowerCase(), pos)) !== -1) {
			if (i > pos) out.push({ t: text.slice(pos, i), m: false });
			out.push({ t: text.slice(i, i + q.length), m: true });
			pos = i + q.length;
		}
		if (pos < text.length) out.push({ t: text.slice(pos), m: false });
		return out;
	}
</script>

<Modal bind:open title="Search pages" width="38rem">
	<div class="space-y-3">
		<div class="relative">
			<Search
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 opacity-60"
			/>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				class="input pl-9"
				placeholder="Search titles and content…"
				bind:value={query}
				oninput={() => (index = 0)}
				{onkeydown}
				autofocus
			/>
		</div>
		<ul class="max-h-[22rem] space-y-0.5 overflow-y-auto">
			{#each results as r, i (r.d.id)}
				<li>
					<button
						class="w-full rounded-lg px-3 py-2 text-left {i === index
							? 'preset-tonal-primary'
							: 'hover:preset-tonal'}"
						onmouseenter={() => (index = i)}
						onclick={() => choose(i)}
					>
						<div class="flex items-center gap-2">
							<span>{r.d.icon || '📄'}</span>
							<span class="truncate font-medium">
								{#each highlight(r.title) as part, k (k)}{#if part.m}<mark class="mark">
											{part.t}
										</mark>{:else}{part.t}{/if}{/each}
							</span>
							<span class="ml-auto shrink-0 text-xs opacity-50">
								{new Date(r.d.updatedAt).toLocaleDateString()}
							</span>
						</div>
						{#if r.snippet}
							<div class="mt-0.5 truncate pl-7 text-xs opacity-70">
								{#each highlight(r.snippet) as part, k (k)}{#if part.m}<mark class="mark">
											{part.t}
										</mark>{:else}{part.t}{/if}{/each}
							</div>
						{/if}
					</button>
				</li>
			{/each}
			{#if query.trim()}
				<li>
					<button
						class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left {index ===
						results.length
							? 'preset-tonal-primary'
							: 'hover:preset-tonal'}"
						onmouseenter={() => (index = results.length)}
						onclick={() => choose(results.length)}
					>
						<FilePlus class="size-4" /> Create page “{query.trim()}”
					</button>
				</li>
			{/if}
		</ul>
	</div>
</Modal>
