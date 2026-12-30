import { type ReactNode } from 'react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { UiLanguage } from '../locale-language.js';
import type { CanvasImageNode } from './canvas-types.js';
export interface MediaPicker {
    lang: UiLanguage;
    canvasImages: readonly CanvasImageNode[];
    resolveImage(source: CanvasImageNode | File): Promise<ImageAttachmentRef>;
}
export declare function CanvasDialog({ label, onClose, children, variant, lang }: {
    label: string;
    onClose(): void;
    children: ReactNode;
    variant: string;
    lang: UiLanguage;
}): import("react").JSX.Element;
export declare function PickImage({ picker, onPick, close }: {
    picker: MediaPicker;
    onPick(ref: ImageAttachmentRef): void;
    close(): void;
}): import("react").JSX.Element;
