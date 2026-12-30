import { type NodeTypes } from '@xyflow/react';
import type { VideoAsset } from '../../shared.js';
import { type UiLanguage } from '../locale-language.js';
import { type ArrowEndpoints } from './canvas-arrow.js';
import type { CanvasEraseTarget, CanvasSectionColor } from './canvas-types.js';
import type { MaskEditKind } from './canvas-erase-overlay.js';
export interface CanvasSectionStats {
    memberCount: number;
    draftImageCount: number;
    readyVideoCount: number;
    completedVideoCount: number;
}
export interface CanvasNodeActions {
    lang: UiLanguage;
    editTarget?: CanvasEraseTarget | undefined;
    singleSelectedId: string | null;
    onStartMaskEdit(nodeId: string, kind: MaskEditKind): void;
    onCancelMaskJob(nodeId: string, jobId: string): void;
    onSendToVideo?: ((nodeId: string) => void) | undefined;
    onSendToStudioEdit?: ((nodeId: string) => void) | undefined;
    onCopyImage(nodeId: string): void;
    onDownloadImage(nodeId: string): void;
    onDeleteNode(nodeId: string): void;
    onUpdateNoteText(nodeId: string, text: string): void;
    onUpdateTextNode(nodeId: string, text: string): void;
    onBeginArrowEndpointDrag(): void;
    onUpdateArrowEndpoints(nodeId: string, endpoints: ArrowEndpoints): void;
    onEndArrowEndpointDrag(nodeId: string): void;
    onSwitchImageVersion(nodeId: string, index: number): void;
    onSwitchVideoVersion(nodeId: string, index: number): void;
    onExtractVideoFrame(nodeId: string, mode: 'tail' | 'current', chainNextVideo: boolean): void;
    onResumeVideo(nodeId: string): void;
    onOpenVideoInStudio?: ((asset: VideoAsset) => void) | undefined;
    onQuickCreateVideoFromImage(nodeId: string): void;
    onUpdatePromptNode(nodeId: string, patch: {
        title?: string | undefined;
        prompt?: string | undefined;
    }): void;
    onSetPromptImage(nodeId: string, file: File): void;
    onClearPromptImage(nodeId: string): void;
    onOpenPromptImagePicker(nodeId: string): void;
    onCreatePromptFromImage(nodeId: string): void;
    resolveVideoPreviewFrames(nodeId: string): {
        firstSrc?: string | undefined;
        lastSrc?: string | undefined;
    };
    getSectionStats(sectionId: string): CanvasSectionStats;
    onUpdateSectionNode(sectionId: string, patch: {
        title?: string | undefined;
        color?: CanvasSectionColor | undefined;
    }): void;
    onAutoLayoutSection(sectionId: string): void;
    onOpenSectionBatchModal(sectionId: string, mode: 'images' | 'videos'): void;
    onOpenSectionFilmModal(sectionId: string): void;
    onDissolveSection(sectionId: string): void;
}
export declare const CanvasNodeActionsContext: import("react").Context<CanvasNodeActions>;
export declare const CANVAS_NODE_TYPES: NodeTypes;
