/**
 * Pure HTML5 <canvas> 2D selection compositor and original-image uploader.
 * Avoids DOM screenshot libraries (html2canvas) so exports stay fast, crisp,
 * and free of CORS taint bugs.
 */
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { CanvasImageNode, CanvasNode } from './canvas-types.js';
export interface CanvasOriginalCacheEntry {
    key: string;
    attachment: ImageAttachmentRef;
}
/** Whether an ImageNode carries either a durable attachment reference or non-empty image URL. */
export declare function imageNodeHasMedia(node: CanvasImageNode): boolean;
/** Export selected nodes as a bounded PNG/JPEG data URL via HTML5 Canvas 2D. */
export declare function exportSelectionPreview(nodes: readonly CanvasNode[], maxBytes: number, signal: AbortSignal): Promise<string>;
export declare function readCanvasImageLimit(signal: AbortSignal): Promise<number>;
/** Upload one selected image node's original bytes to the host attachment store, with caching. */
export declare function syncCanvasOriginal(node: CanvasImageNode, maxBytes: number, signal: AbortSignal, cache: Map<string, CanvasOriginalCacheEntry>): Promise<ImageAttachmentRef>;
