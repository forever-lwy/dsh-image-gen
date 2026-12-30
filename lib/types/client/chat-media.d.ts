import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { LocaleService } from './gallery-view.js';
import type { ToolCallBlock } from './image-ref.js';
import type { BatchFailure } from './image-result-node.js';
/** Track time on screen, never infer completed work or a percentage. */
export declare function Elapsed({ since }: {
    since?: number | undefined;
}): import("react").JSX.Element;
export declare function ImagePending({ block, locale, error, failures }: {
    block: ToolCallBlock;
    locale?: LocaleService | undefined;
    error?: string | undefined;
    failures?: readonly BatchFailure[];
}): import("react").JSX.Element;
export declare function VersionCompare({ original, url, version, zh }: {
    original: ImageAttachmentRef;
    url: string;
    version: number;
    zh: boolean;
}): import("react").JSX.Element;
