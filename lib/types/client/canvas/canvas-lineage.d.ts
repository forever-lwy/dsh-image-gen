/**
 * Pure helpers for image derivation lineage edges, branch layout, and z-order
 * layering on the React Flow canvas.
 */
import { type Edge } from '@xyflow/react';
import type { TlLandingItem } from '../tl/tl-canvas-bridge.js';
import type { CanvasEdgeData, CanvasEdgeRole, CanvasImageNode, CanvasNode } from './canvas-types.js';
/** Normalize and truncate an edge label so lineage pills stay compact. */
export declare function formatEdgeLabel(label: string | undefined, maxChars?: number): string | undefined;
/** Build a styled edge representing an image derivation/reference or workflow link. */
export declare function createDerivationEdge(sourceId: string, targetId: string, label?: string, options?: {
    pending?: boolean;
    role?: CanvasEdgeRole | undefined;
}): Edge<CanvasEdgeData>;
/**
 * Place a newly derived image to the right of its source node, offsetting each
 * sibling branch vertically so repeated edits never stack on top of each other.
 */
export declare function nextDerivedPosition(source: CanvasNode, childSize: {
    w: number;
    h: number;
}, existingEdges: readonly Edge[], existingNodes: readonly CanvasNode[]): {
    x: number;
    y: number;
};
/** Build missing lineage edges for landed images whose source attachment is already on canvas. */
export declare function buildLineageEdgesForLandedNodes(existingNodes: readonly CanvasNode[], addedNodes: readonly CanvasImageNode[], itemsByGalleryId: ReadonlyMap<string, TlLandingItem>, existingEdges: readonly Edge[]): Edge[];
