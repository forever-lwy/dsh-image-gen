import { type VideoStudioTask } from '../../shared.js';
import type { UiLanguage } from '../locale-language.js';
import type { CanvasNode } from './canvas-types.js';
import type { ImageDraft, VideoDraft } from './canvas-composer.js';
type State = 'running' | 'failed' | 'completed';
type Row = {
    id: string;
    nodeId?: string | undefined;
    title: string;
    detail: string;
    time: number;
    state: State;
    progress?: number | undefined;
    error?: string | undefined;
    image?: ImageDraft | undefined;
    thumb?: string | undefined;
    video?: VideoDraft | undefined;
    task?: VideoStudioTask | undefined;
    resume?: boolean | undefined;
};
export declare function canvasTasks(nodes: readonly CanvasNode[], tasks: readonly VideoStudioTask[]): Row[];
interface Props {
    lang: UiLanguage;
    workspaceId: string | undefined;
    nodes: readonly CanvasNode[];
    locate(id: string): void;
    resume(id: string): void;
    image(draft: ImageDraft): void;
    video(draft: VideoDraft): void;
    close(): void;
}
export declare function CanvasTasks({ lang, workspaceId, nodes, locate, resume, image, video, close }: Props): import("react").JSX.Element;
export {};
