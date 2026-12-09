import { LocalStorageProvider } from './local';
import type { StorageProvider } from './provider';

export type { StorageProvider } from './provider';
export { StorageQuotaError } from './provider';

/**
 * The active storage back-end. Swap this for a Google Drive (or other) implementation of
 * `StorageProvider` when one is available; nothing else in the app needs to change.
 */
export const storage: StorageProvider = new LocalStorageProvider();
