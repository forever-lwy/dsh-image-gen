/**
 * Pure collision-avoidance and topological auto-layout helpers for the React Flow
 * infinite canvas. Reused by manual toolbar creation, gallery landings,
 * derivation chaining, and future Agent storyboard orchestration.
 */
import type { Edge } from '@xyflow/react';
import type { CanvasNode } from './canvas-types.js';
export interface LayoutRect {
    x: number;
    y: number;
    w: number;
    h: number;
}
/** Return the world-space bounding rectangle of a canvas node. */
export declare function nodeLayoutRect(node: CanvasNode): LayoutRect;
/** Check whether two rectangles overlap when expanded by horizontal/vertical breathing gaps. */
export declare function rectsOverlap(a: LayoutRect, b: LayoutRect, gapX?: number, gapY?: number): boolean;
/**
 * Find the nearest non-overlapping top-left position starting at `preferred`.
 * Shifts right past colliding nodes, wrapping cleanly to the next row when
 * exceeding `maxRowWidth`.
 */
export declare function findFreePosition(preferred: {
    x: number;
    y: number;
}, size: {
    w: number;
    h: number;
}, existingNodes: readonly CanvasNode[], options?: {
    gapX?: number | undefined;
    gapY?: number | undefined;
    maxRowWidth?: number | undefined;
    /** Ignore a specific section backdrop when placing one of its own member nodes. */
    ignoreSectionId?: string | undefined;
}): {
    x: number;
    y: number;
};
/**
 * Preserve the left-to-right column `x` for derived nodes while pushing `y`
 * down past any unrelated node occupying the same slot.
 */
export declare function avoidColumnCollision(preferred: {
    x: number;
    y: number;
}, size: {
    w: number;
    h: number;
}, existingNodes: readonly CanvasNode[], options?: {
    excludeId?: string | undefined;
    ignoreSectionId?: string | undefined;
    gapX?: number | undefined;
    gapY?: number | undefined;
}): {
    x: number;
    y: number;
};
export interface AutoLayoutOptions {
    /** When set, only tidy nodes belonging to this section in place and refit its frame. */
    onlySectionId?: string | undefined;
}
/**
 * Organize the canvas into non-overlapping left-to-right DAG workflow columns
 * (style cards → images → videos → extracted frames → next shots).
 *
 * Section-aware behavior:
 * - Each `section` lays out its internal workflow DAG independently and shrinks/grows
 *   its frame tightly around its members so separate video projects never interleave.
 * - Multiple sections pack side-by-side without overlapping one another, and
 *   ungrouped nodes arrange cleanly underneath.
 * - Passing `options.onlySectionId` tidies only that section in place.
 */
export declare function autoLayoutCanvas(nodes: readonly CanvasNode[], edges: readonly Edge[], options?: AutoLayoutOptions): CanvasNode[];
