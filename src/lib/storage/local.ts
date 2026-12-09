import type { AssetMeta, DocMeta, DocRecord, DocVersion } from '#lib/types.ts';
import { uid } from '#lib/utils/id.ts';
import { StorageQuotaError, type StorageProvider } from './provider';

const PREFIX = 'yo:';
const INDEX_KEY = `${PREFIX}docs`;
const docKey = (id: string) => `${PREFIX}doc:${id}`;
const versionsKey = (docId: string) => `${PREFIX}versions:${docId}`;

const MAX_VERSIONS_PER_DOC = 30;

const DB_NAME = 'youroffice-assets';
const STORE = 'assets';

function readJSON<T>(key: string, fallback: T): T {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
}

function writeJSON(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch (err) {
		if (err instanceof DOMException && /quota/i.test(err.name + err.message)) {
			throw new StorageQuotaError();
		}
		throw err;
	}
}

function toMeta(doc: DocRecord): DocMeta {
	const { content: _c, pendingMarkdown: _p, ...meta } = doc;
	return meta;
}

/**
 * Browser-local storage.
 *
 * Documents, their metadata index and version history live in `localStorage`. Binary files (images
 * and attachments) live in IndexedDB, which is also browser-local but is designed for blobs and has
 * a far larger quota than the ~5 MB `localStorage` allows.
 */
export class LocalStorageProvider implements StorageProvider {
	readonly id = 'local';
	readonly label = 'This browser';

	#db: Promise<IDBDatabase> | null = null;

	// ----- documents ---------------------------------------------------------------------------

	async listDocuments(): Promise<DocMeta[]> {
		return readJSON<DocMeta[]>(INDEX_KEY, []);
	}

	async getDocument(id: string): Promise<DocRecord | null> {
		return readJSON<DocRecord | null>(docKey(id), null);
	}

	async saveDocument(doc: DocRecord): Promise<void> {
		writeJSON(docKey(doc.id), doc);
		const index = readJSON<DocMeta[]>(INDEX_KEY, []);
		const meta = toMeta(doc);
		const i = index.findIndex((d) => d.id === doc.id);
		if (i === -1) index.push(meta);
		else index[i] = meta;
		writeJSON(INDEX_KEY, index);
	}

	async deleteDocument(id: string): Promise<void> {
		localStorage.removeItem(docKey(id));
		localStorage.removeItem(versionsKey(id));
		const index = readJSON<DocMeta[]>(INDEX_KEY, []).filter((d) => d.id !== id);
		writeJSON(INDEX_KEY, index);
	}

	// ----- versions ----------------------------------------------------------------------------

	async listVersions(docId: string): Promise<DocVersion[]> {
		return readJSON<DocVersion[]>(versionsKey(docId), []).sort((a, b) => b.createdAt - a.createdAt);
	}

	async saveVersion(version: DocVersion): Promise<void> {
		const list = readJSON<DocVersion[]>(versionsKey(version.docId), []);
		list.push(version);
		list.sort((a, b) => b.createdAt - a.createdAt);
		// Keep labelled versions preferentially when trimming.
		while (list.length > MAX_VERSIONS_PER_DOC) {
			const idx = list.map((v) => v.label).lastIndexOf(null);
			list.splice(idx === -1 ? list.length - 1 : idx, 1);
		}
		writeJSON(versionsKey(version.docId), list);
	}

	async deleteVersion(docId: string, versionId: string): Promise<void> {
		const list = readJSON<DocVersion[]>(versionsKey(docId), []).filter((v) => v.id !== versionId);
		writeJSON(versionsKey(docId), list);
	}

	// ----- assets (IndexedDB) ------------------------------------------------------------------

	#open(): Promise<IDBDatabase> {
		if (!this.#db) {
			this.#db = new Promise((resolve, reject) => {
				const req = indexedDB.open(DB_NAME, 1);
				req.onupgradeneeded = () => {
					req.result.createObjectStore(STORE, { keyPath: 'meta.id' });
				};
				req.onsuccess = () => resolve(req.result);
				req.onerror = () => reject(req.error);
			});
		}
		return this.#db;
	}

	async #tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
		const db = await this.#open();
		return new Promise((resolve, reject) => {
			const tx = db.transaction(STORE, mode);
			const req = fn(tx.objectStore(STORE));
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => {
				const err = req.error;
				reject(err && /quota/i.test(err.name) ? new StorageQuotaError() : err);
			};
		});
	}

	async putAsset(file: Blob, name: string): Promise<AssetMeta> {
		const meta: AssetMeta = {
			id: uid('a'),
			name,
			type: file.type || 'application/octet-stream',
			size: file.size,
			createdAt: Date.now()
		};
		await this.#tx('readwrite', (s) => s.put({ meta, blob: file }));
		return meta;
	}

	async getAsset(id: string) {
		const rec = await this.#tx<{ meta: AssetMeta; blob: Blob } | undefined>('readonly', (s) =>
			s.get(id)
		);
		return rec ?? null;
	}

	async deleteAsset(id: string): Promise<void> {
		await this.#tx('readwrite', (s) => s.delete(id));
	}

	async listAssets(): Promise<AssetMeta[]> {
		const all = await this.#tx<{ meta: AssetMeta }[]>('readonly', (s) => s.getAll());
		return all.map((r) => r.meta);
	}

	async usage() {
		let used = 0;
		for (let i = 0; i < localStorage.length; i++) {
			const k = localStorage.key(i);
			if (k?.startsWith(PREFIX)) used += (localStorage.getItem(k)?.length ?? 0) * 2;
		}
		let quota: number | null = null;
		if (navigator.storage?.estimate) {
			const est = await navigator.storage.estimate();
			used = est.usage ?? used;
			quota = est.quota ?? null;
		}
		return { used, quota };
	}
}
