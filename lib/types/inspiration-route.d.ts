import type { IncomingMessage, ServerResponse } from 'node:http';
export interface InspirationRouteDeps {
    fetch?: typeof fetch;
    /** Resolve the transport for each request so settings changes take effect without a restart. */
    getFetch?: () => typeof fetch;
    /** Maximum total disk cache size in bytes (default: 512 MiB). */
    cacheMaxBytes?: number;
    /** Consecutive network/timeout failures before temporarily skipping a host (default: 3). */
    hostFailureThreshold?: number;
    /** How long a tripped host is skipped before allowing a probe request (default: 60_000 ms). */
    hostFailureTtlMs?: number;
    /** Per-request upstream fetch timeout (default: 12_000 ms). */
    upstreamTimeoutMs?: number;
    /** Clock hook for deterministic circuit-breaker tests (default: Date.now). */
    now?: () => number;
}
/**
 * The browser can request only catalog metadata or a `(sourceId, caseId)` pair.
 * It cannot provide a URL, filename, host or image path to proxy.
 */
export declare function createInspirationRoute(deps?: InspirationRouteDeps): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
/** 等待所有路由实例当前已入队的磁盘写入与清理任务结束 */
export declare function drainCacheWrites(): Promise<void>;
