import { type FC } from 'react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type VideoAsset } from '../shared.js';
import type { LocaleService } from './gallery-view.js';
export interface StudioReferenceItem {
    id: string;
    attachment?: ImageAttachmentRef;
    file?: File;
    previewUrl: string;
}
export interface StudioWorkspaceProps {
    workspaceId?: string | undefined;
    path?: string | undefined;
    title?: string | undefined;
    sessionIds?: readonly string[] | undefined;
}
/** Determine whether a studio error message is actionable in plugin settings (missing key, login, base URL, or workflow). */
export declare function isSettingsActionableError(message: string): boolean;
export declare const StudioView: FC<{
    locale?: LocaleService | undefined;
    /** Host credential-change notifier; re-reads provider sign-in state silently. */
    credentialEvents?: {
        listen(callback: () => void): () => void;
    } | undefined;
    workspace?: StudioWorkspaceProps | null | undefined;
    initialPrompt?: string | undefined;
    /** Reference image applied once on arrival (e.g. an inspiration card used as 图生图 input). */
    initialReference?: File | undefined;
    /** Ordered reference images applied once on arrival (e.g. a character recipe). */
    initialReferences?: File[] | undefined;
    /** Unique session key isolating dual-mounted surfaces (main tab vs sidebar). */
    sessionKey?: string | undefined;
    /**
     * Canvas surface rendered by this workbench instance: 'preview' (single-image
     * viewer, the default) or 'infinite' (the React Flow infinite canvas).
     */
    initialCanvasSurface?: 'preview' | 'infinite' | undefined;
    /**
     * Show the one-time hint banner above the infinite canvas. Only the
     * conversation-tab seat (no chat running beside the canvas) needs it - the
     * right-sidebar variant IS the full experience, so the hint would be noise.
     */
    showInfiniteCanvasHint?: boolean;
    onInitialPromptApplied?(): void;
    onInitialReferenceApplied?(): void;
    onInitialReferencesApplied?(): void;
    onOpenInspiration?(): void;
    onOpenSettings?: (() => void) | undefined;
    onSendToVideo?: ((attachment: ImageAttachmentRef) => void) | undefined;
    onSendFramesToVideo?: ((attachments: ImageAttachmentRef[]) => void) | undefined;
    onOpenVideoInStudio?: ((asset: VideoAsset) => void) | undefined;
    onSendToStudioEdit?: ((file: File) => void) | undefined;
}>;
