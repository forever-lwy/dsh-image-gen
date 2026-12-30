import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { VideoStudioState } from '../shared.js';
interface Insertion {
    start: number;
    end: number;
    draftRev: number;
}
export interface ChatInput {
    captureInsertion(): Insertion;
    insertText(text: string, at: Insertion): boolean;
    addAttachments(ids: readonly string[]): boolean;
    removeAttachment(id: string): void;
}
export interface DraftOwner {
    createDrafts(sessionId: string, files: readonly File[]): readonly {
        id: string;
    }[];
    releaseDraftAttachment?(id: string): void;
}
export interface ChatBindings {
    sessionId?: string | undefined;
    inputActions?: ChatInput | undefined;
    useInput?: (<T>(select: (state: {
        phase: string;
        draft: string;
        attachmentIds?: readonly string[];
    }) => T) => T) | undefined;
    draftOwner?: DraftOwner | undefined;
    openSettings?: (() => void) | undefined;
}
export declare function canStage(chat: ChatBindings, withImage?: boolean): boolean;
/**
 * Stage the displayed bytes in the session that owns the card. The host owns
 * attachment upload and the send action. Insert before any existing text so
 * selections and inline references are never replaced.
 */
export declare function stageDraft(chat: ChatBindings, text: string, files: readonly File[], hasText: boolean): boolean;
export type ChatChannel = VideoStudioState['channels'][number];
/** Only advertise image inputs the selected channel accepts, including custom relays. */
export declare function videoRole(channel: ChatChannel, image?: ImageAttachmentRef): "first" | "first-last" | "reference" | "text" | undefined;
export declare function videoBrief(channel: ChatChannel, role: ReturnType<typeof videoRole>, ratio: string, seconds: number, last: boolean, zh: boolean): string;
export {};
