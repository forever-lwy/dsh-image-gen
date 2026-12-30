import { type DragEvent, type ClipboardEvent } from 'react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type MediaPicker } from './canvas-dialog.js';
import { type ModelChoice, type imageOutput } from './canvas-output.js';
import type { ImageGenerationOptions, ImageDraft } from './canvas-composer.js';
export declare function useReferenceInput(picker: MediaPicker, key: string, current: ImageAttachmentRef[], total: number, update: (images: ImageAttachmentRef[]) => void): {
    error: string;
    busy: boolean;
    add: (sources: (File | ImageAttachmentRef)[]) => Promise<void>;
    clearError: () => void;
    onDrop(e: DragEvent): void;
    onPaste(e: ClipboardEvent): void;
};
type Props = {
    picker: MediaPicker;
    choices: ModelChoice[];
    active: ModelChoice | undefined;
    base: ImageGenerationOptions | undefined;
    output: ReturnType<typeof imageOutput>;
    refs: number;
    seed: number | undefined;
    locked: boolean;
    promptReady: boolean;
    add(images: ImageAttachmentRef[]): Promise<void>;
    update(patch: ImageDraft): void;
    compare(options: ImageGenerationOptions[]): void;
};
export declare function ImageTools({ picker, choices, active, base, output, refs, seed, locked, promptReady, update, compare, add }: Props): import("react").JSX.Element;
export declare function InputImages({ images, update, zh, locked }: {
    images: ImageAttachmentRef[];
    update(images: ImageAttachmentRef[]): void;
    zh: boolean;
    locked: boolean;
}): import("react").JSX.Element;
export {};
