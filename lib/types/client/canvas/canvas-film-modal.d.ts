/**
 * Lightweight film assembly modal for combining 2+ completed video clips from
 * a canvas section (or manual multi-selection) via lossless server-side MP4 remux.
 *
 * Supports drag-and-drop & button reordering, excluding/restoring unwanted
 * clips, custom film title, and optional mute (removes noisy AI audio or lets
 * mixed silent/audio clips merge cleanly).
 */
import { type FC } from 'react';
import { type UiLanguage } from '../locale-language.js';
import type { CanvasVideoNode } from './canvas-types.js';
export interface FilmComposeSelection {
    clipNodeIds: string[];
    title: string;
    mute: boolean;
}
export interface CanvasFilmComposerModalProps {
    lang: UiLanguage;
    clips: readonly CanvasVideoNode[];
    defaultTitle: string;
    sectionTitle?: string | undefined;
    resolveThumb: (nodeId: string) => string | undefined;
    merging: boolean;
    error?: string | undefined;
    onConfirm(selection: FilmComposeSelection): void;
    onCancel(): void;
}
export declare const CanvasFilmComposerModal: FC<CanvasFilmComposerModalProps>;
