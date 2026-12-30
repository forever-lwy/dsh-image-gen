/**
 * Pure client-side applier for host-to-browser `CanvasMutationBatch` commands.
 *
 * Zero React or DOM dependencies so every invariant can be verified in Vitest:
 * - Zero auto-billing: new video nodes are ALWAYS `status: 'idle'`, new image
 *   nodes never carry `generating`, and upstream edits only mark completed
 *   downstream videos `stale: true`.
 * - Graph integrity: `connect` enforces `isValidWorkflowConnection`.
 * - Destructive guard: `remove_nodes` skips generated images / completed
 *   videos unless `allowDeleteMedia === true`.
 */
import type { Edge } from '@xyflow/react';
import type { CanvasMutationBatch, CanvasMutationSkippedOp, VideoProvider } from '../../shared.js';
import { type UiLanguage } from '../locale-language.js';
import type { CanvasNode } from './canvas-types.js';
export interface DefaultVideoChannelHint {
    provider: VideoProvider;
    channel?: string | undefined;
    model?: string | undefined;
}
export interface ApplyMutationOptions {
    lang: UiLanguage;
    defaultVideoChannel?: DefaultVideoChannelHint | undefined;
    /** Initial anchor used for `findFreePosition` when no `auto_layout` runs. */
    anchor?: {
        x: number;
        y: number;
    } | undefined;
}
export interface ApplyMutationResult {
    nodes: CanvasNode[];
    edges: Edge[];
    appliedNodeIds: string[];
    appliedEdgeIds: string[];
    removedNodeIds: string[];
    /** Generatable image/video node IDs whose prompt/ratio/seconds were rewritten by update_node. */
    revisedNodeIds: string[];
    skippedOps: CanvasMutationSkippedOp[];
    focusNodeIds: string[];
    selectNodeIds: string[];
    /** IDs of newly added nodes carrying an attachment whose preview URL needs rehydration. */
    rehydrateNodeIds: string[];
    changed: boolean;
}
/** Apply one validated mutation batch purely and deterministically. */
export declare function applyCanvasMutationBatch(state: {
    nodes: readonly CanvasNode[];
    edges: readonly Edge[];
}, batch: CanvasMutationBatch, options: ApplyMutationOptions): ApplyMutationResult;
