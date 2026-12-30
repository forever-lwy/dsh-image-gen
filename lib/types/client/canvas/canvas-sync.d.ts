/**
 * Live canvas-state sync from one React Flow surface to the host mirror.
 * Preserves the exact `CanvasStatePush` HTTP contract consumed by
 * `canvas-state-route.ts`, `canvas-state.ts`, and `canvas-tools.ts`.
 */
import type { Edge } from '@xyflow/react';
import { type CanvasMutationAck, type CanvasMutationBatch } from '../../shared.js';
import type { CanvasNode } from './canvas-types.js';
export declare const CANVAS_SYNC_HEARTBEAT_MS = 15000;
export interface CanvasSyncStatus {
    phase: 'idle' | 'preparing' | 'ready' | 'error';
    count: number;
    error?: string;
}
export interface CanvasSyncSource {
    readonly id: string;
    getNodes(): readonly CanvasNode[];
    getSelectedNodes(): readonly CanvasNode[];
    getEdges?(): readonly Edge[];
    getWorkspaceId?(): string | undefined;
    subscribe(listener: () => void): () => void;
}
export interface CanvasSyncOptions {
    /**
     * Optional handler enabling host-to-browser mutation long-polling on the
     * same `clientInstance` identity registered in `CanvasMirror`.
     */
    onMutationBatch?: (batch: CanvasMutationBatch) => Promise<CanvasMutationAck> | CanvasMutationAck;
}
export type CanvasSyncHandle = (() => void) & {
    retry(): void;
    readonly clientInstance: string;
};
/**
 * 展开选区以支持“点选分区直接审片”。
 * 原因：用户点击 Section 外框时 React Flow 仅选中外框节点本身；若不展开成员，
 * 同步给 Agent 的 selection.items 和截图里只有空虚线框，Agent 看不到分区内的首帧与视频。
 */
export declare function expandSelectionForSync(allNodes: readonly CanvasNode[], selectedNodes: readonly CanvasNode[]): CanvasNode[];
export declare function startCanvasSync(source: CanvasSyncSource, onStatus?: (status: CanvasSyncStatus) => void, options?: CanvasSyncOptions): CanvasSyncHandle;
