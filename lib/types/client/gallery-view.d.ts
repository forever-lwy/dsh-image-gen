/**
 * Native Workspace Gallery & Studio View Component for DSH `conversation.view` slot.
 * Fully i18n-reactive (Chinese & English) with modular tabs, multi-dimensional filters,
 * responsive image grid, and placeholder routes.
 */
import { type FC } from 'react';
import { type RenderConversation } from './studio-assistant.js';
import type { CanvasSessionSelection } from './tl/conversation-landings.js';
/** Host-provided locale service; `active` may be missing before the locale loads. */
export interface LocaleService {
    getSnapshot(): {
        active?: string;
    };
    subscribe(fn: () => void): () => void;
}
export type TabKey = 'gallery' | 'studio' | 'canvas' | 'inspiration' | 'favorites' | 'video-studio';
export type SortKey = 'newest' | 'oldest';
export declare function storedGalleryTab(key: string, fallback: TabKey): TabKey;
export interface GalleryViewTabProps {
    renderFactorySlot?: RenderConversation;
    /** Only provided on the standalone main panel. */
    onOpenFullConversation?: () => void;
    locale?: LocaleService | undefined;
    sessionId?: string;
    /** Standard session input actions supplied by DSH's conversation.view seat. */
    inputActions?: {
        setDraft(text: string): void;
        addAttachments(ids: readonly string[]): boolean;
        removeAttachment?(id: string): void;
    } | undefined;
    /** Switch the current conversation view back to the native chat view. */
    openView?: ((view: string, focus?: string) => void) | undefined;
    selection?: CanvasSessionSelection;
    useInput?: <T>(selector: (state: {
        draft: string;
        phase: string;
    }) => T) => T;
    useSession?: (selector: (state: any) => any) => any;
    useSessions?: (selector: (state: any) => any) => any;
    useWorkspaces?: (selector: (state: any) => any) => any;
    /** Host credential-change notifier; forwarded to the studio workbench. */
    credentialEvents?: {
        listen(callback: () => void): () => void;
    } | undefined;
    /**
     * Right-sidebar variant (DSH official `sidebar.right.pane.tab` seat). The
     * native conversation stays in the main area, so the composer must NOT be
     * hidden and the page-level CSS must not scope to the conversation column.
     */
    inSidebar?: boolean;
    /** Sub-tab opened first; the sidebar variant starts on the canvas tab. */
    defaultTab?: TabKey;
    /**
     * Sidebar tab visibility reader injected by DSH's `sidebar.right.pane.tab`
     * seat (absent on hosts that mount this view elsewhere, e.g. the main-area
     * conversation tab, where the hook is optional).
     */
    useTabInfo?: (() => {
        tab?: {
            visible?: boolean;
        };
    }) | undefined;
    /** Stage a character recipe in the current Conversation composer. */
    onUseCharacterRecipeToSession?: ((sessionId: string, files: File[], prompt: string, inputActions?: GalleryViewTabProps['inputActions'], openView?: GalleryViewTabProps['openView']) => Promise<void>) | undefined;
    /** Jump straight to this plugin's settings page in the Plugins manager. */
    onOpenSettings?: (() => void) | undefined;
}
export declare const GalleryViewTab: FC<GalleryViewTabProps>;
export { copyImageBlob } from './browser-image-utils.js';
