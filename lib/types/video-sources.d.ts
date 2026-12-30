import type { Context } from '@deepseek-ai/cordis';
import type { Config } from './config.js';
import { type VideoProvider } from './shared.js';
import { type VideoApi } from './video-api.js';
import type { CustomVideoProtocol } from './custom-video-protocol.js';
export declare const VIDEO_TIMEOUT_MS = 600000;
/** One configured video source, shared by tools and the studio. */
export interface VideoSource {
    id: string;
    provider: VideoProvider;
    channel?: string;
    label: string;
    model: string;
    baseURL: string;
    keyRef?: string;
    /** Why this source cannot be submitted even though it is configured. */
    blocked?: string;
    ready: boolean;
    timeoutMs: number;
    extra: Record<string, unknown>;
    customProtocol?: CustomVideoProtocol;
    prompt(text: string, model: string): string;
    api(key: string, model: string, signal: AbortSignal): VideoApi;
}
export declare function videoSources(config: Config): VideoSource[];
/** Explicit tool arguments win. A removed pinned source must never charge another provider. */
export declare function selectVideoSource(config: Config, provider?: VideoProvider, channel?: string): VideoSource;
export declare function videoKey(ctx: Context, source: Pick<VideoSource, 'keyRef'>): Promise<string | undefined>;
