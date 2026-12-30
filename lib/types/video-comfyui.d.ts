import { type ComfyUISize } from './comfyui-workflow.js';
import { type VideoApi, type VideoApiOptions } from './video-api.js';
export declare const COMFYUI_SECONDS_PLACEHOLDER = "{{seconds}}";
export declare function comfyVideoFrame(size?: string): ComfyUISize;
/** Run an imported API workflow that saves one MP4. */
export declare function comfyVideoApi(options: Omit<VideoApiOptions, 'key'> & {
    workflowJson: string;
}): VideoApi;
