import type { Context } from '@deepseek-ai/cordis';
import { type Config } from './config.js';
import { type VideoStudioInput, type VideoAsset, type VideoProvider, type VideoStudioTask } from './shared.js';
/** A finished upstream video is fetched again on its own, never generated again. */
export declare const VIDEO_DOWNLOAD: {
    idleMs: number;
    timeoutMs: number;
    attempts: number;
};
export interface VideoTask {
    reference?: VideoStudioInput['reference'];
    firstFrame?: VideoStudioInput['firstFrame'];
    lastFrame?: VideoStudioInput['lastFrame'];
    jobId?: string;
    quotaFailure?: PromiseWithResolvers<void>;
    clips?: VideoAsset[];
    shotCount?: number;
    shot?: {
        filmId: string;
        shotIndex: number;
        shotCount: number;
    };
    workspaceId?: string;
    provider?: VideoProvider;
    channel?: string;
    size?: string;
    id: string;
    owner: string;
    model: string;
    /** Captured source identity. It is never recomputed from mutable settings while a task runs. */
    sourceEndpoint?: string;
    sourceKeyRef?: string;
    /** Video plan that owns this task. */
    planId?: string;
    /** The provider accepted work that can still be finished without a new paid request. */
    resumable?: boolean;
    createdAt: number;
    finishedAt?: number;
    status: VideoStudioTask['status'];
    progress?: number;
    downloadedBytes?: number;
    error?: string;
    savedTo?: string;
    asset?: VideoAsset;
    warnings: string[];
    done?: Promise<unknown>;
    controller: AbortController;
}
export declare function snapshot(task: VideoTask): {
    asset?: VideoAsset;
    clips?: VideoAsset[];
    shot_count?: number;
    finished_shots?: number;
    saved_to?: string;
    resumable?: boolean;
    error?: string;
    downloaded_bytes?: number;
    progress?: number;
    task_id: string;
    status: "submitting" | "processing" | "downloading" | "completed" | "failed" | "timeout";
    model: string;
    warnings: string[];
    elapsed_seconds: number;
};
export declare function videoTarget(config: Config, id: string, root?: string, path?: string): {
    root: string;
    path: string;
} | undefined;
export declare function videoTasks<T extends VideoTask = VideoTask>(ctx: Context): Map<string, T>;
interface VideoInput {
    reference?: VideoStudioInput['reference'];
    firstFrame?: VideoStudioInput['firstFrame'];
    lastFrame?: VideoStudioInput['lastFrame'];
    shotFrames?: VideoStudioInput['shotFrames'];
    shotSeconds?: number[];
    reuse?: ReadonlyMap<number, VideoAsset>;
    workspaceId?: string;
    prompt: string;
    shots?: string[];
    provider?: VideoProvider;
    channel?: string;
    model?: string;
    seconds?: string;
    size?: string;
    /** Video plan that owns this work. */
    planId?: string;
    /** Persist a paid shot before another shot can be submitted. */
    persist?: () => Promise<void>;
}
export declare function prepareVideo(ctx: Context, config: Config, owner: string, args: VideoInput): Promise<{
    task: VideoTask;
    run: (progress: (line: string) => void, root?: string, path?: string) => {
        cancel: () => void;
        done: Promise<{
            status: "completed";
            result: string;
        } | {
            status: "failed" | "killed";
            detail: string;
        }>;
    };
}>;
/**
 * Finish a task the provider already accepted: poll and download its upstream
 * tasks, and join a film once every clip is stored. Nothing is submitted, so
 * this cannot charge again. The channel must still use the endpoint captured
 * at submission, so the key is never sent anywhere else. The channel's current
 * key is used, so a rotated key keeps working.
 * @param persist - called after each recovered shot, like {@link VideoInput.persist}.
 * @returns undefined when the task has nothing left that can be finished this way.
 */
export declare function resumeVideo(ctx: Context, config: Config, owner: string, id: string, persist?: () => Promise<void>): Promise<{
    task: VideoTask;
    run: (progress: (line: string) => void, root?: string, path?: string) => {
        cancel: () => void;
        done: Promise<{
            status: "completed";
            result: string;
        } | {
            status: "failed" | "killed";
            detail: string;
        }>;
    };
} | undefined>;
export declare function registerVideoTools(ctx: Context, current: () => Config, hasPlanner?: () => boolean): void;
export {};
