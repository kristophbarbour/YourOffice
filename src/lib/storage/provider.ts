import type { AssetMeta, DocMeta, DocRecord, DocVersion } from '#lib/types.ts';

/**
 * Persistence contract for the editor.
 *
 * Every method is async so that remote back-ends (Google Drive, a REST API, etc.) can be dropped in
 * without touching the UI. To add one, implement this interface and register it in `storage/index.ts`.
 */
export interface StorageProvider {
	/** Stable identifier, e.g. `local` or `google-drive`. */
	readonly id: string;
	/** Human readable name shown in the UI. */
	readonly label: string;

	listDocuments(): Promise<DocMeta[]>;
	getDocument(id: string): Promise<DocRecord | null>;
	saveDocument(doc: DocRecord): Promise<void>;
	deleteDocument(id: string): Promise<void>;

	listVersions(docId: string): Promise<DocVersion[]>;
	saveVersion(version: DocVersion): Promise<void>;
	deleteVersion(docId: string, versionId: string): Promise<void>;

	putAsset(file: Blob, name: string): Promise<AssetMeta>;
	getAsset(id: string): Promise<{ meta: AssetMeta; blob: Blob } | null>;
	deleteAsset(id: string): Promise<void>;
	listAssets(): Promise<AssetMeta[]>;

	/** Rough usage information, when the back-end can provide it. */
	usage?(): Promise<{ used: number; quota: number | null }>;
}

export class StorageQuotaError extends Error {
	constructor(message = 'Browser storage is full. Delete unused documents, versions or files.') {
		super(message);
		this.name = 'StorageQuotaError';
	}
}
