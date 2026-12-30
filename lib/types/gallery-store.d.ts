import type { GalleryItem } from './client/gallery-store.js';
/** Store image metadata only. Attachments and vault bytes remain host-managed. */
export declare function storeGalleryRecords(records: readonly GalleryItem[]): Promise<void>;
export declare function readGalleryRecords(): Promise<GalleryItem[]>;
/** Read deleted IDs so another browser can apply the same gallery tombstones. */
export declare function readGalleryTombstones(): Promise<string[]>;
export declare function deleteGalleryRecords(ids: readonly string[]): Promise<void>;
