import { type VideoAsset, type VideoHistoryAsset, type VideoStudioInput, type VideoStudioTask } from '../shared.js';
import { type GalleryVideo } from './gallery-store.js';
import type { PlanAction } from '../video-plans.js';
import { type VideoPlan } from '../video-plan.js';
export declare function planRequest(id: string, action: PlanAction): Promise<VideoPlan>;
export declare function usePlanStatus(id?: string, revision?: number): {
    plan: VideoPlan | undefined;
    error: string;
    reload: () => void;
};
export declare function running(task: VideoStudioTask): boolean;
/** Keep only process-persisted videos and clips referenced by a persisted film. */
export declare function visibleStudioVideos(items: readonly GalleryVideo[], studioIds: ReadonlySet<string>): GalleryVideo[];
export interface StudioEntry {
    id: string;
    prompt: string;
    createdAt: number;
    asset?: VideoHistoryAsset;
    parts?: VideoAsset[];
    task?: VideoStudioTask;
}
/** Reopen a finished asset with the parameters that are safe to reuse. */
export declare function videoInputFromAsset(asset: VideoHistoryAsset): VideoStudioInput;
/** A source may be shared by several cuts. Prefer the work the user opened. */
export declare function studioSelection(entries: StudioEntry[], selected: string, partId: string): {
    entry: StudioEntry | undefined;
    partIndex: number;
};
/** Keep one history slot while shots arrive and when the finished film replaces the job. */
export declare function studioEntries(items: GalleryVideo[], tasks: VideoStudioTask[]): StudioEntry[];
export declare function videoRequest<T>(query: string, init?: RequestInit): Promise<T>;
/** Both tabs can be opened directly, including after the submitting tab closed. */
export declare function useStudioVideos(zh: boolean, enabled?: boolean): {
    items: GalleryVideo[];
    tasks: VideoStudioTask[];
    channels: {
        id: string;
        provider: import("../shared.js").VideoProvider;
        channel?: string;
        label: string;
        model: string;
        configured: boolean;
        capabilities?: {
            frames: "none" | "first" | "first-last";
            reference: boolean;
        };
    }[] | undefined;
    defaultSource: string | undefined;
    error: string;
    reload: () => void;
};
