/**
 * Pure topological batch planner and concurrency-bounded runner for draft
 * canvas image keyframes and video shots.
 *
 * Zero React or DOM dependencies so every wave-ordering, readiness, and
 * cancellation invariant can be deterministically unit-tested in Vitest.
 */
import type { Edge } from '@xyflow/react';
import type { CanvasImageNode, CanvasNode, CanvasVideoNode } from './canvas-types.js';
export interface DraftImageWavePlan {
    /** Ordered execution waves; wave N completes before wave N+1 starts. */
    waves: CanvasImageNode[][];
    /** Flattened reading/wave order across all runnable draft images. */
    ordered: CanvasImageNode[];
    /** Empty draft images skipped because neither local nor upstream prompt is present. */
    skippedMissingPrompt: CanvasImageNode[];
}
export interface DraftVideoQueuePlan {
    /** Video nodes ready to generate right now in reading order. */
    ready: CanvasVideoNode[];
    /** Video nodes waiting for an empty draft first/last keyframe to be generated first. */
    waitingOnDraftFrames: CanvasVideoNode[];
    /** Video nodes skipped because neither local nor upstream prompt is present. */
    skippedMissingPrompt: CanvasVideoNode[];
    /** Estimated total duration (seconds) across `ready` videos. */
    totalSeconds: number;
}
/** Mixed image + video rework plan targeting specific Agent-modified node IDs. */
export interface TargetedReworkPlan {
    images: DraftImageWavePlan;
    videos: DraftVideoQueuePlan;
    totalCount: number;
}
export interface BatchRunProgress {
    total: number;
    completed: number;
    failed: number;
    cancelled: number;
    running: number;
    activeLabel?: string | undefined;
}
export interface BatchRunSummary {
    total: number;
    completedIds: string[];
    failedIds: string[];
    cancelledIds: string[];
    aborted: boolean;
}
/**
 * 将待生成的图片草稿按 `reference` 边做 Kahn 拓扑分层（Wave）。
 * 原因：Agent 铺设的分镜常存在 `首帧1 --reference--> 首帧2 --reference--> 首帧3` 的视觉连贯链，
 * 若全量并发会让下游拿不到刚生成的上游参考图；按波次推进既提速又能锁住画面一致性。
 */
export declare function planDraftImageWaves(nodes: readonly CanvasNode[], edges: readonly Edge[], selectedIds?: ReadonlySet<string>): DraftImageWavePlan;
/**
 * 筛选并排序可批量执行的视频草稿节点。
 * 原因：若视频绑定了尚未生成的首帧/尾帧草稿，直接提交会产生无参考图或失败请求，
 * 因此自动归入 `waitingOnDraftFrames` 并在确认弹窗里明确提示先生成首帧。
 */
export declare function planDraftVideoQueue(nodes: readonly CanvasNode[], edges: readonly Edge[], selectedIds?: ReadonlySet<string>): DraftVideoQueuePlan;
/**
 * 为 Agent 审片改写的目标节点集合制定定向返工计划：
 * 1. 允许重跑已生成过的图片节点（保留原版本栈 `versions[]`），仍按 `reference` 边做波次分层；
 * 2. 若改写的视频依赖同批次将要重跑的首/尾帧图片，视为本轮就绪（执行顺序严格先图后视频）。
 */
export declare function planTargetedRework(nodes: readonly CanvasNode[], edges: readonly Edge[], targetIds: ReadonlySet<string>): TargetedReworkPlan;
/**
 * 按波次执行受控并发队列：波次间严格屏障等待，波次内最多 `concurrency` 路并发。
 * 中止信号（`signal.abort()`）不会强杀已发出的付费任务，而是阻止所有未开始的节点继续扣费。
 */
export declare function runWavesWithConcurrency<T extends {
    id: string;
}>(waves: readonly (readonly T[])[], concurrency: number, worker: (item: T, signal: AbortSignal) => Promise<boolean>, options?: {
    signal?: AbortSignal | undefined;
    labelOf?: ((item: T) => string) | undefined;
    onProgress?: ((progress: BatchRunProgress) => void) | undefined;
}): Promise<BatchRunSummary>;
