import { type FC } from 'react';
import { type UiLanguage } from '../locale-language.js';
import type { CanvasNode } from './canvas-types.js';
export type BlankNodeKind = 'image' | 'video' | 'note' | 'text' | 'prompt';
export type QuickAddAction = BlankNodeKind | 'video-from-image' | 'image-from-image' | 'tail-to-video' | 'tail-to-image' | 'image-from-style' | 'video-from-style';
export interface CanvasQuickAddMenuProps {
    lang: UiLanguage;
    sourceNode: CanvasNode | undefined;
    screenPos: {
        x: number;
        y: number;
    };
    container: HTMLElement;
    onPick(action: QuickAddAction): void;
    onClose(): void;
}
export declare const CanvasQuickAddMenu: FC<CanvasQuickAddMenuProps>;
