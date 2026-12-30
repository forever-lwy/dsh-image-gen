export type FrameGrabCode = 'cross-origin' | 'load' | 'seek' | 'encode' | 'size';
export declare class FrameGrabFailure extends Error {
    readonly code: FrameGrabCode;
    constructor(code: FrameGrabCode);
}
/** Host image limit for a video frame. */
export declare const MAX_FRAME_BYTES: number;
export interface GrabbedFrame {
    blob: Blob;
    width: number;
    height: number;
}
/** Decode one frame of a same-origin video. Without `at`, the last decodable frame is taken. */
export declare function grabVideoFrame(url: string, at?: number): Promise<GrabbedFrame>;
