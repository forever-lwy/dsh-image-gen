import { type ProviderTransport } from './provider-transport.js';
import { type CustomVideoProtocol } from './custom-video-protocol.js';
export interface VideoImage {
    data: string;
    mediaType: string;
}
export interface VideoRequest {
    reference?: VideoImage;
    firstFrame?: VideoImage;
    lastFrame?: VideoImage;
    prompt: string;
    model: string;
    size?: string;
    seconds?: string;
    extra?: Record<string, unknown>;
}
export interface VideoState {
    status: 'queued' | 'processing' | 'completed';
    progress?: number;
    warnings: string[];
    url?: string;
}
/**
 * The provider reported that the task itself failed or was cancelled. Polling
 * it again cannot succeed, unlike a transport error or a tracking timeout.
 */
export declare class VideoTaskFailed extends Error {
}
export interface VideoApi {
    /**
     * Start one paid task. `ephemeral` marks an ID that only this process can
     * follow, so the task cannot be tracked again after tracking stops.
     */
    submit(input: VideoRequest, signal: AbortSignal): Promise<VideoState & {
        id: string;
        ephemeral?: boolean;
    }>;
    poll(id: string, signal: AbortSignal): Promise<VideoState>;
    download(id: string, signal: AbortSignal, url?: string): Promise<AsyncIterable<Uint8Array>>;
}
export interface VideoApiOptions {
    base: string;
    key: string;
    transport?: ProviderTransport | undefined;
    strictDownloads?: boolean | undefined;
}
export type Json = Record<string, unknown>;
export declare const MAX_VIDEO_BYTES: number;
/** Credential-bearing video requests may use HTTP only for an explicit local loopback service. */
export declare function assertSecureVideoEndpoint(value: string, credentialBearing?: boolean): URL;
export declare function videoStatus(value: unknown): VideoState['status'] | 'failed' | undefined;
export declare function record(value: unknown): Json | undefined;
export declare function videoRatio(size?: string): string | undefined;
/** True only when no connection was made, so sending the request again cannot create a second paid task. */
export declare function connectFailure(error: unknown): boolean;
/** A transport failure, rate limit or server error that a read-only request may retry. */
export declare function transientFailure(error: unknown): boolean;
/** Inline an image for a provider that takes one in the request body. */
export declare function imageDataUrl(image: VideoImage): string;
export declare function videoId(value: unknown): string;
declare function detail(value: Json): string;
export declare function videoHttp({ base, key, transport, strictDownloads }: VideoApiOptions): {
    base: string;
    clean: (text: unknown) => string;
    read: (response: Response, limit?: number) => Promise<Json>;
    send: (label: string, url: string, signal: AbortSignal, init?: {
        headers?: Record<string, string> | undefined;
        body?: unknown;
        redirect?: RequestRedirect;
    }) => Promise<Response>;
    detail: typeof detail;
    stream: (response: Response) => AsyncGenerator<Uint8Array<ArrayBuffer>, void, unknown>;
    json(label: string, url: string, signal: AbortSignal, init?: Parameters<(label: string, url: string, signal: AbortSignal, init?: {
        headers?: Record<string, string> | undefined;
        body?: unknown;
        redirect?: RequestRedirect;
    }) => Promise<Response>>[3], limit?: number): Promise<Json>;
    state(raw: unknown, error: unknown, url: unknown): VideoState;
    fetchUrl(value: string | undefined, signal: AbortSignal, headers?: Record<string, string>): Promise<AsyncGenerator<Uint8Array<ArrayBufferLike>, any, any>>;
};
export type VideoHttp = ReturnType<typeof videoHttp>;
export declare function openaiVideoApi(options: VideoApiOptions): VideoApi;
/** Async video adapter driven by a validated declarative {@link CustomVideoProtocol}. */
export declare function customVideoApi(options: VideoApiOptions & {
    protocol: CustomVideoProtocol;
}): VideoApi;
export {};
