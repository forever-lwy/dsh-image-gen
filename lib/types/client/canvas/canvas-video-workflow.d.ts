/**
 * Pure workflow graph helpers for the drag-and-drop canvas video workflow.
 * Zero React or DOM dependencies so every rule is deterministically unit-testable.
 */
import type { Edge } from '@xyflow/react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { VideoStudioInput } from '../../shared.js';
import { type UiLanguage } from '../locale-language.js';
import type { CanvasEdgeRole, CanvasImageNode, CanvasNode, CanvasPromptNode } from './canvas-types.js';
/**
 * Sort nodes in visual reading order: top-to-bottom in horizontal bands,
 * then left-to-right within each band, breaking ties by node ID.
 */
export declare function sortByReadingOrder<T extends {
    id: string;
    position: {
        x: number;
        y: number;
    };
}>(nodes: readonly T[]): T[];
/** Map natural image dimensions to the closest supported video/image aspect ratio. */
export declare function inferVideoRatio(width: number, height: number): string;
/** Return balanced canvas card dimensions for a given aspect ratio string. */
export declare function videoNodeDisplaySize(size: string): {
    w: number;
    h: number;
};
export declare function getEdgeRole(edge: Edge): CanvasEdgeRole | undefined;
/**
 * Validate a drag-to-connect gesture between two canvas nodes and determine the
 * semantic edge role. Rejects self-loops, duplicates, full video frame slots,
 * and direct video-to-video links (videos chain through an extracted tail frame).
 */
export declare function isValidWorkflowConnection(source: CanvasNode | undefined, target: CanvasNode | undefined, existingEdges: readonly Edge[]): {
    ok: true;
    role: CanvasEdgeRole;
} | {
    ok: false;
    reason: string;
};
export interface BoundNodeRef<T extends CanvasNode> {
    edgeId: string;
    node: T;
}
export interface ResolvedUpstreamInputs {
    styleNodes: BoundNodeRef<CanvasPromptNode>[];
    /** Connected style/character cards that also carry a reference image (in reading order). */
    styleReferenceImages: BoundNodeRef<CanvasPromptNode>[];
    firstFrame?: BoundNodeRef<CanvasImageNode> | undefined;
    lastFrame?: BoundNodeRef<CanvasImageNode> | undefined;
    referenceImages: BoundNodeRef<CanvasImageNode>[];
    combinedStylePrefix: string;
}
/** Resolve all semantic upstream bindings (style cards, frames, reference images) for a node. */
export declare function resolveUpstreamInputs(targetId: string, nodes: readonly CanvasNode[], edges: readonly Edge[]): ResolvedUpstreamInputs;
/** Combine an upstream style prefix and a node-local prompt without duplicating identical prefixes. */
export declare function composeEffectivePrompt(stylePrefix: string, localPrompt: string): string;
/**
 * BFS downstream from `sourceNodeId` to find completed VideoNodes affected by
 * an upstream edit. Used strictly to surface stale badges — never to auto-bill.
 */
export declare function findDownstreamVideoIds(sourceNodeId: string, nodes: readonly CanvasNode[], edges: readonly Edge[]): string[];
/** Pure transform marking downstream completed VideoNodes as stale without mutating inputs. */
export declare function markDownstreamVideosStale(sourceNodeId: string, nodes: readonly CanvasNode[], edges: readonly Edge[]): CanvasNode[];
/** Build a VideoStudio draft pre-populated from 1 or more canvas image frames. */
export declare function buildInitialFramesDraft(frames: readonly ImageAttachmentRef[], workspaceId?: string): VideoStudioInput;
/** Compact localized label for semantic workflow edges. */
export declare function edgeRoleLabel(role: CanvasEdgeRole | undefined, lang: UiLanguage): string | undefined;
