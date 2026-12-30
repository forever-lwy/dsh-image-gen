import { type StudioProvider, type StudioProviderProfile, type VideoStudioState } from '../../shared.js';
import type { CanvasImageNodeData, CanvasVideoNodeData, CanvasImageSettings } from './canvas-types.js';
export interface ImageGenerationOptions {
    provider: StudioProvider;
    channel?: string | undefined;
    model: string;
    ratio: string;
    quality?: string | undefined;
    count: 1 | 2 | 4;
    imageSettings?: CanvasImageSettings | undefined;
    inputImages?: CanvasImageNodeData['inputImages'];
}
export type ImageDraft = Pick<CanvasImageNodeData, 'prompt' | 'ratio' | 'quality' | 'batchCount' | 'generationTarget' | 'generationModel' | 'imageSettings' | 'inputImages'>;
export type VideoDraft = Pick<CanvasVideoNodeData, 'prompt' | 'provider' | 'channel' | 'model' | 'size' | 'seconds' | 'story' | 'frames' | 'reuseDraft'>;
export declare function imageModelChoices(profiles: readonly StudioProviderProfile[], mode: 'edit' | 'generate'): {
    profile: StudioProviderProfile;
    target: string;
    model: string;
    label: string;
    preferred: boolean;
}[];
export declare function activeImageChoice(choices: ReturnType<typeof imageModelChoices>, data: ImageDraft & Pick<CanvasImageNodeData, 'provider' | 'model'>, defaultTarget: string): {
    profile: StudioProviderProfile;
    target: string;
    model: string;
    label: string;
    preferred: boolean;
} | undefined;
type Channel = VideoStudioState['channels'][number];
export declare function activeVideoChannel(channels: readonly Channel[] | undefined, defaultSource: string | undefined, draft: Pick<VideoDraft, 'provider' | 'channel'>): {
    id: string;
    provider: import("../../shared.js").VideoProvider;
    channel?: string;
    label: string;
    model: string;
    configured: boolean;
    capabilities?: {
        frames: "none" | "first" | "first-last";
        reference: boolean;
    };
} | undefined;
/** Keep valid custom durations from existing nodes, even outside the quick presets. */
export declare function videoParameters(channel: Channel | undefined, draft: Pick<VideoDraft, 'size' | 'seconds'>): {
    ratios: string[];
    custom: number[];
    durations: string[];
    size: string;
    seconds: string;
};
export {};
