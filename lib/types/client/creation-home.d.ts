import { type HomeDraft, type CanvasRequest } from './creation-draft.js';
import type { GalleryItem } from './gallery-store.js';
import type { GalleryViewTabProps } from './gallery-view.js';
import type { Dispatch, SetStateAction } from 'react';
export type CanvasHandoff = CanvasRequest & {
    owner: string | undefined;
    taken?: boolean;
    complete: () => void;
};
export interface SessionHandoff {
    session: string;
    current: () => boolean;
    deliver: NonNullable<GalleryViewTabProps['onUseCharacterRecipeToSession']>;
    files: File[];
    prompt: string;
    done: () => void;
    taken?: boolean;
}
export interface HomeBridge {
    draft: HomeDraft;
    setDraft: Dispatch<SetStateAction<HomeDraft>>;
    items: GalleryItem[];
    session: string | undefined;
    title: string;
    workspace: string | undefined;
    disabled: boolean;
    createDraft: (job: CanvasRequest) => void;
    toChat: (files: File[], prompt: string) => Promise<void>;
}
export declare const StudioDraft: import("react").Context<SessionHandoff | null>;
export declare const CanvasDraftContext: import("react").Context<CanvasHandoff | null>;
export declare function useCanvasDraft(ready: boolean, place: (job: CanvasRequest) => void): void;
export declare function Transfer({ inputActions, value, phase, }: {
    inputActions: GalleryViewTabProps['inputActions'];
    value: string;
    phase: string;
}): import("react").JSX.Element | null;
export declare function Creation({ home, intent, paris, pending, }: {
    home: HomeBridge;
    intent: {
        mode: string;
        key: string;
        hint: string;
        brief: string;
    } | undefined;
    paris?: () => void;
    pending: boolean;
}): import("react").JSX.Element;
