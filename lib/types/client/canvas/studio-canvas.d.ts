/**
 * Infinite canvas workbench surface backed by React Flow (@xyflow/react) and
 * perfect-freehand. Replaces tldraw while preserving:
 * - gallery drag/drop & one-shot landing queue with galleryId deduping
 * - host canvas-state mirror sync (selection screenshots + originals)
 * - freehand sketching & multi-stroke grouping (stick figures, circles)
 * - in-place erase / local redraw overlay reusing existing mask algorithms
 * - cross-tab IndexedDB persistence & undo/redo history
 */
import { type FC } from 'react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type StudioConfigResponse, type VideoAsset } from '../../shared.js';
import { type UiLanguage } from '../locale-language.js';
import { type TlLandingItem } from '../tl/tl-canvas-bridge.js';
import type { CanvasEraseTarget, CanvasImageNode, CanvasNode } from './canvas-types.js';
/** Clear mounted React Flow canvases and persisted document for `workspaceId` (or all when omitted). */
export declare function clearStudioCanvases(workspaceId?: string): boolean;
/** Cancel in-editor selection on every mounted canvas. */
export declare function deselectStudioCanvases(): boolean;
/** Run topological auto-layout on every mounted canvas. */
export declare function autoLayoutStudioCanvases(): boolean;
/** Build new CanvasImageNodes for landing items, deduplicating against existing nodes. */
export declare function landCanvasItems(existingNodes: readonly CanvasNode[], items: readonly TlLandingItem[], center: {
    x: number;
    y: number;
}, stillValid: () => boolean, onError?: () => void): Promise<{
    nodes: CanvasImageNode[];
    focusIds: string[];
}>;
export interface StudioCanvasProps {
    lang: UiLanguage;
    editTarget?: CanvasEraseTarget | undefined;
    studioConfig?: StudioConfigResponse | null | undefined;
    workspaceId?: string | undefined;
    /** False while host workspace list is still loading so legacy migration hits the real bucket. */
    workspaceReady?: boolean | undefined;
    workspacePath?: string | undefined;
    onSendToVideo?: ((attachment: ImageAttachmentRef) => void) | undefined;
    onSendFramesToVideo?: ((attachments: ImageAttachmentRef[]) => void) | undefined;
    onOpenVideoInStudio?: ((asset: VideoAsset) => void) | undefined;
    onSendToStudioEdit?: ((file: File) => void) | undefined;
    onOpenSettings?: (() => void) | undefined;
    onToast?: ((message: string) => void) | undefined;
}
export declare const StudioCanvas: FC<StudioCanvasProps>;
