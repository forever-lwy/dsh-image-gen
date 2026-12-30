import type { CanvasMutationAck, CanvasMutationBatch, CanvasMutationOp } from './shared.js';
export declare const CANVAS_MUTATION_MAX_PENDING = 50;
export declare const CANVAS_MUTATION_TTL_MS: number;
export declare const CANVAS_MUTATION_DEFAULT_WAIT_MS = 20000;
export declare const CANVAS_MUTATION_MAX_WAIT_MS = 25000;
export declare const CANVAS_MUTATION_DEFAULT_ACK_TIMEOUT_MS = 5000;
export interface EnqueueMutationOptions {
    summary?: string;
    timeoutMs?: number;
    signal?: AbortSignal;
}
export interface EnqueueMutationResult {
    batch: CanvasMutationBatch;
    ack?: CanvasMutationAck;
    timedOut: boolean;
}
export declare class CanvasMutationQueue {
    private readonly pending;
    private readonly pollWaiters;
    private readonly ackWaiters;
    private nextSeq;
    /**
     * Queue one ordered batch for a specific connected `clientInstance`, wake
     * any active long-poll immediately, and await its browser ACK up to
     * `timeoutMs` (default 5 s).
     */
    enqueueAndWait(clientInstance: string, ops: readonly CanvasMutationOp[], options?: EnqueueMutationOptions): Promise<EnqueueMutationResult>;
    /**
     * Return pending batches for `clientInstance` with `seq > afterSeq`. When
     * none are ready, suspends until a new batch arrives, `waitMs` elapses, or
     * `signal` aborts.
     */
    waitForMutations(clientInstance: string, afterSeq: number, waitMs: number, signal?: AbortSignal): Promise<CanvasMutationBatch[]>;
    /**
     * Record a browser ACK, drop the acknowledged batch from the pending queue,
     * and immediately resolve any waiting Agent tool call.
     */
    acknowledge(ack: CanvasMutationAck): boolean;
    /** Drop all pending batches and release waiters for a disconnected client. */
    dropClient(clientInstance: string): void;
    /** Current pending batch count for one client (exposed for tests/diagnostics). */
    pendingCount(clientInstance: string): number;
    private readPending;
    private pruneExpired;
    private wakePollers;
    private waitForAck;
}
