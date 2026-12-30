import { type VideoApi, type VideoApiOptions } from './video-api.js';
export declare function omniEndpoint(base: string): URL;
/**
 * Gemini Omni on the Interactions API. The request runs as a background
 * interaction: the create call returns an interaction ID at once and the video
 * is read from that interaction when it completes, so tracking can stop and
 * continue later without a new paid request. An endpoint that refuses
 * `background` falls back to one synchronous request that returns the MP4
 * inline, which only this process can follow.
 */
export declare function omniApi(options: VideoApiOptions & {
    signal: AbortSignal;
}): VideoApi;
