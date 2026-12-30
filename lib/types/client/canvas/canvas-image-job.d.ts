import { type StudioGenerateResponse } from '../../shared.js';
export declare function imageJobId(): string;
export declare function canvasImageResult(id: string, current: () => boolean, zh: boolean, body?: string): Promise<{
    error: string;
    payload?: never;
} | {
    payload: StudioGenerateResponse & {
        error?: string;
        pending?: boolean;
    };
    error?: never;
} | {
    payload: StudioGenerateResponse;
} | undefined>;
