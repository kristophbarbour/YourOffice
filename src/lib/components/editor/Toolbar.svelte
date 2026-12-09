<script lang="ts">
	import {
		ArrowUpDown,
		Baseline,
		Bold,
		Calendar,
		ChevronDown,
		Code,
		Columns3,
		FileText,
		Highlighter,
		Image,
		ImagePlus,
		Info,
		Italic,
		Link,
		List,
		ListIndentDecrease,
		ListIndentIncrease,
		ListOrdered,
		ListTodo,
		ListTree,
		Minus,
		Paperclip,
		Plus,
		Quote,
		Redo2,
		RemoveFormatting,
		Rows3,
		Search,
		SquareCode,
		Strikethrough,
		Subscript,
		Superscript,
		Table,
		TableCellsMerge,
		TableCellsSplit,
		TextAlignCenter,
		TextAlignEnd,
		TextAlignJustify,
		TextAlignStart,
		Trash2,
		Underline,
		Undo2
	} from '@lucide/svelte';
	import DropdownMenu, { type DropdownItem } from '#lib/components/ui/DropdownMenu.svelte';
	import ColorPicker from '#lib/components/ui/ColorPicker.svelte';
	import type { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import {
		FONT_FAMILIES,
		FONT_SIZES,
		HIGHLIGHT_COLORS,
		LINE_HEIGHTS,
		TEXT_COLORS
	} from '#lib/editor/fonts.ts';
	import { editorUi } from '#lib/editor/ui.svelte.ts';
	import { insertFiles, pickFiles } from '#lib/editor/files.ts';

	let { handle, baseSize = 16 }: { handle: EditorHandle; baseSize?: number } = $props();

	// ----- derived state -------------------------------------------------------------------------

	const blockType = $derived.by(() => {
		void handle.tick;
		for (let l = 1; l <= 4; l++)
			if (handle.isActive('heading', { level: l })) return `Heading ${l}`;
		if (handle.isActive('codeBlock')) return 'Code block';
		if (handle.isActive('blockquote')) return 'Quote';
		return 'Normal text';
	});

	const fontFamily = $derived(handle.attr<string>('textStyle', 'fontFamily') ?? null);
	const fontLabel = $derived(
		FONT_FAMILIES.find((f) => f.value === fontFamily)?.label ??
			fontFamily?.split(',')[0]?.replace(/"/g, '') ??
			'Default'
	);
	const fontSize = $derived.by(() => {
		const raw = handle.attr<string>('textStyle', 'fontSize');
		if (raw) return parseFloat(raw);
		const level = [1, 2, 3, 4].find((l) => handle.isActive('heading', { level: l }));
		return level ? Math.round(baseSize * [2, 1.6, 1.3, 1.1][level - 1]) : baseSize;
	});
	const textColor = $derived(handle.attr<string>('textStyle', 'color') ?? null);
	const highlightColor = $derived(handle.attr<string>('highlight', 'color') ?? null);
	const lineHeight = $derived(handle.attr<string>('textStyle', 'lineHeight') ?? null);
	const inTable = $derived(handle.isActive('table'));

	const align = $derived.by(() => {
		for (const a of ['center', 'right', 'justify'] as const) {
			if (handle.isActive({ textAlign: a })) return a;
		}
		return 'left';
	});
	const alignIcons = {
		left: TextAlignStart,
		center: TextAlignCenter,
		right: TextAlignEnd,
		justify: TextAlignJustify
	};
	const AlignIcon = $derived(alignIcons[align]);

	let sizeInput = $state('');
	$effect(() => {
		sizeInput = String(fontSize);
	});

	function setSize(n: number) {
		if (!Number.isFinite(n)) return;
		const size = Math.max(6, Math.min(400, Math.round(n)));
		handle.chain.setFontSize(`${size}px`).run();
	}
	function stepSize(dir: 1 | -1) {
		const next =
			dir === 1
				? FONT_SIZES.find((s) => s > fontSize)
				: [...FONT_SIZES].reverse().find((s) => s < fontSize);
		setSize(next ?? fontSize + dir);
	}

	function indent(dir: 1 | -1) {
		const ed = handle.editor!;
		const fn = dir === 1 ? 'sinkListItem' : 'liftListItem';
		if (!ed.chain().focus()[fn]('listItem').run()) ed.chain().focus()[fn]('taskItem').run();
	}

	// ----- menus ---------------------------------------------------------------------------------

	const blockItems: DropdownItem[] = $derived([
		{
			value: 'p',
			label: 'Normal text',
			checked: blockType === 'Normal text',
			shortcut: 'Ctrl+Alt+0',
			onSelect: () => handle.chain.setParagraph().run()
		},
		...([1, 2, 3, 4] as const).map((l) => ({
			value: `h${l}`,
			label: `Heading ${l}`,
			checked: blockType === `Heading ${l}`,
			style: `font-weight:600;font-size:${[1.35, 1.2, 1.08, 1][l - 1]}em`,
			shortcut: `Ctrl+Alt+${l}`,
			onSelect: () => handle.chain.toggleHeading({ level: l }).run()
		})),
		{
			value: 'quote',
			label: 'Quote',
			icon: Quote,
			separator: true,
			checked: blockType === 'Quote',
			onSelect: () => handle.chain.toggleBlockquote().run()
		},
		{
			value: 'code',
			label: 'Code block',
			icon: SquareCode,
			checked: blockType === 'Code block',
			onSelect: () => handle.chain.toggleCodeBlock().run()
		}
	]);

	const fontItems: DropdownItem[] = $derived(
		FONT_FAMILIES.map((f) => ({
			value: f.label,
			label: f.label,
			style: f.value ? `font-family:${f.value}` : '',
			checked: fontFamily === f.value,
			onSelect: () =>
				f.value ? handle.chain.setFontFamily(f.value).run() : handle.chain.unsetFontFamily().run()
		}))
	);

	const sizeItems: DropdownItem[] = $derived(
		FONT_SIZES.map((s) => ({
			value: String(s),
			label: String(s),
			checked: s === fontSize,
			onSelect: () => setSize(s)
		}))
	);

	const alignItems: DropdownItem[] = $derived(
		(
			[
				['left', 'Left', 'Ctrl+⇧+L'],
				['center', 'Center', 'Ctrl+⇧+E'],
				['right', 'Right', 'Ctrl+⇧+R'],
				['justify', 'Justify', 'Ctrl+⇧+J']
			] as const
		).map(([value, label, shortcut]) => ({
			value,
			label,
			shortcut,
			icon: alignIcons[value],
			checked: align === value,
			onSelect: () => handle.chain.setTextAlign(value).run()
		}))
	);

	const lineItems: DropdownItem[] = $derived([
		{
			value: 'default',
			label: 'Default',
			checked: !lineHeight,
			onSelect: () => handle.chain.unsetLineHeight().run()
		},
		...LINE_HEIGHTS.map((l) => ({
			value: l,
			label: l === '1' ? 'Single' : l === '2' ? 'Double' : l,
			checked: lineHeight === l,
			onSelect: () => handle.chain.setLineHeight(l).run()
		}))
	]);

	async function upload(accept: string) {
		const files = await pickFiles(accept);
		if (files.length) await insertFiles(handle.editor!, files);
	}

	const insertItems: DropdownItem[] = [
		{ value: 'img', label: 'Image upload', icon: ImagePlus, onSelect: () => upload('image/*') },
		{
			value: 'img-url',
			label: 'Image from URL',
			icon: Image,
			onSelect: () => (editorUi.imageDialog = true)
		},
		{ value: 'file', label: 'File attachment', icon: Paperclip, onSelect: () => upload('*/*') },
		{
			value: 'link',
			label: 'Link',
			icon: Link,
			shortcut: 'Ctrl+K',
			separator: true,
			onSelect: () => (editorUi.linkDialog = true)
		},
		{
			value: 'page',
			label: 'Link to page',
			icon: FileText,
			shortcut: '[[',
			onSelect: () => handle.chain.insertContent('[[').run()
		},
		{
			value: 'table',
			label: 'Table',
			icon: Table,
			separator: true,
			onSelect: () => handle.chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
		},
		{
			value: 'callout',
			label: 'Callout',
			icon: Info,
			onSelect: () => handle.chain.setCallout('note').run()
		},
		{
			value: 'code',
			label: 'Code block',
			icon: SquareCode,
			onSelect: () => handle.chain.toggleCodeBlock().run()
		},
		{
			value: 'hr',
			label: 'Divider',
			icon: Minus,
			onSelect: () => handle.chain.setHorizontalRule().run()
		},
		{
			value: 'toc',
			label: 'Table of contents',
			icon: ListTree,
			onSelect: () => handle.chain.insertTableOfContents().run()
		},
		{
			value: 'date',
			label: "Today's date",
			icon: Calendar,
			onSelect: () =>
				handle.chain
					.insertContent(new Date().toLocaleDateString(undefined, { dateStyle: 'long' }))
					.run()
		}
	];

	const tableItems: DropdownItem[] = $derived([
		{
			value: 'row-before',
			label: 'Insert row above',
			icon: Rows3,
			onSelect: () => handle.chain.addRowBefore().run()
		},
		{
			value: 'row-after',
			label: 'Insert row below',
			icon: Rows3,
			onSelect: () => handle.chain.addRowAfter().run()
		},
		{
			value: 'col-before',
			label: 'Insert column left',
			icon: Columns3,
			separator: true,
			onSelect: () => handle.chain.addColumnBefore().run()
		},
		{
			value: 'col-after',
			label: 'Insert column right',
			icon: Columns3,
			onSelect: () => handle.chain.addColumnAfter().run()
		},
		{
			value: 'merge',
			label: 'Merge cells',
			icon: TableCellsMerge,
			separator: true,
			disabled: !handle.can()?.mergeCells(),
			onSelect: () => handle.chain.mergeCells().run()
		},
		{
			value: 'split',
			label: 'Split cell',
			icon: TableCellsSplit,
			disabled: !handle.can()?.splitCell(),
			onSelect: () => handle.chain.splitCell().run()
		},
		{
			value: 'header-row',
			label: 'Toggle header row',
			icon: Table,
			onSelect: () => handle.chain.toggleHeaderRow().run()
		},
		{
			value: 'header-col',
			label: 'Toggle header column',
			icon: Table,
			onSelect: () => handle.chain.toggleHeaderColumn().run()
		},
		{
			value: 'del-row',
			label: 'Delete row',
			icon: Trash2,
			separator: true,
			danger: true,
			onSelect: () => handle.chain.deleteRow().run()
		},
		{
			value: 'del-col',
			label: 'Delete column',
			icon: Trash2,
			danger: true,
			onSelect: () => handle.chain.deleteColumn().run()
		},
		{
			value: 'del-table',
			label: 'Delete table',
			icon: Trash2,
			danger: true,
			onSelect: () => handle.chain.deleteTable().run()
		}
	]);

	const btn = 'btn-icon btn-icon-sm hover:preset-tonal aria-pressed:preset-tonal-primary';
</script>

{#snippet sep()}
	<span class="mx-0.5 h-5 w-px shrink-0 bg-surface-200-800"></span>
{/snippet}

{#snippet toggle(label: string, active: boolean, Icon: any, run: () => void, shortcut = '')}
	<button
		type="button"
		class={btn}
		aria-pressed={active}
		title={shortcut ? `${label} (${shortcut})` : label}
		aria-label={label}
		onclick={run}
		onmousedown={(ev) => ev.preventDefault()}
	>
		<Icon />
	</button>
{/snippet}

<div
	class="no-print flex shrink-0 flex-nowrap items-center gap-px overflow-x-auto border-b border-surface-200-800 bg-surface-50-950 px-2 py-1 md:flex-wrap md:overflow-visible [&>*]:shrink-0"
	role="toolbar"
	aria-label="Formatting"
>
	{#if handle.editor}
		{@render toggle('Undo', false, Undo2, () => handle.chain.undo().run(), 'Ctrl+Z')}
		{@render toggle('Redo', false, Redo2, () => handle.chain.redo().run(), 'Ctrl+Shift+Z')}
		{@render sep()}

		<DropdownMenu
			items={blockItems}
			title="Text style"
			triggerClass="btn btn-sm w-30 justify-between px-2 hover:preset-tonal"
		>
			{#snippet trigger()}
				<span class="truncate">{blockType}</span><ChevronDown class="size-3.5 opacity-60" />
			{/snippet}
		</DropdownMenu>

		<DropdownMenu
			items={fontItems}
			title="Font"
			triggerClass="btn btn-sm w-32 justify-between px-2 hover:preset-tonal"
		>
			{#snippet trigger()}
				<span class="truncate" style={fontFamily ? `font-family:${fontFamily}` : ''}>
					{fontLabel}
				</span>
				<ChevronDown class="size-3.5 opacity-60" />
			{/snippet}
		</DropdownMenu>
		{@render sep()}

		<div class="flex items-center">
			{@render toggle('Decrease font size', false, Minus, () => stepSize(-1))}
			<input
				class="input h-7 w-11 rounded-md px-1 text-center text-sm"
				aria-label="Font size"
				bind:value={sizeInput}
				onkeydown={(ev) => {
					if (ev.key === 'Enter') {
						ev.preventDefault();
						setSize(parseFloat(sizeInput));
					}
				}}
				onblur={() => (sizeInput = String(fontSize))}
			/>
			<DropdownMenu
				items={sizeItems}
				title="Font sizes"
				triggerClass="btn-icon btn-icon-sm hover:preset-tonal"
			>
				{#snippet trigger()}<ChevronDown class="size-3.5" />{/snippet}
			</DropdownMenu>
			{@render toggle('Increase font size', false, Plus, () => stepSize(1))}
		</div>
		{@render sep()}

		{@render toggle(
			'Bold',
			handle.isActive('bold'),
			Bold,
			() => handle.chain.toggleBold().run(),
			'Ctrl+B'
		)}
		{@render toggle(
			'Italic',
			handle.isActive('italic'),
			Italic,
			() => handle.chain.toggleItalic().run(),
			'Ctrl+I'
		)}
		{@render toggle(
			'Underline',
			handle.isActive('underline'),
			Underline,
			() => handle.chain.toggleUnderline().run(),
			'Ctrl+U'
		)}
		{@render toggle(
			'Strikethrough',
			handle.isActive('strike'),
			Strikethrough,
			() => handle.chain.toggleStrike().run(),
			'Ctrl+Shift+S'
		)}

		<ColorPicker
			title="Text color"
			value={textColor}
			colors={TEXT_COLORS}
			onpick={(c) => (c ? handle.chain.setColor(c).run() : handle.chain.unsetColor().run())}
		>
			{#snippet trigger()}
				<span class="flex flex-col items-center leading-none">
					<Baseline class="size-4" />
					<span class="mt-0.5 h-1 w-4 rounded-sm" style="background:{textColor ?? 'currentColor'}"
					></span>
				</span>
			{/snippet}
		</ColorPicker>
		<ColorPicker
			title="Highlight color"
			resetLabel="None"
			value={highlightColor}
			colors={HIGHLIGHT_COLORS}
			onpick={(c) =>
				c ? handle.chain.setHighlight({ color: c }).run() : handle.chain.unsetHighlight().run()}
		>
			{#snippet trigger()}
				<span class="flex flex-col items-center leading-none">
					<Highlighter class="size-4" />
					<span
						class="mt-0.5 h-1 w-4 rounded-sm border border-surface-300-700"
						style="background:{highlightColor ?? 'transparent'}"
					></span>
				</span>
			{/snippet}
		</ColorPicker>
		{@render sep()}

		{@render toggle(
			'Link',
			handle.isActive('link'),
			Link,
			() => (editorUi.linkDialog = true),
			'Ctrl+K'
		)}
		{@render toggle(
			'Inline code',
			handle.isActive('code'),
			Code,
			() => handle.chain.toggleCode().run(),
			'Ctrl+E'
		)}
		{@render toggle(
			'Subscript',
			handle.isActive('subscript'),
			Subscript,
			() => handle.chain.toggleSubscript().run(),
			'Ctrl+,'
		)}
		{@render toggle(
			'Superscript',
			handle.isActive('superscript'),
			Superscript,
			() => handle.chain.toggleSuperscript().run(),
			'Ctrl+.'
		)}
		{@render sep()}

		<DropdownMenu
			items={alignItems}
			title="Align"
			triggerClass="btn btn-sm px-1.5 hover:preset-tonal"
		>
			{#snippet trigger()}<AlignIcon class="size-4" /><ChevronDown
					class="size-3 opacity-60"
				/>{/snippet}
		</DropdownMenu>
		<DropdownMenu
			items={lineItems}
			title="Line spacing"
			triggerClass="btn btn-sm px-1.5 hover:preset-tonal"
		>
			{#snippet trigger()}<ArrowUpDown class="size-4" /><ChevronDown
					class="size-3 opacity-60"
				/>{/snippet}
		</DropdownMenu>
		{@render sep()}

		{@render toggle(
			'Bulleted list',
			handle.isActive('bulletList'),
			List,
			() => handle.chain.toggleBulletList().run(),
			'Ctrl+Shift+8'
		)}
		{@render toggle(
			'Numbered list',
			handle.isActive('orderedList'),
			ListOrdered,
			() => handle.chain.toggleOrderedList().run(),
			'Ctrl+Shift+7'
		)}
		{@render toggle(
			'Checklist',
			handle.isActive('taskList'),
			ListTodo,
			() => handle.chain.toggleTaskList().run(),
			'Ctrl+Shift+9'
		)}
		{@render toggle('Decrease indent', false, ListIndentDecrease, () => indent(-1), 'Shift+Tab')}
		{@render toggle('Increase indent', false, ListIndentIncrease, () => indent(1), 'Tab')}
		{@render sep()}

		<DropdownMenu items={insertItems} title="Insert" triggerClass="btn btn-sm hover:preset-tonal">
			{#snippet trigger()}<Plus class="size-4" /><span class="hidden 2xl:inline">
					Insert
				</span><ChevronDown class="size-3 opacity-60" />{/snippet}
		</DropdownMenu>
		{#if inTable}
			<DropdownMenu items={tableItems} title="Table" triggerClass="btn btn-sm preset-tonal-primary">
				{#snippet trigger()}<Table class="size-4" /> Table <ChevronDown
						class="size-3 opacity-60"
					/>{/snippet}
			</DropdownMenu>
		{/if}

		{@render toggle('Clear formatting', false, RemoveFormatting, () =>
			handle.chain.unsetAllMarks().clearNodes().run()
		)}
		{@render toggle(
			'Find and replace',
			editorUi.findOpen,
			Search,
			() => (editorUi.findOpen = !editorUi.findOpen),
			'Ctrl+F'
		)}
	{/if}
</div>
