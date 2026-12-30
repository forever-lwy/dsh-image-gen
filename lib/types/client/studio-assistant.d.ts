import { type FC, type ReactNode, type Ref } from 'react';
import type { UiLanguage } from './locale-language.js';
interface ChatViewProps {
    renderSlot(name: 'conversation.session', props: {
        view: 'chat';
    }): ReactNode;
    useSession<T>(select: (state: {
        blank: boolean;
        running: boolean;
        promptAttempted: boolean;
        openState: string;
    }) => T): T;
    useConversation<T>(select: (state: {
        activeTargets: ReadonlySet<unknown>;
    }) => T): T;
    useInput<T>(select: (state: {
        phase: string;
        draft: string;
    }) => T): T;
    inputActions: NonNullable<import('./gallery-view.js').GalleryViewTabProps['inputActions']> & {
        captureInsertion(): unknown;
        insertText(text: string, position: unknown): boolean;
    };
}
export type RenderConversation = (name: 'conversation.content', props: {
    variant: 'embedded';
    phase: 'active';
    hero: false;
    onWorkspaceSelected(): Promise<void>;
}, options: {
    slots: {
        views: FC<ChatViewProps>;
    };
    fallback: ReactNode;
}) => ReactNode;
interface AssistantWorkspace {
    workspaceId?: string;
    sessionIds?: readonly string[];
}
/** Never let the gallery's last-known workspace or retained session stand in for an active conversation. */
export declare function assistantSession(selected: string | undefined, workspace: AssistantWorkspace | null | undefined): string | undefined;
/** Stable slot identity keeps the chat and the input's draft persistence mounted while typing. */
export declare function AssistantChatView({ renderSlot, useSession, useConversation, useInput, inputActions }: ChatViewProps): import("react").JSX.Element;
export declare function AssistantToggle({ lang, open, onToggle, panelId, buttonRef }: {
    lang: UiLanguage;
    open: boolean;
    onToggle(): void;
    panelId: string;
    buttonRef: Ref<HTMLButtonElement>;
}): import("react").JSX.Element;
interface AssistantProps {
    lang: UiLanguage;
    loading: boolean;
    panelId: string;
    sessionId: string | undefined;
    title: string | undefined;
    renderFactorySlot: RenderConversation;
    onClose(): void;
    onOpenFull(): void;
}
export declare function StudioAssistant({ lang, loading, panelId, sessionId, title, renderFactorySlot, onClose, onOpenFull }: AssistantProps): import("react").JSX.Element;
export {};
