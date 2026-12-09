<script lang="ts">
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import type { Snippet } from 'svelte';

	let {
		trigger,
		onpick,
		triggerClass = ''
	}: { trigger: Snippet; onpick: (emoji: string) => void; triggerClass?: string } = $props();

	let open = $state(false);
	let query = $state('');

	const EMOJI: Record<string, string> = {
		'📄': 'page document',
		'📝': 'memo note write',
		'📘': 'book blue',
		'📚': 'books library',
		'📒': 'ledger notebook',
		'📌': 'pin',
		'📎': 'paperclip',
		'📅': 'calendar date',
		'📊': 'chart bar',
		'📈': 'chart up growth',
		'🗂️': 'folders index',
		'🗒️': 'notepad',
		'🧾': 'receipt',
		'💼': 'briefcase work',
		'🏢': 'office building',
		'🎯': 'target goal',
		'🚀': 'rocket launch',
		'💡': 'idea bulb',
		'⭐': 'star',
		'🔥': 'fire hot',
		'✅': 'check done',
		'❗': 'important',
		'❓': 'question',
		'⚠️': 'warning',
		'🔒': 'lock private',
		'🔑': 'key',
		'🧠': 'brain',
		'🛠️': 'tools build',
		'⚙️': 'gear settings',
		'🧪': 'test lab',
		'🐛': 'bug',
		'💻': 'laptop computer code',
		'🖥️': 'desktop',
		'📱': 'phone mobile',
		'🌐': 'globe web',
		'🎨': 'art design',
		'🖼️': 'picture image',
		'🎬': 'movie video',
		'🎵': 'music',
		'📷': 'camera photo',
		'✈️': 'travel plane',
		'🏠': 'home house',
		'🌳': 'tree nature',
		'🌸': 'flower',
		'☀️': 'sun',
		'🌙': 'moon night',
		'☕': 'coffee',
		'🍕': 'pizza food',
		'🍎': 'apple fruit',
		'🎉': 'party celebrate',
		'🎁': 'gift',
		'❤️': 'heart love',
		'👋': 'wave hello',
		'👍': 'thumbs up',
		'🙌': 'hands',
		'🤝': 'handshake meeting',
		'👥': 'people team',
		'🧑‍💻': 'developer',
		'📣': 'announce',
		'💬': 'chat comment',
		'📧': 'email mail',
		'💰': 'money budget',
		'🏆': 'trophy win',
		'🧭': 'compass',
		'🗺️': 'map',
		'⏰': 'alarm time',
		'⏳': 'hourglass',
		'🔖': 'bookmark',
		'🏷️': 'tag label',
		'🧩': 'puzzle',
		'📦': 'package box',
		'🔬': 'microscope research',
		'🎓': 'graduate learn',
		'✍️': 'writing',
		'🗓️': 'planner'
	};

	const list = $derived(
		Object.entries(EMOJI)
			.filter(([, k]) => !query.trim() || k.includes(query.trim().toLowerCase()))
			.map(([e]) => e)
	);

	function pick(e: string) {
		onpick(e);
		open = false;
		query = '';
	}
</script>

<Popover {open} onOpenChange={(d) => (open = d.open)} positioning={{ placement: 'bottom-start' }}>
	<Popover.Trigger class={triggerClass}>{@render trigger()}</Popover.Trigger>
	<Portal>
		<Popover.Positioner class="z-50!">
			<Popover.Content
				class="w-80 space-y-2 card border border-surface-200-800 bg-surface-50-950 p-3 shadow-xl"
			>
				<div class="flex gap-2">
					<input class="input h-8 flex-1 text-sm" placeholder="Filter…" bind:value={query} />
					<button class="btn preset-tonal btn-sm" onclick={() => pick('')}>Remove</button>
				</div>
				<div class="grid max-h-60 grid-cols-8 gap-1 overflow-y-auto">
					{#each list as e (e)}
						<button class="rounded-md p-1 text-xl hover:preset-tonal" onclick={() => pick(e)}>
							{e}
						</button>
					{/each}
				</div>
				<input
					class="input h-8 text-sm"
					placeholder="Or type/paste any emoji and press Enter"
					onkeydown={(ev) => {
						const v = (ev.currentTarget as HTMLInputElement).value.trim();
						if (ev.key === 'Enter' && v) pick([...v].slice(0, 2).join(''));
					}}
				/>
			</Popover.Content>
		</Popover.Positioner>
	</Portal>
</Popover>
