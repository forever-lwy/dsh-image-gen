import { type VideoStudioInput, type VideoStudioState } from '../../shared.js';
import type { VideoDraft } from './canvas-composer.js';
import { type FrameLinks } from './canvas-output.js';
import { type MediaPicker } from './canvas-dialog.js';
type Props = {
    picker: MediaPicker;
    input: VideoStudioInput;
    channel: VideoStudioState['channels'][number];
    reuse: VideoDraft['reuseDraft'];
    planId: string | undefined;
    initialBoard: boolean;
    linked: FrameLinks;
    apply(draft: VideoDraft): void;
    close(): void;
};
export declare function CanvasStoryboard({ picker, input, channel, planId, reuse, initialBoard, linked, apply, close }: Props): import("react").JSX.Element;
export {};
