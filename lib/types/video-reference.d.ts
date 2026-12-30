import type { Context } from '@deepseek-ai/cordis';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { VideoProvider, VideoStudioInput } from './shared.js';
import type { VideoImage } from './video-api.js';
import type { CustomVideoProtocol } from './custom-video-protocol.js';
type FrameInput = {
    reference?: VideoStudioInput['reference'];
    firstFrame?: VideoStudioInput['firstFrame'];
    lastFrame?: VideoStudioInput['lastFrame'];
    shotFrames?: VideoStudioInput['shotFrames'];
    shots?: VideoStudioInput['shots'];
};
/** Canonicalize host references before saving. Never accept a file path, URL or inline image. */
export declare function videoReference(value: unknown, provider: VideoProvider, model: string, customProtocol?: CustomVideoProtocol): ImageAttachmentRef;
/** Canonicalize every image of one request, or throw before anything is sent. */
export declare function checkVideoFrames(input: FrameInput, provider: VideoProvider, model: string, customProtocol?: CustomVideoProtocol): void;
/** Resolve once before scheduling any billable requests, including multi-shot jobs. */
export declare function readVideoReference(ctx: Context, value: unknown, provider: VideoProvider, model: string, customProtocol?: CustomVideoProtocol): Promise<VideoImage>;
export interface VideoImages {
    reference?: VideoImage;
    firstFrame?: VideoImage;
    lastFrame?: VideoImage;
    /** Parallel to `shots`. A shot without its own frame uses the shared first frame. */
    shotFrames: (VideoImage | undefined)[];
}
/** Read every image of one request, so no billable request starts before all of them are in hand. */
export declare function readVideoFrames(ctx: Context, input: FrameInput, provider: VideoProvider, model: string, customProtocol?: CustomVideoProtocol): Promise<VideoImages>;
export {};
