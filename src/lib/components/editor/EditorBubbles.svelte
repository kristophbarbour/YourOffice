<script lang="ts">
	import {
		Bold,
		Code,
		Copy,
		Download,
		ExternalLink,
		Heading1,
		Heading2,
		Heading3,
		Highlighter,
		ImageOff,
		Italic,
		Link,
		Pencil,
		Strikethrough,
		TextAlignCenter,
		TextAlignEnd,
		TextAlignStart,
		Trash2,
		Type,
		Underline,
		Unlink
	} from '@lucide/svelte';
	import { NodeSelection } from '@tiptap/pm/state';
	import BubbleMenu from './BubbleMenu.svelte';
	import type { EditorHandle } from '#lib/editor/handle.svelte.ts';
	import { editorUi } from '#lib/editor/ui.svelte.ts';
	import { openLink, describeLink } from '#lib/editor/links.ts';
	import { downloadAsset, isAssetRef } from '#lib/storage/assets.ts';
	import { notifyError, toaster } from '#lib/stores/toast.ts';
	import type { ImageAlign } from '#lib/editor/extensions/image.ts';

	let { handle }: { handle: EditorHandle } = $props();
	const editor = $derived(handle.editor!);

	const linkHref = $derived(handle.attr<string>('link', 'href') ?? '');
	const linkInfo = $derived(describeLink(linkHref));
	const imgAlign = $derived(handle.attr<ImageAlign>('image', 'align') ?? 'center');
	const imgWidth = $derived(handle.attr<string>('image', 'width') ?? null);
	const imgSrc = $derived(handle.attr<string>('image', 'src') ?? '');

	let altEditing = $state(false);
	let altText = $state('');

	const btn = 'btn-icon btn-icon-sm hover:preset-tonal aria-pressed:preset-tonal-primary';
	const keep = (e: MouseEvent) => e.preventDefault();
</script>

{#snippet b(label: string, Icon: any, run: () => void, active = false)}
	<button
		type="button"
		class={btn}
		title={label}
		aria-label={label}
		aria-pressed={active}
		onmousedown={keep}
		onclick={run}
	>
		<Icon />
	</button>
{/snippet}

{#snippet sep()}
	<span class="mx-0.5 h-5 w-px bg-surface-200-800"></span>
{/snippet}

<!-- Text selection -->
<BubbleMenu
	{editor}
	pluginKey="textBubble"
	shouldShow={({ editor: ed, state, from, to }) => {
		if (!ed.isEditable || from === to || state.selection instanceof NodeSelection) return false;
		if (ed.isActive('codeBlock')) return false;
		return state.doc.textBetween(from, to, ' ').trim().length > 0;
	}}
>
	{@render b('Text', Type, () => handle.chain.setParagraph().run(), handle.isActive('paragraph'))}
	{@render b(
		'Heading 1',
		Heading1,
		() => handle.chain.toggleHeading({ level: 1 }).run(),
		handle.isActive('heading', { level: 1 })
	)}
	{@render b(
		'Heading 2',
		Heading2,
		() => handle.chain.toggleHeading({ level: 2 }).run(),
		handle.isActive('heading', { level: 2 })
	)}
	{@render b(
		'Heading 3',
		Heading3,
		() => handle.chain.toggleHeading({ level: 3 }).run(),
		handle.isActive('heading', { level: 3 })
	)}
	{@render sep()}
	{@render b('Bold', Bold, () => handle.chain.toggleBold().run(), handle.isActive('bold'))}
	{@render b('Italic', Italic, () => handle.chain.toggleItalic().run(), handle.isActive('italic'))}
	{@render b(
		'Underline',
		Underline,
		() => handle.chain.toggleUnderline().run(),
		handle.isActive('underline')
	)}
	{@render b(
		'Strikethrough',
		Strikethrough,
		() => handle.chain.toggleStrike().run(),
		handle.isActive('strike')
	)}
	{@render b('Inline code', Code, () => handle.chain.toggleCode().run(), handle.isActive('code'))}
	{@render b(
		'Highlight',
		Highlighter,
		() => handle.chain.toggleHighlight({ color: '#fef08a' }).run(),
		handle.isActive('highlight')
	)}
	{@render sep()}
	{@render b('Link', Link, () => (editorUi.linkDialog = true), handle.isActive('link'))}
</BubbleMenu>

<!-- Cursor inside a link -->
<BubbleMenu
	{editor}
	pluginKey="linkBubble"
	placement="bottom"
	shouldShow={({ editor: ed, from, to }) => from === to && ed.isActive('link')}
>
	<span class="flex max-w-72 items-center gap-1.5 truncate px-2 text-sm" title={linkHref}>
		<span>{linkInfo.glyph}</span>
		<span class="truncate">{linkInfo.label}</span>
	</span>
	{@render sep()}
	{@render b('Open link', ExternalLink, () => openLink(linkHref))}
	{@render b('Copy link', Copy, () => {
		navigator.clipboard.writeText(linkHref.startsWith('/') ? location.origin + linkHref : linkHref);
		toaster.success({ title: 'Link copied' });
	})}
	{@render b('Edit link', Pencil, () => (editorUi.linkDialog = true))}
	{@render b('Remove link', Unlink, () => handle.chain.extendMarkRange('link').unsetLink().run())}
</BubbleMenu>

<!-- Image selected -->
<BubbleMenu
	{editor}
	pluginKey="imageBubble"
	shouldShow={({ editor: ed, state }) =>
		ed.isEditable && state.selection instanceof NodeSelection && ed.isActive('image')}
>
	{#if altEditing}
		<form
			class="flex items-center gap-1 px-1"
			onsubmit={(e) => {
				e.preventDefault();
				handle.chain.updateAttributes('image', { alt: altText }).run();
				altEditing = false;
			}}
		>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				class="input h-7 w-56 px-2 text-sm"
				placeholder="Describe the image"
				bind:value={altText}
				autofocus
			/>
			<button class="btn preset-filled-primary-500 btn-sm" type="submit">Save</button>
		</form>
	{:else}
		{@render b(
			'Align left',
			TextAlignStart,
			() => editor.chain().setImageAlign('left').run(),
			imgAlign === 'left'
		)}
		{@render b(
			'Align center',
			TextAlignCenter,
			() => editor.chain().setImageAlign('center').run(),
			imgAlign === 'center'
		)}
		{@render b(
			'Align right',
			TextAlignEnd,
			() => editor.chain().setImageAlign('right').run(),
			imgAlign === 'right'
		)}
		{@render sep()}
		{#each ['25%', '50%', '75%', '100%'] as w (w)}
			<button
				type="button"
				class="btn px-1.5 text-xs btn-sm hover:preset-tonal aria-pressed:preset-tonal-primary"
				aria-pressed={imgWidth === w}
				onmousedown={keep}
				onclick={() => editor.chain().setImageWidth(w).run()}
			>
				{w}
			</button>
		{/each}
		{@render sep()}
		<button
			type="button"
			class="btn px-2 text-xs btn-sm hover:preset-tonal"
			onmousedown={keep}
			onclick={() => {
				altText = handle.attr<string>('image', 'alt') ?? '';
				altEditing = true;
			}}
		>
			Alt
		</button>
		{#if isAssetRef(imgSrc)}
			{@render b('Download', Download, () =>
				downloadAsset(imgSrc, (handle.attr<string>('image', 'alt') || 'image') + '').catch((e) =>
					notifyError(e)
				)
			)}
		{:else}
			{@render b('Open original', ExternalLink, () => window.open(imgSrc, '_blank', 'noopener'))}
		{/if}
		{@render b('Reset size', ImageOff, () => editor.chain().setImageWidth(null).run())}
		{@render b('Delete image', Trash2, () => editor.chain().focus().deleteSelection().run())}
	{/if}
</BubbleMenu>
