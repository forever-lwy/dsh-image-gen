import type { VideoStudioInput } from './shared.js';
import type { DurationRange } from './video-plan.js';
export type VideoLintCode = 'dialogue' | 'short' | 'cut' | 'limit';
export interface VideoLintIssue {
    /** Zero-based shot index. Absent for an issue about the whole clip. */
    shot?: number;
    code: VideoLintCode;
    /** Estimated spoken seconds for `dialogue`. */
    spoken?: number;
    /** Seconds the shot has, or the model maximum for `limit`. */
    seconds?: number;
}
/** Advisory storyboard checks. It never blocks a generation. */
export declare function lintStoryboard(input: VideoStudioInput, range: DurationRange): VideoLintIssue[];
