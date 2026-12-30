import type { CanvasDrawNode, CanvasStroke } from './canvas-types.js';
/** Convert a closed polygon outline from `perfect-freehand` into a smooth quadratic SVG path. */
export declare function strokeOutlineToSvgPath(points: readonly (readonly number[])[]): string;
/** Generate the SVG path `d` string for one stored stroke in node-local coordinates. */
export declare function renderStrokeSvgPath(stroke: CanvasStroke): string;
/** Compute tight world bounds (with stroke-radius padding) around a list of world points. */
export declare function strokeWorldBounds(worldPoints: readonly (readonly [number, number, number])[], size: number): {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
};
export interface NormalizedDrawNodeBox {
    x: number;
    y: number;
    width: number;
    height: number;
    stroke: CanvasStroke;
}
/** Shift world-space stroke points into a tight local box suitable for a DrawNode. */
export declare function normalizePointsToDrawNode(worldPoints: readonly (readonly [number, number, number])[], color: string, size: number, id: string): NormalizedDrawNodeBox;
/** Compute the minimum edge distance between a point's bounds and an existing node's bounds. */
export declare function boundsGap(a: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}, b: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}): number;
/**
 * Merge a new world-space stroke into an existing DrawNode so rapid multi-stroke
 * sketches (e.g. stick figures) remain one movable/selectable unit.
 */
export declare function mergeStrokeIntoDrawNode(node: CanvasDrawNode, worldPoints: readonly (readonly [number, number, number])[], color: string, size: number, strokeId: string): CanvasDrawNode;
/** Hit-test a world-space point against any stroke segment inside a DrawNode. */
export declare function pointHitsDrawNode(worldX: number, worldY: number, node: CanvasDrawNode, radius: number): boolean;
