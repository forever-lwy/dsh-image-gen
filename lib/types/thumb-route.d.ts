/** Server-rendered gallery variants derived from the attachment store. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
/** Dependencies required by the thumbnail and preview routes. */
export interface ThumbRouteDeps {
    readImageRequest(ref: ImageAttachmentRef, target: ReturnType<typeof galleryImageTarget>, signal?: AbortSignal): Promise<{
        variantId: string;
        data: Uint8Array;
        mediaType: ImageAttachmentRef['mediaType'];
    }>;
}
/** Keep the same cache target for imports and gallery reads. DSH 0.2 uses
 * maxBytes, while 0.3 requires both a hard limit and an encoding target. */
export declare function galleryImageTarget(width?: number, maxBytes?: number): {
    width: number;
    height: number;
    maxBytes: number;
    maxImageBytes: number;
    imageTargetBytes: number;
};
/**
 * Serve one downscaled, cached thumbnail.
 *
 * The attachment backend already derives deterministic request images (resize by
 * long edge + JPEG/WebP quality ladder) and caches them on disk, so the gallery
 * can render a tile without transferring the original to the renderer at all.
 */
export declare function serveThumb(req: IncomingMessage, res: ServerResponse, deps: ThumbRouteDeps): Promise<void>;
/** Serve the mid-size variant used by the lightbox preview. */
export declare function servePreview(req: IncomingMessage, res: ServerResponse, deps: ThumbRouteDeps): Promise<void>;
