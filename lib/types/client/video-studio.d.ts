import type { UiLanguage } from './locale-language.js';
import { type VideoHistoryAsset, type VideoStudioInput } from '../shared.js';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type VideoPlan } from '../video-plan.js';
interface StudioProps {
    lang: UiLanguage;
    initialImage?: VideoStudioInput['reference'];
    initialFrames?: ImageAttachmentRef[] | undefined;
    initialPrompt?: string;
    initialSource?: {
        asset: VideoHistoryAsset;
        parentId?: string;
    };
    workspaceId?: string | undefined;
    initialPlan?: VideoPlan;
    onReturn?: ((plan?: VideoPlan) => void) | undefined;
    onSendFrameToCanvas?: ((attachment: ImageAttachmentRef, prompt: string) => void) | undefined;
}
export declare function VideoStudio({ lang, initialImage, initialFrames, initialPrompt, initialSource, workspaceId, initialPlan, onReturn, onSendFrameToCanvas }: StudioProps): import("react").JSX.Element;
export {};
