<script lang="ts">
	import './layout.css';
	import { afterNavigate, goto } from '$app/navigation';
	import { PanelLeft } from '@lucide/svelte';
	import { Toast } from '@skeletonlabs/skeleton-svelte';
	import favicon from '#lib/assets/favicon.svg';
	import Sidebar from '#lib/components/layout/Sidebar.svelte';
	import QuickSearch from '#lib/components/dialogs/QuickSearch.svelte';
	import SettingsDialog from '#lib/components/dialogs/SettingsDialog.svelte';
	import ShortcutsDialog from '#lib/components/dialogs/ShortcutsDialog.svelte';
	import { documents } from '#lib/stores/documents.svelte.ts';
	import { settings, syncSettings } from '#lib/stores/settings.svelte.ts';
	import { toaster } from '#lib/stores/toast.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	let searchOpen = $state(false);
	let settingsOpen = $state(false);

	syncSettings();
	documents.init();

	// The sidebar overlays the page on small screens: close it after navigating.
	const isSmall = () => window.matchMedia('(max-width: 767px)').matches;
	if (isSmall()) settings.sidebarOpen = false;
	afterNavigate(({ from }) => {
		if (from && isSmall()) settings.sidebarOpen = false;
	});

	function onkeydown(e: KeyboardEvent) {
		const mod = e.metaKey || e.ctrlKey;
		if (!mod) return;
		const key = e.key.toLowerCase();
		if (key === 'p' && !e.shiftKey && !e.altKey) {
			e.preventDefault();
			searchOpen = true;
		} else if (key === '\\') {
			e.preventDefault();
			settings.sidebarOpen = !settings.sidebarOpen;
		} else if (e.altKey && (key === 'n' || e.code === 'KeyN')) {
			e.preventDefault();
			documents.create().then((d) => goto(`/doc/${d.id}`));
		}
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>YourOffice</title>
</svelte:head>

<svelte:window {onkeydown} />

<div class="flex h-dvh overflow-hidden">
	{#if settings.sidebarOpen}
		<!-- On small screens the sidebar overlays the page. -->
		<div class="fixed inset-0 z-40 flex md:static md:z-auto">
			<Sidebar onsearch={() => (searchOpen = true)} onsettings={() => (settingsOpen = true)} />
			<button
				class="flex-1 bg-black/30 md:hidden"
				aria-label="Close sidebar"
				onclick={() => (settings.sidebarOpen = false)}
			></button>
		</div>
	{/if}

	<main class="relative min-w-0 flex-1">
		{#if !settings.sidebarOpen}
			<button
				class="no-print absolute top-2.5 left-2 z-20 btn-icon btn-icon-sm hover:preset-tonal"
				title="Show sidebar (Ctrl+\)"
				onclick={() => (settings.sidebarOpen = true)}
			>
				<PanelLeft />
			</button>
		{/if}
		<div class="h-full {settings.sidebarOpen ? '' : 'pl-10'}">
			{#if documents.ready}
				{@render children()}
			{/if}
		</div>
	</main>
</div>

<QuickSearch bind:open={searchOpen} />
<SettingsDialog bind:open={settingsOpen} />
<ShortcutsDialog />

<Toast.Group {toaster}>
	{#snippet children(toast)}
		<Toast {toast}>
			<Toast.Message>
				<Toast.Title>{toast.title}</Toast.Title>
				{#if toast.description}<Toast.Description>{toast.description}</Toast.Description>{/if}
			</Toast.Message>
			<Toast.CloseTrigger />
		</Toast>
	{/snippet}
</Toast.Group>
