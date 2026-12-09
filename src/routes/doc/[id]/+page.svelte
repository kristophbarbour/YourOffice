<script lang="ts">
	import { page } from '$app/state';
	import DocumentView from '#lib/components/editor/DocumentView.svelte';
	import { documents } from '#lib/stores/documents.svelte.ts';

	const id = $derived(page.params.id ?? '');
	const title = $derived(documents.get(id));
</script>

<svelte:head>
	<title
		>{title
			? `${title.icon ? title.icon + ' ' : ''}${documents.displayTitle(title)} · YourOffice`
			: 'YourOffice'}</title
	>
</svelte:head>

{#key id}
	<DocumentView docId={id} />
{/key}
