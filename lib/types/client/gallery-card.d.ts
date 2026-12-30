import { type MouseEvent } from 'react';
import { type GalleryItem, type GalleryVideo, type GalleryMedia } from './gallery-store.js';
import type { DictKey } from './gallery-i18n.js';
import type { UiLanguage } from './locale-language.js';
/** Stable dispatchers shared by every card, so memoized cards never re-render for selection changes. */
export interface GalleryCardActions {
    click: (item: GalleryMedia, index: number, event: MouseEvent) => void;
    toggleSelect: (item: GalleryMedia, index: number, event: MouseEvent) => void;
    requestDelete: (item: GalleryMedia) => void;
    preview: (item: GalleryItem, blob?: Blob) => void;
    toast: (message: string) => void;
}
export interface GalleryCardProps<T = GalleryItem> {
    lang: UiLanguage;
    item: T;
    index: number;
    isManageMode: boolean;
    isSelected: boolean;
    t: (key: DictKey, params?: Record<string, string>) => string;
    actions: GalleryCardActions;
}
export declare const GalleryCard: import("react").MemoExoticComponent<({ lang, item, index, isManageMode, isSelected, t, actions, }: GalleryCardProps) => import("react").JSX.Element>;
export declare function GalleryClipGroup({ clips, t, onOpen, isManageMode, isSelected, onSelect, onDelete }: {
    clips: GalleryVideo[];
    t: GalleryCardProps['t'];
    onOpen: () => void;
    isManageMode: boolean;
    isSelected: boolean;
    onSelect: (event: MouseEvent) => void;
    onDelete: () => void;
}): import("react").JSX.Element;
export declare const GalleryVideoCard: import("react").MemoExoticComponent<({ lang, item, index, isManageMode, isSelected, t, actions, originals, onOpen, position, }: GalleryCardProps<GalleryVideo> & {
    originals?: number;
    onOpen?: () => void;
    position?: number;
}) => import("react").JSX.Element>;
