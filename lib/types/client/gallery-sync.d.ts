import type { GalleryItem } from './gallery-store.js';
/** Best-effort process-side mirror for browser gallery metadata. */
export declare function pushGalleryMirror(records: readonly GalleryItem[], deletedIds?: readonly string[]): Promise<void>;
export interface GalleryMirrorSnapshot {
    records: GalleryItem[];
    deletedIds: string[];
}
export declare function readGalleryMirror(): Promise<GalleryMirrorSnapshot>;
