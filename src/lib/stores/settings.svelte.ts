import type { ColorMode } from '#lib/types.ts';

const KEY = 'yo:settings';

export const THEMES = [
	'cerberus',
	'catppuccin',
	'concord',
	'crimson',
	'dracula',
	'fennec',
	'hamlindigo',
	'legacy',
	'mint',
	'modern',
	'mona',
	'nosh',
	'nouveau',
	'pine',
	'reign',
	'rocket',
	'rose',
	'rosepine',
	'sahara',
	'seafoam',
	'terminus',
	'vintage',
	'vox',
	'wintry'
] as const;

interface Settings {
	theme: string;
	mode: ColorMode;
	sidebarOpen: boolean;
	outlineOpen: boolean;
	toolbarOpen: boolean;
	spellcheck: boolean;
	focusMode: boolean;
	lastDocId: string | null;
	expanded: Record<string, boolean>;
}

const defaults: Settings = {
	theme: 'cerberus',
	mode: 'system',
	sidebarOpen: true,
	outlineOpen: true,
	toolbarOpen: true,
	spellcheck: true,
	focusMode: false,
	lastDocId: null,
	expanded: {}
};

function load(): Settings {
	try {
		return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
	} catch {
		return { ...defaults };
	}
}

export const settings: Settings = $state(load());

function systemDark() {
	return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Persist settings and apply theme + colour mode to <html>. Call once from the root layout. */
export function syncSettings() {
	$effect(() => {
		localStorage.setItem(KEY, JSON.stringify(settings));
	});
	$effect(() => {
		const root = document.documentElement;
		root.setAttribute('data-theme', settings.theme);
		const apply = () =>
			root.setAttribute(
				'data-mode',
				settings.mode === 'system' ? (systemDark() ? 'dark' : 'light') : settings.mode
			);
		apply();
		if (settings.mode !== 'system') return;
		const mq = window.matchMedia('(prefers-color-scheme: dark)');
		mq.addEventListener('change', apply);
		return () => mq.removeEventListener('change', apply);
	});
}

export function isDark() {
	return settings.mode === 'system' ? systemDark() : settings.mode === 'dark';
}
