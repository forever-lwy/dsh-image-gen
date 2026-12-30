import { type StudioProviderProfile, type VideoStudioInput, type VideoStudioState } from '../../shared.js';
import type { CanvasImageSettings, CanvasVideoNodeData } from './canvas-types.js';
import type { ImageGenerationOptions, VideoDraft, imageModelChoices } from './canvas-composer.js';
export type ModelChoice = ReturnType<typeof imageModelChoices>[number];
export declare function imageOutput(profile: StudioProviderProfile | undefined, model: string, ratio: string, settings: CanvasImageSettings | undefined, refs: number, zh: boolean): {
    request: {
        seed?: number;
        output?: import("../../shared.js").GifOutputRequest;
        watermark?: "default" | "off" | "on";
        generationQuality?: string;
        resolution?: string;
    };
    issue: string;
    seedEnabled: boolean;
    gifEnabled: boolean;
    resolutions: import("../../shared.js").StudioOption[];
    resolution: string | undefined;
    generationQuality: string | undefined;
    watermark: import("../../shared.js").StudioWatermarkCapability;
    single: boolean;
};
export declare function compareOutput(choice: ModelChoice, base: ImageGenerationOptions, refs: number, zh: boolean): {
    options: ImageGenerationOptions;
    issue: string;
} | undefined;
type Channel = VideoStudioState['channels'][number];
export declare function clipInput(draft: VideoDraft, channel: Channel, prompt: string, size: string, seconds: string): VideoStudioInput;
export type FrameLinks = {
    firstFrame?: boolean;
    lastFrame?: boolean;
};
export declare function frameConflict(input: VideoStudioInput, links: FrameLinks): boolean;
export declare function videoIssue(input: VideoStudioInput, channel: Channel, zh: boolean, links?: FrameLinks): "" | "图片与画布连线冲突，请移除重复的图片或解除连线" | "Remove duplicate images or detach the linked frames" | "视频输入不支持 GIF，请改用 PNG、JPEG 或 WebP" | "Use PNG, JPEG or WebP for video inputs" | "尾帧需要支持首尾帧的单镜头和一张首帧图" | "A last frame requires one supported clip and a first frame" | "当前渠道不支持首帧，请更换渠道或移除图片" | "First frames are unsupported" | "参考图需使用支持的渠道，且不能同时设置首尾帧" | "Check reference support and remove frame inputs" | "请检查分镜首帧数量" | "Check shot frame count" | "请填写视频提示词，最多 8000 字" | "Enter a prompt of up to 8000 characters" | "请检查分镜描述、时长和比例" | "Check shot descriptions, timing and aspect ratio";
export declare function reusableShots(reuse: CanvasVideoNodeData['reuseDraft'], input: VideoStudioInput, model: string): number[];
export declare function draftFromInput(input: VideoStudioInput, model?: string): VideoDraft;
export {};
