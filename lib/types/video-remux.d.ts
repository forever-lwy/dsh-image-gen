import type { VideoAsset } from './shared.js';
export interface JoinMp4Options {
    /** Strip audio tracks during remux so noisy clips or mixed audio/silent clips join cleanly. */
    mute?: boolean;
}
export declare function joinMp4(clips: VideoAsset[], load: (id: string) => Promise<Buffer>, signal: AbortSignal, options?: JoinMp4Options): Promise<Buffer<ArrayBuffer>>;
