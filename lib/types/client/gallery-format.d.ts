import { type GalleryMedia, type GalleryVideo, type GalleryItem } from './gallery-store.js';
import type { DictKey } from './gallery-i18n.js';
interface GalleryRow {
    item: GalleryMedia;
    /** A batch without a film is selected as a group. */
    clips?: GalleryVideo[];
    /** A film is selected on its own. Its sources are managed inside the film. */
    originals?: GalleryVideo[];
}
/** Shift selection follows visible cards, including every matching clip in each group. */
export declare function toggleGalleryRow(selected: ReadonlySet<string>, rows: GalleryRow[], index: number, anchor: number | null): Set<string>;
export declare function videoGroupId(video: GalleryVideo): string | undefined;
/** Only group records in the filtered set. Never infer relationships from timestamps or prompts. */
export declare function galleryRows(items: GalleryMedia[], expanded: boolean): {
    rows: GalleryRow[];
    groups: Map<string, GalleryVideo[]>;
    films: Map<string, GalleryVideo[]>;
};
export declare function formatRelativeTime(timestamp: number, t: (key: DictKey, params?: Record<string, string>) => string): string;
/** Extract standard aspect ratio for precise filtering */
export declare function getItemRatio(item: GalleryMedia): string;
/** Format aspect ratio or dimensions for card metadata (e.g., 1024×1024 or 16:9) */
export declare function formatCardMeta(item: GalleryItem): string;
export {};
