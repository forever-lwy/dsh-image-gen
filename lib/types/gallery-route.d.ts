import type { IncomingMessage, ServerResponse } from 'node:http';
import { GALLERY_ROUTE } from './shared.js';
import type { GalleryItem } from './client/gallery-store.js';
export declare function parseGalleryRecord(value: unknown): GalleryItem;
export declare function galleryRoute(): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
export { GALLERY_ROUTE };
