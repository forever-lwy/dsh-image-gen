export interface VideoInfo {
    width: number;
    height: number;
    seconds: number;
}
export declare function videoInfo(path: string): Promise<VideoInfo>;
export declare function parameterWarnings(info: VideoInfo, size?: string, seconds?: string): string[];
