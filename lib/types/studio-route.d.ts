/** Same-origin HTTP bridge used by the browser image workbench. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { type StudioConfigResponse, type StudioGenerateRequest, type StudioGenerateResponse } from './shared.js';
export interface StudioRouteDeps {
    /** Per-plugin, short-lived receipts. Store attachment metadata only, never input images. */
    canvasJobs?: Map<string, {
        pending: true;
    } | StudioGenerateResponse | {
        error: string;
    }>;
    describe(): Promise<StudioConfigResponse>;
    comfyUIOnline?(): Promise<boolean>;
    generate(input: StudioGenerateRequest, signal: AbortSignal): Promise<StudioGenerateResponse>;
    maxBodyBytes: number;
    timeoutMs?: number;
    /** Whether the selected channel asks for a GIF by itself, so a request without `output` still gets the GIF timeout. */
    channelSelectsGif?(input: StudioGenerateRequest): boolean;
    /** A channel that polls an async task (ModelScope, #140) and needs the long timeout. */
    channelPollsTask?(input: StudioGenerateRequest): boolean;
    /** A provider with its own generation budget (ComfyUI's configured timeout); undefined keeps the cloud rules. */
    providerTimeoutMs?(input: StudioGenerateRequest): number | undefined;
    /** Heartbeat cadence for the streaming generation response; tests shrink it. */
    heartbeatMs?: number;
}
/** Serve workbench capabilities and generation requests without exposing provider credentials. */
export declare function serveStudio(req: IncomingMessage, res: ServerResponse, deps: StudioRouteDeps): Promise<void>;
/** Strictly validate the small untrusted workbench wire contract. */
export declare function parseStudioGenerateRequest(value: unknown): StudioGenerateRequest;
export declare function sameOrigin(req: IncomingMessage): boolean;
export declare function readBody(req: IncomingMessage, maxBytes: number): Promise<string>;
export declare function json(res: ServerResponse, status: number, value: unknown): void;
export declare function jsonError(res: ServerResponse, status: number, message: string): void;
