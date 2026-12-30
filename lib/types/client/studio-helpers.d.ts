import { type FC } from 'react';
import type { ImageAttachmentRef, ImageMediaType } from '@deepseek-ai/dsh-attachment';
import { type StudioProviderProfile } from '../shared.js';
import { type UiLanguage } from './locale-language.js';
import type { FavoriteFolder, GalleryItem } from './gallery-store.js';
export declare const BatchCanvasItem: FC<{
    item: GalleryItem;
    index: number;
    badge?: string | undefined;
    isActive: boolean;
    isChecked: boolean;
    onSelect(): void;
}>;
export declare function hasSubscriptionRatioMismatch(item: GalleryItem): boolean;
export declare const FieldSelect: FC<{
    label: string;
    value: string;
    options: Array<{
        value: string;
        label: string;
    }>;
    onChange(value: string): void;
    disabled?: boolean;
    title?: string;
}>;
export declare function localizeRatioOptions(options: Array<{
    value: string;
    label: string;
}>, lang: UiLanguage): Array<{
    value: string;
    label: string;
}>;
export declare function localizeQualityOptions(options: Array<{
    value: string;
    label: string;
}>, lang: UiLanguage): Array<{
    value: string;
    label: string;
}>;
/** The host labels Studio providers in Chinese; channel names the user typed pass through. */
export declare function studioProfileLabel(profile: Pick<StudioProviderProfile, 'provider' | 'channel' | 'label'>, lang: UiLanguage): string;
export type ComfyUIStatusKey = 'comfyuiChecking' | 'comfyuiNoGenerateWorkflow' | 'comfyuiNoEditWorkflow' | 'comfyuiNotConnected';
/** 按探测状态与当前模式返回 ComfyUI 不可用时的文案键，避免图生图模式下误报“请切换到图生图”。 */
export declare function comfyUIStatusKey(pending: boolean, online: boolean | undefined, mode: 'generate' | 'edit'): ComfyUIStatusKey;
/** Re-localize the host's `standard · WxH` tier label; other tier labels are language-neutral. */
export declare function localizeResolutionOptions(options: Array<{
    value: string;
    label: string;
}>, lang: UiLanguage): Array<{
    value: string;
    label: string;
}>;
export interface RecentItemActions {
    select(item: GalleryItem): void;
    favorite(item: GalleryItem): void;
    toast(message: string): void;
}
export declare const RecentItem: import("react").MemoExoticComponent<({ item, active, mode, lang, actions }: {
    item: GalleryItem;
    active: boolean;
    mode: "select" | "favorite";
    lang: UiLanguage;
    actions: RecentItemActions;
}) => import("react").JSX.Element>;
export declare const FavoriteFolderBar: FC<{
    folders: FavoriteFolder[];
    active: string;
    onSelect(id: string): void;
    onDelete(id: string): void;
    deleteLabel: string;
}>;
export declare function useInView<T extends HTMLElement>(): [(node: T | null) => void, boolean];
export declare function useAttachmentImage(attachment: ImageAttachmentRef | undefined, shouldLoad?: boolean): {
    url: string | null;
    blob: Blob | null;
    loading: boolean;
};
export declare function fileToBase64(file: File): Promise<string>;
export declare function extension(mediaType: ImageMediaType): string;
export declare function messageOf(error: unknown): string;
