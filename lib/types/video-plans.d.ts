import type { Context } from '@deepseek-ai/cordis';
import type { Config } from './config.js';
import { type VideoStudioInput, type VideoStudioTask } from './shared.js';
import { type VideoPlan } from './video-plan.js';
export declare const STUDIO_OWNER = "video-studio";
export interface PlanAction {
    /** `resume` finishes work the provider already accepted and never submits a request. */
    action: 'read' | 'save' | 'generate' | 'fork' | 'resume';
    original?: boolean;
    revision?: number;
    input?: VideoStudioInput;
    model?: string;
    redo?: number;
}
/** The UUID travels in the authenticated chat card. Only return versions owned by that card. */
export declare function createVideoPlans(ctx: Context, current: () => Config): {
    access: (id: string, request: PlanAction, owner?: string) => Promise<VideoPlan>;
    studioJobs: () => VideoStudioTask[];
};
export type VideoPlans = ReturnType<typeof createVideoPlans>;
export declare function registerPlanTool(ctx: Context, current: () => Config, plans: VideoPlans): void;
