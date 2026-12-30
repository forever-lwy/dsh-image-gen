import type { VideoProvider } from './shared.js';
import { type CustomVideoProtocol } from './custom-video-protocol.js';
/** How a model takes images besides plain text-to-video. */
export type VideoFrameSupport = 'none' | 'first' | 'first-last';
export interface VideoCapability {
    duration: {
        min: number;
        max: number;
        step: number;
    };
    frames: VideoFrameSupport;
    /** A soft reference image sent with the prompt. It is never an exact frame. */
    reference: boolean;
    /** Image media types this channel accepts for frames and references. */
    imageTypes: readonly string[];
}
export declare function videoCapability(provider?: VideoProvider, model?: string, customProtocol?: CustomVideoProtocol): VideoCapability | undefined;
export declare function supportsVideoReference(provider?: VideoProvider, model?: string, customProtocol?: CustomVideoProtocol): boolean;
export declare function supportsVideoFrames(provider?: VideoProvider, model?: string, customProtocol?: CustomVideoProtocol): boolean;
export interface FrameSelection {
    first?: boolean;
    last?: boolean;
    reference?: boolean;
    /** At least one shot carries its own first frame. */
    shotFrames?: boolean;
    shotCount?: number;
}
/** Why this combination of images cannot be sent, or undefined when it can. */
export declare function frameProblem(provider: VideoProvider | undefined, model: string, selection: FrameSelection, customProtocol?: CustomVideoProtocol): string | undefined;
