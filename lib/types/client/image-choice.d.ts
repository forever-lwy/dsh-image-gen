import { type ReactNode } from 'react';
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
/** Try the original once when the thumbnail is missing. Never select an unreadable attachment. */
export declare function ImageChoice({ attachment, width, title, zh, disabled, className, choose, upload, children }: {
    attachment: ImageAttachmentRef;
    width: number;
    title: string;
    zh: boolean;
    disabled?: boolean;
    className?: string;
    choose(): void;
    upload(): void;
    children?: ReactNode;
}): import("react").JSX.Element;
