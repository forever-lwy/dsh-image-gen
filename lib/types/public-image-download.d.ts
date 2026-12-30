import { request as httpsRequest } from 'node:https';
import type { LookupAddress } from 'node:dns';
export declare function isPublicAddress(address: string): boolean;
interface DownloadOptions {
    maxBytes: number;
    signal?: AbortSignal;
    authorization?: string;
    acceptSvg?: boolean;
    headers?: Record<string, string>;
    timeoutMs?: number;
}
interface DownloadDeps {
    lookup?: (host: string, options: {
        all: true;
        verbatim: true;
    }) => Promise<LookupAddress[]>;
    request?: typeof httpsRequest;
}
/** Pin validated DNS answers at socket lookup. Never follow provider-result redirects.
 * Explicitly configured local ComfyUI uses its separate bounded transport.
 */
export declare function downloadPublicImage(value: string, options: DownloadOptions, deps?: DownloadDeps): Promise<{
    data: Uint8Array;
    contentType: string | undefined;
}>;
/** Stream a pinned public HTTPS file, such as a video result, without imposing the image helper's 30s total timeout. */
export declare function streamPublicFile(value: string, options: DownloadOptions, deps?: DownloadDeps): AsyncGenerator<Uint8Array>;
export {};
