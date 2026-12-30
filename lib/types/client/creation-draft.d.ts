import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
export declare function emptyHome(): {
    mode: "ai" | "product" | "image" | "video";
    scene: string;
    text: string;
    files: File[];
    style: null | {
        file: File;
        title: string;
    };
    use: string;
    point: string;
    ir: string;
    vr: string;
    seconds: number;
};
export type HomeDraft = ReturnType<typeof emptyHome>;
export type CanvasRequest = {
    image: true;
    prompt: string;
    size: string;
    refs: ImageAttachmentRef[];
} | {
    image: false;
    prompt: string;
    size: string;
    seconds: number;
    frames: {
        firstFrame?: ImageAttachmentRef;
        reference?: ImageAttachmentRef;
    };
};
interface Target {
    workspace: string | undefined;
    session: string | undefined;
    disabled: boolean;
    createDraft: (request: CanvasRequest) => void;
    toChat: (files: File[], prompt: string) => Promise<void>;
}
/** Only stage editable drafts. Neither endpoint here submits a model request. */
export declare function stageCreation(draft: HomeDraft, intent: {
    key: string;
    brief: string;
} | undefined, target: Target, upload: (files: File[]) => Promise<ImageAttachmentRef[]>): Promise<void>;
export {};
