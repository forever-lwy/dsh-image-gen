/**
 * Compact in-app reference image picker for Character / Style cards (`PromptNode`).
 * Lets users pick directly from the plugin Gallery (with Favorites filter),
 * images already on the canvas (generated images, grabbed video frames, baked
 * sketches), or optionally upload a local file.
 */
import { type FC } from 'react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type UiLanguage } from '../locale-language.js';
import type { CanvasImageNode } from './canvas-types.js';
export interface CanvasImagePickerProps {
    lang: UiLanguage;
    canvasImages: readonly CanvasImageNode[];
    onPickAttachment(attachment: ImageAttachmentRef, previewSrc?: string): void;
    onPickCanvasImage(node: CanvasImageNode): void;
    onUploadFile(file: File): void;
    onClose(): void;
}
export declare const CanvasImagePicker: FC<CanvasImagePickerProps>;
