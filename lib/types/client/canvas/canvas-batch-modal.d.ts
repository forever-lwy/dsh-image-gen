/**
 * Explicit cost-confirmation modal shown before launching any batch image or
 * video generation run from the infinite canvas.
 */
import { type FC } from 'react';
import { type UiLanguage } from '../locale-language.js';
export interface BatchConfirmItem {
    id: string;
    title: string;
    subtitle: string;
    waveIndex?: number | undefined;
    kind?: 'image' | 'video' | undefined;
    reviewNote?: string | undefined;
}
export interface CanvasBatchConfirmModalProps {
    lang: UiLanguage;
    mode: 'images' | 'videos' | 'rework';
    items: readonly BatchConfirmItem[];
    waveCount: number;
    totalSeconds?: number | undefined;
    waitingCount?: number | undefined;
    skippedMissingPromptCount?: number | undefined;
    providerLabel: string;
    modelLabel: string;
    configured: boolean;
    /** Optional secondary video channel metadata when `mode === 'rework'` includes both images and videos. */
    videoProviderLabel?: string | undefined;
    videoModelLabel?: string | undefined;
    videoConfigured?: boolean | undefined;
    imageCount?: number | undefined;
    videoCount?: number | undefined;
    onOpenSettings?: (() => void) | undefined;
    onConfirm(): void;
    onCancel(): void;
}
export declare const CanvasBatchConfirmModal: FC<CanvasBatchConfirmModalProps>;
