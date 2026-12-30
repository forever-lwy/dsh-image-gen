import { type ReactNode } from 'react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type ChatBindings } from './chat-draft.js';
import type { LocaleService } from './gallery-view.js';
export declare const ChatContext: import("react").Context<ChatBindings>;
export interface Picture {
    attachment: ImageAttachmentRef;
    position: number;
}
/** No auto-submit: even a paid retry is only a draft in the native composer. */
export declare function DraftButton({ zh, text, files, children, done, className, disabled, report }: {
    zh: boolean;
    text: string;
    files?: readonly File[];
    children: ReactNode;
    done?(): void;
    className?: string;
    disabled?: boolean;
    report?(message: string): void;
}): import("react").JSX.Element | null;
export declare function PictureActions({ zh, current, blob, pictures }: {
    zh: boolean;
    current: Picture;
    blob: Blob;
    pictures?: readonly Picture[] | undefined;
}): import("react").JSX.Element | null;
/** A native dialog stays above the host's clipped chat and sidebar scrollers. */
export declare function ChatLauncher(props: ChatBindings & {
    locale?: LocaleService;
}): import("react").JSX.Element | null;
export declare function ChatDialog({ title, close, children }: {
    title: string;
    close(): void;
    children: ReactNode;
}): import("react").JSX.Element;
