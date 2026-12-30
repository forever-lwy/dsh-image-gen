import type { VideoProvider, VideoStudioInput } from './shared.js';
/** Providers keep finished tasks for days at most, so older records cannot be tracked any more. */
export declare const PENDING_VIDEO_TTL_MS: number;
interface PendingBase {
    /** Plugin task ID. The stored video keeps this ID. */
    id: string;
    owner: string;
    provider: VideoProvider;
    channel?: string;
    model: string;
    /** Destination captured at submission. Tracking never follows later settings changes. */
    endpoint: string;
    keyRef?: string;
    prompt: string;
    size?: string;
    seconds?: string;
    reference?: VideoStudioInput['reference'];
    firstFrame?: VideoStudioInput['firstFrame'];
    lastFrame?: VideoStudioInput['lastFrame'];
    workspaceId?: string;
    /** Workspace export decided at submission. */
    target?: {
        root: string;
        path: string;
    };
    /** Video plan that owns this work, when there is one. */
    planId?: string;
    createdAt: number;
}
/** One upstream task that is still running or was not downloaded. */
export interface PendingClip extends PendingBase {
    kind: 'clip';
    remoteId: string;
    shot?: {
        filmId: string;
        shotIndex: number;
        shotCount: number;
    };
}
/** A multi-shot film that is not merged yet. `done` maps a zero-based shot index to its stored clip ID. */
export interface PendingFilm extends PendingBase {
    kind: 'film';
    shots: string[];
    shotSeconds?: number[];
    done: Record<string, string>;
}
export type PendingVideo = PendingClip | PendingFilm;
/** The records needed to finish one task without submitting anything. */
export interface PendingWork {
    film?: PendingFilm;
    clips: PendingClip[];
}
/** Write or replace one record. */
export declare function savePending(record: PendingVideo): Promise<void>;
/** Forget one record. A missing record is not an error. */
export declare function removePending(id: string): Promise<void>;
/** Read one record. Expired and malformed records read as absent. */
export declare function readPending(id: string): Promise<PendingVideo | undefined>;
/** Every live record. */
export declare function listPending(): Promise<PendingVideo[]>;
/**
 * What can still be finished for one task without a new paid request: a
 * single clip whose upstream task is known, or a film that has upstream tasks
 * to track or only needs its finished clips joined.
 * @returns undefined when nothing can be finished or the task belongs to another owner.
 */
export declare function pendingWork(owner: string, id: string): Promise<PendingWork | undefined>;
export {};
