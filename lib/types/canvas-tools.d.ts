import type { Context } from '@deepseek-ai/cordis';
import type { ImageAttachmentRef, StoredImageAttachment } from '@deepseek-ai/dsh-attachment';
import { type CanvasMutationOp } from './shared.js';
import type { CanvasMutationQueue } from './canvas-mutations.js';
import type { CanvasMirror, CanvasSelectionImage } from './canvas-state.js';
import type { ReferenceImageAgent, ResolvedReferenceImage } from './reference-image.js';
/** The small attachment surface the canvas-selection resolver needs. */
export type CanvasSelectionImageStore = {
    readImage(ref: ImageAttachmentRef, signal?: AbortSignal): Promise<StoredImageAttachment>;
};
/** Dependencies of the canvas tools beyond the mirror itself. */
export interface CanvasToolsDeps {
    /**
     * Materializes an in-memory selection screenshot as a durable attachment.
     * Called by canvas action=view only, at the moment the image actually enters the
     * conversation — the durable store is content-addressed, so repeated views
     * of the same bytes reuse one object and dead screenshots never persist.
     */
    persistSelectionImage(image: CanvasSelectionImage): Promise<ImageAttachmentRef>;
    /** Host-to-browser mutation queue used by orchestration tools. */
    mutations?: CanvasMutationQueue;
    /** Resolve session ownership first, then fall back to the legacy working directory. */
    resolveWorkspaceId?: (cwd: string | undefined, sessionId?: string) => Promise<string | undefined>;
}
/** Register the canvas tools on a context that owns a canvas mirror. */
export declare function registerCanvasTools(ctx: Context, mirror: CanvasMirror, deps: CanvasToolsDeps): void;
interface CanvasMutateOpArg {
    op: CanvasMutationOp['op'];
    temp_id?: string;
    node_type?: 'prompt' | 'image' | 'video' | 'note' | 'section';
    node_id?: string;
    title?: string;
    prompt?: string;
    text?: string;
    ratio?: string;
    seconds?: number;
    review_note?: string;
    bg_color?: string;
    section_id?: string;
    color?: string;
    source_attachment_id?: string;
    source_id?: string;
    target_id?: string;
    edge_id?: string;
    role?: 'first' | 'last' | 'reference' | 'style';
    node_ids?: readonly string[];
    select_ids?: readonly string[];
    allow_delete_media?: boolean;
}
/** Validate and translate snake_case tool ops into strict `CanvasMutationOp[]`. */
export declare function compileIncrementalOps(rawOps: readonly CanvasMutateOpArg[], resolveAttachment: (attachmentId: string) => ImageAttachmentRef | undefined): {
    ops: CanvasMutationOp[];
    createdNodeCount: number;
    createdEdgeCount: number;
};
/**
 * Resolve the mirrored canvas selection as an edit reference image for
 * edit_image's `canvas_selection` source. The screenshot comes straight from
 * the mirror's in-memory bytes — identical to what canvas action=view shows the
 * model — and is never persisted here: reference images go to the image
 * provider, not the conversation.
 */
export declare function resolveCanvasSelectionReferences(input: {
    mirror: CanvasMirror;
    attachments: CanvasSelectionImageStore;
    agent?: ReferenceImageAgent;
    maxBytes?: number;
    signal: AbortSignal;
}): Promise<ResolvedReferenceImage[]>;
export {};
