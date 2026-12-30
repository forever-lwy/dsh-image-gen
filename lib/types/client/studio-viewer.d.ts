import { type ReactNode } from 'react';
import { type UiLanguage } from './locale-language.js';
interface ViewerProps {
    lang: UiLanguage;
    video?: boolean;
    title?: string;
    provider?: string;
    model?: string;
    size?: string;
    prompt: string;
    warnings?: readonly string[];
    position?: number;
    total?: number;
    previous?: (() => void) | undefined;
    next?: (() => void) | undefined;
    close: () => void;
    actions?: ReactNode;
    children: ReactNode;
}
/** The caller owns media, loading and gallery navigation, including any nested confirmation dialog. */
export declare function StudioViewer({ lang, video, title, provider, model, size, prompt, warnings, position, total, previous, next, close, actions, children, }: ViewerProps): import("react").JSX.Element;
export {};
