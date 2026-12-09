<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { Editor } from '@tiptap/core';
	import {
		Check,
		ChevronRight,
		CircleAlert,
		Copy,
		Download,
		Ellipsis,
		Eye,
		FileCode,
		FileText,
		History,
		Keyboard,
		ListTree,
		LoaderCircle,
		Maximize2,
		PanelTop,
		Printer,
		Star,
		Trash2,
		Type
	} from '@lucide/svelte';

	import Toolbar from './Toolbar.svelte';
	import EditorBubbles from './EditorBubbles.svelte';
	import SuggestionPopup from './SuggestionPopup.svelte';
	import FindBar from './FindBar.svelte';
	import DocHeader from './DocHeader.svelte';
	import OutlinePanel from './OutlinePanel.svelte';
	import LinkDialog from '#lib/components/dialogs/LinkDialog.svelte';
	import ImageUrlDialog from '#lib/components/dialogs/ImageUrlDialog.svelte';
	import HistoryDialog from '#lib/components/dialogs/HistoryDialog.svelte';
	import DropdownMenu, { type DropdownItem } from '#lib/components/ui/DropdownMenu.svelte';

	import { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import { buildExtensions } from '#lib/editor/extensions/index.ts';
	import { editorUi, pageMenu, slashMenu } from '#lib/editor/ui.svelte.ts';
	import { setCurrentDocResolver } from '#lib/editor/commands.ts';
	import { openLink } from '#lib/editor/links.ts';
	import { PAGE_FONTS } from '#lib/editor/fonts.ts';
	import { docToHtml, docToMarkdown, downloadText, safeFilename } from '#lib/editor/transfer.ts';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { settings } from '#lib/stores/settings.svelte.ts';
	import { notifyError, toaster } from '#lib/stores/toast.ts';
	import { storage } from '#lib/storage/index.ts';
	import { uid } from '#lib/utils/id.ts';
	import type { DocRecord } from '#lib/types.ts';

	let { docId }: { docId: string } = $props();

	const handle = new EditorHandle();
	let editorEl: HTMLDivElement | undefined = $state();
	let history: ReturnType<typeof HistoryDialog> | undefined = $state();
	let notFound = $state(false);
	let status = $state<'saved' | 'saving' | 'unsaved' | 'error'>('saved');
	let lastSaved = $state<number | null>(null);
	let dirtySinceVersion = false;
	let saveTimer: ReturnType<typeof setTimeout> | undefined;
	let versionTimer: ReturnType<typeof setInterval> | undefined;

	const meta = $derived(documents.get(docId));
	const crumbs = $derived(meta ? documents.breadcrumbs(docId) : []);
	const baseSize = $derived(meta?.smallText ? 14 : 16);

	const counts = $derived.by(() => {
		void handle.tick;
		const cc = handle.editor?.storage.characterCount;
		const words = cc?.words() ?? 0;
		return { words, chars: cc?.characters() ?? 0, minutes: Math.max(1, Math.round(words / 230)) };
	});

	setCurrentDocResolver(() => docId);

	// ----- saving ----------------------------------------------------------------------------------

	async function flush() {
		clearTimeout(saveTimer);
		const ed = handle.editor;
		if (!ed || ed.isDestroyed || status === 'saved') return;
		status = 'saving';
		try {
			await documents.saveContent(docId, ed.getJSON());
			status = 'saved';
			lastSaved = Date.now();
		} catch (err) {
			status = 'error';
			notifyError(err, 'Could not save');
		}
	}

	function scheduleSave() {
		status = 'unsaved';
		dirtySinceVersion = true;
		clearTimeout(saveTimer);
		saveTimer = setTimeout(flush, 600);
	}

	async function autoVersion() {
		const ed = handle.editor;
		if (!ed || !dirtySinceVersion) return;
		dirtySinceVersion = false;
		await storage
			.saveVersion({
				id: uid('v'),
				docId,
				title: documents.displayTitle(documents.get(docId)),
				label: null,
				createdAt: Date.now(),
				content: ed.getJSON()
			})
			.catch(() => {});
	}

	const onBeforeUnload = () => {
		// localStorage writes are synchronous, so a final flush here persists.
		if (status !== 'saved' && handle.editor) {
			documents.saveContent(docId, handle.editor.getJSON());
		}
	};

	// ----- lifecycle -------------------------------------------------------------------------------

	onMount(() => {
		let destroyed = false;
		(async () => {
			const record: DocRecord | null = await documents.load(docId);
			if (destroyed) return;
			if (!record || !editorEl) {
				notFound = true;
				return;
			}
			settings.lastDocId = docId;

			const editor = new Editor({
				element: editorEl,
				extensions: buildExtensions({ onTocUpdate: (items) => (handle.toc = items) }),
				autofocus: false,
				editorProps: {
					attributes: { class: 'yo-prose', spellcheck: String(settings.spellcheck) },
					handleClick(view, _pos, event) {
						const a = (event.target as HTMLElement).closest('a');
						if (!a || !view.dom.contains(a)) return false;
						// Follow links with Ctrl/⌘+click (or a plain click when read-only).
						if (event.metaKey || event.ctrlKey || !view.editable) {
							event.preventDefault();
							openLink(a.getAttribute('href') ?? '');
							return true;
						}
						return false;
					}
				},
				onUpdate: scheduleSave
			});

			if (record.content) {
				editor.commands.setContent(record.content, { emitUpdate: false });
			} else if (record.pendingMarkdown) {
				editor.commands.setContent(record.pendingMarkdown, {
					contentType: 'markdown',
					emitUpdate: false
				});
				await documents.saveContent(docId, editor.getJSON());
			}
			// Headings need ids for links/TOC; the TOC plugin assigns them on the next change.
			editor.commands.updateTableOfContents();
			editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));

			handle.attach(editor);
			lastSaved = record.updatedAt;
			if (!record.title && !record.content && !record.pendingMarkdown) {
				await tick();
				(document.querySelector('.yo-title') as HTMLTextAreaElement | null)?.focus();
			}
		})();

		versionTimer = setInterval(autoVersion, 10 * 60 * 1000);
		window.addEventListener('beforeunload', onBeforeUnload);
		return () => {
			destroyed = true;
		};
	});

	onDestroy(() => {
		clearInterval(versionTimer);
		window.removeEventListener('beforeunload', onBeforeUnload);
		const ed = handle.editor;
		if (ed && !ed.isDestroyed) {
			if (status !== 'saved') documents.saveContent(docId, ed.getJSON());
			autoVersion().finally(() => ed.destroy());
		}
		editorUi.findOpen = false;
	});

	// Re-apply spellcheck preference live.
	$effect(() => {
		const ed = handle.editor;
		if (!ed) return;
		ed.setOptions({
			editorProps: {
				...ed.options.editorProps,
				attributes: { class: 'yo-prose', spellcheck: String(settings.spellcheck) }
			}
		});
	});

	// Ctrl/⌘+S → save a named version.
	let lastRequest = editorUi.saveVersionRequest;
	$effect(() => {
		const req = editorUi.saveVersionRequest;
		if (req === lastRequest) return;
		lastRequest = req;
		flush().then(() =>
			history?.saveVersion(
				`Saved ${new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
			)
		);
	});

	// ----- actions -----------------------------------------------------------------------------------

	async function currentRecord(): Promise<DocRecord | null> {
		await flush();
		return documents.load(docId);
	}

	async function exportAs(kind: 'md' | 'html' | 'copy-md') {
		try {
			const rec = await currentRecord();
			if (!rec) return;
			const name = safeFilename(documents.displayTitle(rec));
			if (kind === 'md') downloadText(`${name}.md`, await docToMarkdown(rec), 'text/markdown');
			else if (kind === 'html') downloadText(`${name}.html`, await docToHtml(rec), 'text/html');
			else {
				await navigator.clipboard.writeText(await docToMarkdown(rec, { embedAssets: false }));
				toaster.success({ title: 'Markdown copied to clipboard' });
			}
		} catch (err) {
			notifyError(err, 'Export failed');
		}
	}

	async function trash() {
		await flush();
		await documents.trash(docId);
		toaster.info({ title: 'Moved to trash', description: 'Restore it from the sidebar.' });
		goto(meta?.parentId && documents.get(meta.parentId) ? `/doc/${meta.parentId}` : '/');
	}

	async function duplicate() {
		await flush();
		const copy = await documents.duplicate(docId);
		if (copy) goto(`/doc/${copy.id}`);
	}

	/** Move focus from the title into the editor synchronously so no keystroke is lost. */
	function focusStart() {
		const ed = handle.editor;
		if (!ed) return;
		ed.view.focus();
		ed.commands.setTextSelection(1);
	}

	const update = (patch: Partial<DocRecord>) => documents.update(docId, patch, false);

	const exportItems: DropdownItem[] = [
		{ value: 'md', label: 'Markdown (.md)', icon: FileText, onSelect: () => exportAs('md') },
		{ value: 'html', label: 'Web page (.html)', icon: FileCode, onSelect: () => exportAs('html') },
		{ value: 'pdf', label: 'Print / Save as PDF', icon: Printer, onSelect: () => window.print() },
		{
			value: 'copy',
			label: 'Copy as Markdown',
			icon: Copy,
			separator: true,
			onSelect: () => exportAs('copy-md')
		}
	];

	const moreItems: DropdownItem[] = $derived([
		{
			value: 'sans',
			label: 'Sans-serif page',
			glyph: 'Ag',
			style: `font-family:${PAGE_FONTS.sans}`,
			checked: meta?.font === 'sans',
			onSelect: () => update({ font: 'sans' })
		},
		{
			value: 'serif',
			label: 'Serif page',
			glyph: 'Ag',
			style: `font-family:${PAGE_FONTS.serif}`,
			checked: meta?.font === 'serif',
			onSelect: () => update({ font: 'serif' })
		},
		{
			value: 'mono',
			label: 'Monospace page',
			glyph: 'Ag',
			style: `font-family:${PAGE_FONTS.mono}`,
			checked: meta?.font === 'mono',
			onSelect: () => update({ font: 'mono' })
		},
		{
			value: 'small',
			label: 'Small text',
			icon: Type,
			separator: true,
			checked: meta?.smallText,
			onSelect: () => update({ smallText: !meta?.smallText })
		},
		{
			value: 'wide',
			label: 'Full width',
			icon: Maximize2,
			checked: meta?.fullWidth,
			onSelect: () => update({ fullWidth: !meta?.fullWidth })
		},
		{
			value: 'focus',
			label: 'Focus mode',
			icon: Eye,
			checked: settings.focusMode,
			onSelect: () => (settings.focusMode = !settings.focusMode)
		},
		{
			value: 'toolbar',
			label: 'Show toolbar',
			icon: PanelTop,
			checked: settings.toolbarOpen,
			onSelect: () => (settings.toolbarOpen = !settings.toolbarOpen)
		},
		{
			value: 'history',
			label: 'Version history',
			icon: History,
			separator: true,
			shortcut: 'Ctrl+S',
			onSelect: () => (editorUi.historyOpen = true)
		},
		{ value: 'dup', label: 'Duplicate page', icon: Copy, onSelect: duplicate },
		{
			value: 'keys',
			label: 'Keyboard shortcuts',
			icon: Keyboard,
			shortcut: 'Ctrl+/',
			onSelect: () => (editorUi.shortcutsOpen = true)
		},
		{
			value: 'trash',
			label: 'Move to trash',
			icon: Trash2,
			separator: true,
			danger: true,
			onSelect: trash
		}
	]);

	const pageWidth = $derived(meta?.fullWidth ? '100%' : '48rem');
	const fmtTime = (t: number) =>
		new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
</script>

<svelte:window
	onkeydown={(e) => {
		if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
		const key = e.key.toLowerCase();
		if (key === 's') {
			e.preventDefault();
			editorUi.saveVersionRequest++;
		} else if (key === 'f' && !e.shiftKey) {
			e.preventDefault();
			editorUi.findOpen = true;
		}
	}}
/>

{#if notFound}
	<div class="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
		<p class="text-5xl">🔍</p>
		<h1 class="text-xl font-semibold">Page not found</h1>
		<p class="opacity-70">It may have been deleted permanently.</p>
		<a href="/" class="btn preset-filled-primary-500">Go home</a>
	</div>
{:else}
	<div
		class="flex h-full min-w-0 flex-col {settings.focusMode ? 'yo-focus-mode' : ''}"
		style="--page-width:{pageWidth}; --page-font:{PAGE_FONTS[
			meta?.font ?? 'sans'
		]}; --page-size:{baseSize}px"
	>
		<!-- Top bar -->
		<header
			class="no-print flex h-12 shrink-0 items-center gap-2 border-b border-surface-200-800 px-3"
		>
			<nav class="flex min-w-0 flex-1 items-center gap-1 text-sm" aria-label="Breadcrumb">
				{#each crumbs as c (c.id)}
					<a href="/doc/{c.id}" class="btn max-w-40 px-1.5 btn-sm hover:preset-tonal">
						<span>{c.icon || '📄'}</span><span class="truncate">{documents.displayTitle(c)}</span>
					</a>
					<ChevronRight class="size-3.5 shrink-0 opacity-40" />
				{/each}
				<span class="flex min-w-0 items-center gap-1 px-1.5">
					<span>{meta?.icon || '📄'}</span>
					<span class="truncate font-medium">{documents.displayTitle(meta)}</span>
				</span>
			</nav>

			<span class="hidden items-center gap-1 text-xs opacity-60 sm:flex" aria-live="polite">
				{#if status === 'saving'}
					<LoaderCircle class="size-3.5 animate-spin" /> Saving…
				{:else if status === 'unsaved'}
					<span class="size-2 rounded-full bg-warning-500"></span> Edited
				{:else if status === 'error'}
					<CircleAlert class="size-3.5 text-error-500" /> Not saved
				{:else}
					<Check class="size-3.5" /> Saved{lastSaved ? ` ${fmtTime(lastSaved)}` : ''}
				{/if}
			</span>

			<button
				class="btn-icon btn-icon-sm hover:preset-tonal"
				title={meta?.favorite ? 'Remove from favorites' : 'Add to favorites'}
				aria-pressed={meta?.favorite}
				onclick={() => update({ favorite: !meta?.favorite })}
			>
				<Star class={meta?.favorite ? 'fill-warning-400 text-warning-500' : ''} />
			</button>
			<button
				class="btn-icon hidden btn-icon-sm hover:preset-tonal aria-pressed:preset-tonal-primary xl:inline-flex"
				title="Toggle outline"
				aria-pressed={settings.outlineOpen}
				onclick={() => (settings.outlineOpen = !settings.outlineOpen)}
			>
				<ListTree />
			</button>
			<button
				class="btn-icon btn-icon-sm hover:preset-tonal"
				title="Version history"
				onclick={() => (editorUi.historyOpen = true)}
			>
				<History />
			</button>
			<DropdownMenu
				items={exportItems}
				title="Export"
				placement="bottom-end"
				triggerClass="btn btn-sm hover:preset-tonal"
			>
				{#snippet trigger()}<Download class="size-4" /><span class="hidden md:inline">
						Export
					</span>{/snippet}
			</DropdownMenu>
			<DropdownMenu
				items={moreItems}
				title="Page options"
				placement="bottom-end"
				triggerClass="btn-icon btn-icon-sm hover:preset-tonal"
			>
				{#snippet trigger()}<Ellipsis />{/snippet}
			</DropdownMenu>
		</header>

		{#if settings.toolbarOpen && !settings.focusMode}
			<Toolbar {handle} {baseSize} />
		{/if}

		<div class="relative flex min-h-0 flex-1">
			<FindBar {handle} />
			<div data-editor-scroll class="min-h-0 flex-1 overflow-y-auto print:overflow-visible">
				<div class="flex min-h-full">
					<div class="min-w-0 flex-1">
						{#if meta}
							<DocHeader doc={meta} onenter={focusStart} />
						{/if}
						<div
							class="yo-page-width relative mx-auto px-6 pb-[40vh] sm:px-14"
							style="font-family: var(--page-font)"
						>
							<div bind:this={editorEl} class="yo-editor relative"></div>
							<!-- Clicking the empty space under the content focuses the end of the document. -->
							<button
								type="button"
								class="no-print absolute inset-x-0 bottom-0 h-[38vh] cursor-text"
								aria-label="Focus end of document"
								tabindex="-1"
								onclick={() => handle.editor?.commands.focus('end')}
							></button>
						</div>
					</div>
					{#if settings.outlineOpen && !settings.focusMode}
						<OutlinePanel {handle} />
					{/if}
				</div>
			</div>
		</div>

		<footer
			class="no-print flex h-7 shrink-0 items-center gap-4 border-t border-surface-200-800 px-4 text-xs opacity-70"
		>
			<span>{counts.words.toLocaleString()} {counts.words === 1 ? 'word' : 'words'}</span>
			<span>{counts.chars.toLocaleString()} {counts.chars === 1 ? 'character' : 'characters'}</span>
			<span>{counts.minutes} min read</span>
			<span class="ml-auto hidden sm:inline">Stored in {storage.label.toLowerCase()}</span>
		</footer>
	</div>

	{#if handle.editor}
		<EditorBubbles {handle} />
		<LinkDialog {handle} {docId} />
		<ImageUrlDialog {handle} />
		<HistoryDialog bind:this={history} {handle} {docId} />
	{/if}
	<SuggestionPopup menu={slashMenu} />
	<SuggestionPopup menu={pageMenu} emptyText="Type to search pages" />
{/if}
