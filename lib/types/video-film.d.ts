import type { Context } from '@deepseek-ai/cordis';
import { type JoinMp4Options } from './video-remux.js';
import type { VideoAsset, VideoHistoryAsset } from './shared.js';
import { type StoredVideo } from './video-store.js';
/** Join finished clips in the given order into one stored MP4 (keeping original audio unless muted). */
export declare function mergeVideos(ctx: Context, film: {
    id: string;
    title: string;
    reference?: VideoHistoryAsset['reference'];
    storyboard?: VideoHistoryAsset['storyboard'];
}, owner: string, clips: VideoAsset[], signal: AbortSignal, target?: {
    root: string;
    path: string;
}, options?: JoinMp4Options): Promise<StoredVideo>;
