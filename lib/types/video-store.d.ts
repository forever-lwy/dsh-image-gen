import type { Context } from '@deepseek-ai/cordis';
import type { FileAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { VideoAsset, VideoHistoryAsset } from './shared.js';
type VideoSource = {
    ref: FileAttachmentRef;
    savedTo?: string;
    sha256?: never;
} | {
    ref?: never;
    savedTo: string;
    sha256: string;
};
export type StoredVideo = VideoSource & {
    clipIds?: string[];
    reference?: VideoHistoryAsset['reference'];
    storyboard?: VideoHistoryAsset['storyboard'];
    owner: string;
    asset: VideoAsset;
    elapsed: number;
};
export declare function storeVideo(record: StoredVideo): Promise<void>;
export declare function readVideo(id: string): Promise<StoredVideo | undefined>;
export declare function videoHistory(owner: string): Promise<VideoHistoryAsset[]>;
/** Gallery metadata shared by browser profiles on this DSH process. */
export declare function videoGalleryHistory(): Promise<VideoHistoryAsset[]>;
/** Spool once so an unwritable workspace never requires a second upstream download. */
export declare function saveVideoBytes(ctx: Context, data: AsyncIterable<Uint8Array>, signal: AbortSignal, target?: {
    root: string;
    path: string;
}): Promise<{
    info: {
        bytes: number;
        width: number;
        height: number;
        seconds: number;
    };
    source: {
        savedTo: string;
        sha256: string;
        ref?: never;
    };
    warning?: never;
} | {
    info: {
        bytes: number;
        width: number;
        height: number;
        seconds: number;
    };
    source: {
        ref: FileAttachmentRef;
        savedTo?: never;
        sha256?: never;
    };
    warning: string | undefined;
}>;
export declare function readVideoForZip(ctx: Context, id: string): Promise<Buffer>;
export declare function checkVideoPath(path: string): void;
export declare function exportVideo(root: string, path: string, source: string, signal: AbortSignal): Promise<string>;
export declare function videoRange(header: string, size: number): [number, number] | undefined;
/** Only plugin-issued IDs are accepted. Never take file paths or upstream URLs from the client. */
export declare function serveVideo(ctx: Context, req: IncomingMessage, res: ServerResponse): Promise<void>;
export {};
