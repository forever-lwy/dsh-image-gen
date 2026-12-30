/**
 * Lightweight mask-painting overlay for one selected canvas ImageNode.
 * Actual network generation and pixel compositing run inside
 * `canvas-mask-jobs.ts`, so submitting closes this modal immediately and
 * lets the user keep working while a placeholder node completes in place.
 */
import { type FC } from 'react';
import { type UiLanguage } from '../locale-language.js';
import type { MaskEditKind } from './canvas-mask-jobs.js';
import type { CanvasEraseTarget, CanvasImageNode, CanvasStroke } from './canvas-types.js';
export { canvasNodeCommitBlocker, loadEditedImageFromBlob, parseCanvasUploadPayload, parseStudioGeneratePayload, waitWithAbort, type MaskEditKind, } from './canvas-mask-jobs.js';
export interface CanvasEraseOverlayProps {
    node: CanvasImageNode;
    kind: MaskEditKind;
    lang: UiLanguage;
    editTarget?: CanvasEraseTarget | undefined;
    onSubmitJob(payload: {
        kind: MaskEditKind;
        strokes: CanvasStroke[];
        instruction: string;
        label: string;
    }): void;
    onClose(): void;
}
export declare const CanvasEraseOverlay: FC<CanvasEraseOverlayProps>;
