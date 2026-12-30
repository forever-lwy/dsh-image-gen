/**
 * Module-scoped background runner for canvas mask erase and local redraw jobs.
 * Decouples network requests and pixel compositing from the modal lifecycle so
 * users can keep working on the canvas or switch tabs while a job runs.
 */
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { UiLanguage } from '../locale-language.js';
import { type RgbaImage } from '../mask-composite.js';
import type { CanvasEraseTarget, CanvasImageNode, CanvasStroke } from './canvas-types.js';
export type MaskEditKind = 'erase' | 'redraw';
export declare function parseStudioGeneratePayload(value: unknown): {
    attachment: ImageAttachmentRef;
} | {
    error: string;
} | null;
export declare function parseCanvasUploadPayload(value: unknown): {
    attachment: ImageAttachmentRef;
} | null;
/** Stop this caller waiting on cancellation while a shared attachment request continues. */
export declare function waitWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T>;
export declare function canvasNodeCommitBlocker(node: CanvasImageNode | undefined, expectedSourceKey: string): 'changed' | 'locked' | null;
/**
 * 校验渠道返回图与原图比例一致后，按原图精确像素尺寸重采样。
 * 原因：Gemini / 中转渠道常返回同比例但更高分辨率的结果（如 1024→2048），
 * 而 `matchBoundaryColor` 要求两图宽高完全一致，直接送入会导致合并失败。
 */
export declare function loadEditedImageFromBlob(blob: Blob, target: {
    width: number;
    height: number;
}, signal: AbortSignal): Promise<{
    ok: true;
    image: RgbaImage;
} | {
    ok: false;
    width: number;
    height: number;
}>;
export interface CanvasMaskJobRequest {
    jobId: string;
    sourceNodeId: string;
    derivedNodeId: string;
    sourceNode: CanvasImageNode;
    kind: MaskEditKind;
    strokes: readonly CanvasStroke[];
    instruction: string;
    label: string;
    lang: UiLanguage;
    editTarget: CanvasEraseTarget;
}
export type CanvasMaskJobEvent = {
    type: 'succeeded';
    jobId: string;
    derivedNodeId: string;
    sourceNodeId: string;
    galleryId: string;
    attachment: ImageAttachmentRef;
    src: string;
    name: string;
    label: string;
    workspaceId?: string | undefined;
} | {
    type: 'failed';
    jobId: string;
    derivedNodeId: string;
    error: string;
    workspaceId?: string | undefined;
} | {
    type: 'cancelled';
    jobId: string;
    derivedNodeId: string;
    workspaceId?: string | undefined;
};
type CanvasMaskJobListener = (event: CanvasMaskJobEvent) => boolean;
export declare function isMaskJobRunning(jobId: string): boolean;
export declare function subscribeCanvasMaskJobs(listener: CanvasMaskJobListener): () => void;
/** Cancel one running background erase/redraw job and remove its placeholder. */
export declare function cancelCanvasMaskJob(jobId: string): void;
/** Abort every running background mask job (used when clearing the canvas). */
export declare function cancelAllCanvasMaskJobs(): void;
/** Launch one erase/redraw job in the background; survives tab switches and unmounts. */
export declare function startCanvasMaskJob(req: CanvasMaskJobRequest): void;
export {};
