import { storage } from './index';
import type { AssetMeta } from '#lib/types.ts';

/** Documents reference stored files with `asset:<id>` URLs so content stays small and portable. */
export const ASSET_SCHEME = 'asset:';

export const isAssetRef = (src: string | null | undefined): boolean =>
	!!src && src.startsWith(ASSET_SCHEME);
export const assetRef = (id: string) => `${ASSET_SCHEME}${id}`;
export const assetIdFromRef = (ref: string) => ref.slice(ASSET_SCHEME.length);

const urlCache = new Map<string, Promise<string | null>>();

/** Resolve an `asset:` reference (or plain URL) to something an <img>/<a> can use. */
export function resolveAssetUrl(src: string | null | undefined): Promise<string | null> {
	if (!src) return Promise.resolve(null);
	if (!src.startsWith(ASSET_SCHEME)) return Promise.resolve(src);
	const id = assetIdFromRef(src);
	let p = urlCache.get(id);
	if (!p) {
		p = storage.getAsset(id).then((rec) => (rec ? URL.createObjectURL(rec.blob) : null));
		urlCache.set(id, p);
	}
	return p;
}

export async function uploadAsset(file: File | Blob, name?: string): Promise<AssetMeta> {
	const meta = await storage.putAsset(file, name ?? (file instanceof File ? file.name : 'file'));
	urlCache.set(meta.id, Promise.resolve(URL.createObjectURL(file)));
	return meta;
}

export async function assetToDataUrl(src: string): Promise<string | null> {
	if (!isAssetRef(src)) return src;
	const rec = await storage.getAsset(assetIdFromRef(src));
	if (!rec) return null;
	return blobToDataUrl(rec.blob);
}

export function blobToDataUrl(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const r = new FileReader();
		r.onload = () => resolve(r.result as string);
		r.onerror = () => reject(r.error);
		r.readAsDataURL(blob);
	});
}

export async function downloadAsset(src: string, filename: string) {
	const url = await resolveAssetUrl(src);
	if (!url) throw new Error('File not found in storage');
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	a.rel = 'noopener';
	document.body.appendChild(a);
	a.click();
	a.remove();
}

export async function openAsset(src: string) {
	const url = await resolveAssetUrl(src);
	if (!url) throw new Error('File not found in storage');
	window.open(url, '_blank', 'noopener');
}

export function formatBytes(bytes: number): string {
	if (!bytes) return '0 B';
	const units = ['B', 'KB', 'MB', 'GB'];
	const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
	return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
