import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type VideoStudioInput } from '../shared.js';
import { type DurationRange } from '../video-plan.js';
import type { VideoLintIssue } from '../video-lint.js';
type Draft = VideoStudioInput;
export declare function repartition(input: Draft, times: number[], zh: boolean): Draft;
export declare function lintText(issue: VideoLintIssue, zh: boolean): string;
/** Per-shot first frames, owned by the studio so uploads and continuation stay there. */
export interface ShotFrames {
    supported: boolean;
    busy: boolean;
    frameOf(index: number): ImageAttachmentRef | undefined;
    upload(index: number): void;
    fromPrevious(index: number): void;
    canContinue(index: number): boolean;
    clear(index: number): void;
    stale(index: number): boolean;
}
export declare function ShotTimeline({ times, active, select, zh }: {
    times: number[];
    active?: number;
    select?: (i: number) => void;
    zh: boolean;
}): import("react").JSX.Element;
interface EditorProps {
    zh: boolean;
    input: Draft;
    range: DurationRange;
    update: (value: Draft) => void;
}
export declare function DurationPicker({ zh, range, input, update, custom, setCustom }: EditorProps & {
    custom: string | undefined;
    setCustom: (value: string | undefined) => void;
}): import("react").JSX.Element;
export declare function ShotBoard({ zh, range, input, update, reused, frames, issues }: EditorProps & {
    reused: number[];
    frames?: ShotFrames;
    issues?: VideoLintIssue[];
}): import("react").JSX.Element;
export {};
