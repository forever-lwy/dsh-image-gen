/**
 * Pure geometry and membership engine for Figma-style in-canvas workspace
 * Sections (`CanvasSectionNode`).
 *
 * Architectural choice: member nodes stay in world-space coordinates and bind
 * to their enclosing section via `data.sectionId` while section frames render
 * at `zIndex: -10`. Avoiding React Flow `parentId` relative coordinate switching
 * keeps cross-section edges, freehand strokes, derivation offsets, and HTML5
 * `<canvas>` selection compositing completely uniform and bug-free.
 */
import { type CanvasSectionColor } from '../../shared.js';
import type { CanvasNode, CanvasSectionNode } from './canvas-types.js';
export declare const SECTION_HEADER_TOP_PAD = 78;
export declare const SECTION_SIDE_PAD = 32;
export declare const SECTION_BOTTOM_PAD = 32;
export declare const SECTION_MIN_WIDTH = 440;
export declare const SECTION_MIN_HEIGHT = 280;
export declare const SECTION_Z_INDEX = -10;
export interface SectionRect {
    x: number;
    y: number;
    w: number;
    h: number;
}
export declare function nodeWorldRect(node: CanvasNode): SectionRect;
export declare function isValidSectionColor(value: unknown): value is CanvasSectionColor;
/** Pick a visually distinct accent color for the next newly created section. */
export declare function nextSectionColor(existingNodes: readonly CanvasNode[]): CanvasSectionColor;
/** Cycle to the next accent color when clicking a section header's color swatch. */
export declare function cycleSectionColor(current: CanvasSectionColor | undefined): CanvasSectionColor;
/** Read `data.sectionId` from any non-section node. */
export declare function getNodeSectionId(node: CanvasNode): string | undefined;
/** Purely assign or clear `data.sectionId` on a non-section node. */
export declare function withNodeSectionId<T extends CanvasNode>(node: T, sectionId: string | undefined): T;
/**
 * Keep `section` backdrop nodes at the front of the nodes array with negative
 * `zIndex` so member cards and resize handles always sit above section frames.
 */
export declare function orderSectionsFirst(nodes: readonly CanvasNode[]): CanvasNode[];
/** Return all non-section nodes belonging to `sectionId`. */
export declare function sectionMemberNodes(nodes: readonly CanvasNode[], sectionId: string): CanvasNode[];
/** Return the ID set of all non-section nodes belonging to `sectionId`. */
export declare function sectionMemberIdSet(nodes: readonly CanvasNode[], sectionId: string): Set<string>;
/** Compute a padded world-space frame rectangle enclosing `members`. */
export declare function computeSectionBounds(members: readonly CanvasNode[], fallbackPos?: {
    x: number;
    y: number;
}): SectionRect;
/**
 * Resize/reposition one section around its current members.
 * When `shrink === false`, only expands the section if a member protrudes outside
 * so user-enlarged frames do not unexpectedly snap smaller during minor drags.
 */
export declare function fitSectionBounds(nodes: readonly CanvasNode[], sectionId: string, options?: {
    shrink?: boolean | undefined;
}): CanvasNode[];
/** Fit every section that currently contains at least one member node. */
export declare function fitAllOccupiedSections(nodes: readonly CanvasNode[], options?: {
    shrink?: boolean | undefined;
}): CanvasNode[];
/** Derive a friendly default title from selected nodes when packing a new section. */
export declare function suggestSectionTitle(members: readonly CanvasNode[], existingSectionCount: number, fallbackPrefix: string): string;
/**
 * Wrap selected non-section nodes into a new workspace section.
 * Selects the newly created section frame so the user can immediately drag or rename it.
 */
export declare function createSectionFromSelection(nodes: readonly CanvasNode[], targetIds: ReadonlySet<string>, options: {
    id: string;
    title: string;
    color?: CanvasSectionColor | undefined;
}): {
    nodes: CanvasNode[];
    section: CanvasSectionNode;
} | null;
/**
 * Translate member nodes in real time when one or more section frames are dragged.
 * Skips any member node already present in `alreadyMovedIds` so box-selecting both
 * a section and its children never double-applies the drag delta.
 */
export declare function translateSectionMembers(nodes: readonly CanvasNode[], deltasBySectionId: ReadonlyMap<string, {
    dx: number;
    dy: number;
}>, alreadyMovedIds?: ReadonlySet<string>): CanvasNode[];
/**
 * Figma-style spatial membership reconciliation on drag-stop:
 * - Dropping a non-section node so its center lands inside a section attaches `sectionId`.
 * - Dragging a member node completely outside its enclosing section detaches `sectionId`.
 * - Nudging a member node near its section's inner edge auto-expands the section frame.
 */
export declare function reconcileSectionMembershipOnDrop(nodes: readonly CanvasNode[], movedNodeIds: ReadonlySet<string>): CanvasNode[];
/**
 * Remove a section wrapper while keeping all member nodes intact in place.
 */
export declare function dissolveSection(nodes: readonly CanvasNode[], sectionId: string): CanvasNode[];
/**
 * 新增节点自动归入分区：
 * 1. 若有上游连线来自某分区成员（派生/做视频/抽尾帧），继承该分区；
 * 2. 否则若节点中心落在某分区内（工具栏在分区中央新建），归入该分区。
 * 之后只扩不缩地贴合分区边框。已带 sectionId 的节点（Agent 铺的）保持不动。
 */
export declare function adoptNewNodesIntoSections(nodes: readonly CanvasNode[], edges: readonly {
    source: string;
    target: string;
}[], freshIds: ReadonlySet<string>): CanvasNode[];
/** Clear dangling `sectionId` references whose section node no longer exists. */
export declare function pruneOrphanSectionRefs(nodes: readonly CanvasNode[]): CanvasNode[];
