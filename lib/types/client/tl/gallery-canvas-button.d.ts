import { type FC } from 'react';
import { type UiLanguage } from '../locale-language.js';
import type { GalleryItem, GalleryVideo } from '../gallery-store.js';
/** Send one gallery image to the infinite canvas (live when open, queued otherwise). */
export declare const GalleryCanvasButton: FC<{
    item: GalleryItem;
    lang: UiLanguage;
    disabled?: boolean;
    className?: string;
    onToast(message: string): void;
}>;
/** Send one gallery video to the infinite canvas (live when open, queued otherwise). */
export declare const GalleryVideoCanvasButton: FC<{
    item: GalleryVideo;
    lang: UiLanguage;
    disabled?: boolean;
    className?: string;
    onToast(message: string): void;
}>;
