/**
 * IndexedDB persistence and cross-tab sync for the React Flow canvas document.
 * Volatile `blob:` URLs on image nodes with durable attachments are stripped
 * before persistence and rehydrated on load via `fetchAttachmentBlob`.
 */
import type { CanvasDocumentV1, CanvasNode } from './canvas-types.js';
export declare const LEGACY_DOC_KEY = "workbench";
export declare const DEFAULT_BUCKET_KEY = "ws:__default__";
/** Normalize an optional workspaceId into a deterministic IndexedDB bucket key. */
export declare function canvasBucketKey(workspaceId?: string): string;
export type CanvasBroadcastMessage = {
    type: 'updated';
    sender: string;
    bucketKey: string;
    document: CanvasDocumentV1;
} | {
    type: 'cleared';
    sender: string;
    bucketKey: string;
};
/** Strip transient selection state and volatile object URLs before persisting. */
export declare function sanitizeNodesForStorage(nodes: readonly CanvasNode[]): CanvasNode[];
/**
 * Load the canvas document for `workspaceId`. When the target bucket is empty
 * and `migrateLegacy !== false`, atomically moves the legacy single-bucket
 * `'workbench'` document into the target bucket inside one readwrite transaction
 * so subsequent workspaces never clone stale data.
 */
export declare function loadCanvasDocument(workspaceId?: string, options?: {
    migrateLegacy?: boolean | undefined;
}): Promise<CanvasDocumentV1 | null>;
export declare function saveCanvasDocument(doc: CanvasDocumentV1, workspaceId?: string): Promise<boolean>;
export declare function clearCanvasDocument(workspaceId?: string): Promise<boolean>;
/** Open a guarded BroadcastChannel for keeping main-tab and sidebar canvases aligned. */
export declare function openCanvasBroadcast(): BroadcastChannel | null;
