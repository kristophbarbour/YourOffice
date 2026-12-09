import { createToaster } from '@skeletonlabs/skeleton-svelte';

export const toaster = createToaster({ placement: 'bottom-end', max: 4, duration: 3500 });

export function notifyError(err: unknown, title = 'Something went wrong') {
	const description = err instanceof Error ? err.message : String(err);
	console.error(err);
	toaster.error({ title, description });
}
