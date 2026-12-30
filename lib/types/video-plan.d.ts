import { type VideoProvider, type VideoStudioInput, type VideoStudioTask } from './shared.js';
export interface VideoPlan {
    id: string;
    /** Stable chat event identity across saved versions. Older plans have no cardId. */
    cardId?: string;
    revision: number;
    model: string;
    /** Endpoint and credential slot captured when the plan was saved. */
    sourceEndpoint?: string;
    sourceKeyRef?: string;
    input: VideoStudioInput;
    task?: VideoStudioTask;
    /** Indexes of unchanged, already rendered shots in a revision. */
    reuse?: number[];
}
export interface DurationRange {
    min: number;
    max: number;
    step: number;
    known: boolean;
}
export declare const MAX_SHOTS = 32;
export declare function supportsVideoReference(provider?: VideoProvider, model?: string): boolean;
export declare function durationRange(provider?: VideoProvider, model?: string): DurationRange;
export declare function acceptsDuration(range: DurationRange, seconds: number): boolean;
/** Unknown models have a local input limit, not a declared list of supported lengths. */
export declare function clipDurations(range: DurationRange, current?: number): {
    presets: number[];
    options: number[];
    custom: number[];
};
export declare function splitDuration(range: DurationRange, total: number, count?: number): number[] | undefined;
export declare function shiftDuration(range: DurationRange, values: number[], index: number, delta: number, locked: boolean): number[] | undefined;
export declare function validateTimings(range: DurationRange, shots?: string[], times?: number[], seconds?: string): void;
export declare function inputError(input: VideoStudioInput, range: DurationRange): "prompt" | "ratio" | "shot" | "time" | undefined;
export declare function totalSeconds(input: VideoStudioInput): number;
/** The first frame that applies to one shot: its own slot, else the shared one. */
export declare function shotFrame(input: VideoStudioInput, i: number): import("@deepseek-ai/dsh-attachment").ImageAttachmentRef | undefined;
export declare function sameShot(before: VideoStudioInput, after: VideoStudioInput, i: number): boolean;
