export const FONT_FAMILIES: { label: string; value: string | null }[] = [
	{ label: 'Default', value: null },
	{ label: 'Inter', value: 'Inter, system-ui, sans-serif' },
	{ label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
	{ label: 'Roboto', value: 'Roboto, sans-serif' },
	{ label: 'Open Sans', value: '"Open Sans", sans-serif' },
	{ label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
	{ label: 'Trebuchet MS', value: '"Trebuchet MS", sans-serif' },
	{ label: 'Georgia', value: 'Georgia, serif' },
	{ label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
	{ label: 'Lora', value: 'Lora, serif' },
	{ label: 'Merriweather', value: 'Merriweather, serif' },
	{ label: 'Playfair Display', value: '"Playfair Display", serif' },
	{ label: 'Courier New', value: '"Courier New", Courier, monospace' },
	{ label: 'Fira Code', value: '"Fira Code", monospace' },
	{ label: 'Caveat', value: 'Caveat, cursive' },
	{ label: 'Comic Sans MS', value: '"Comic Sans MS", "Comic Sans", cursive' }
];

export const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72];

export const LINE_HEIGHTS = ['1', '1.15', '1.5', '1.75', '2', '2.5'];

export const TEXT_COLORS = [
	'#000000',
	'#434343',
	'#666666',
	'#999999',
	'#b7b7b7',
	'#d9d9d9',
	'#efefef',
	'#ffffff',
	'#980000',
	'#ff0000',
	'#ff9900',
	'#ffff00',
	'#00ff00',
	'#00ffff',
	'#4a86e8',
	'#0000ff',
	'#9900ff',
	'#ff00ff',
	'#e6194b',
	'#f58231',
	'#3cb44b',
	'#4363d8',
	'#911eb4',
	'#a52a2a',
	'#cc4125',
	'#e06666',
	'#f6b26b',
	'#ffd966',
	'#93c47d',
	'#76a5af',
	'#6fa8dc',
	'#8e7cc3'
];

export const HIGHLIGHT_COLORS = [
	'#fef08a',
	'#fde68a',
	'#fed7aa',
	'#fecaca',
	'#fbcfe8',
	'#e9d5ff',
	'#c7d2fe',
	'#bfdbfe',
	'#a5f3fc',
	'#99f6e4',
	'#bbf7d0',
	'#d9f99d',
	'#e5e7eb',
	'#fca5a5',
	'#fdba74',
	'#86efac'
];

export const PAGE_FONTS = {
	sans: 'var(--typo-base--font-family, system-ui), sans-serif',
	serif: 'Lora, Georgia, serif',
	mono: '"Fira Code", ui-monospace, monospace'
} as const;
