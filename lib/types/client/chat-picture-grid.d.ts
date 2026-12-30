import { type BatchFailure, type ImageResultPresentation } from './image-result-node.js';
export declare function pictureSlots(results: readonly ImageResultPresentation[], failures: readonly BatchFailure[]): ({
    failure: BatchFailure;
    position: number;
    result?: never;
    at?: never;
} | {
    result: ImageResultPresentation;
    at: number;
    position: number;
    failure?: never;
})[];
export declare function ChatGrid({ slots, current, select, zh, compact }: {
    slots: ReturnType<typeof pictureSlots>;
    current: number;
    select(i: number): void;
    zh: boolean;
    compact: boolean;
}): import("react").JSX.Element;
