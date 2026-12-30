import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ImageViewport, ViewerContext } from './image-lightbox.js';
import { useRef, useState, useLayoutEffect } from 'react';
import { ChevronLeft, ChevronRight, Clapperboard, Copy, ImageIcon, PanelRight, PanelRightClose, X } from 'lucide-react';
import { galleryT } from './gallery-i18n.js';
import { pickLocaleText } from './locale-language.js';
import { StudioToast, useStudioToast } from './studio-nav.js';
/** The caller owns media, loading and gallery navigation, including any nested confirmation dialog. */
export function StudioViewer({ lang, video, title, provider, model, size, prompt, warnings, position, total, previous, next, close, actions, children, }) {
    const [details, setDetails] = useState(true);
    const [notice, notify] = useStudioToast();
    const closeButton = useRef(null);
    const t = galleryT(lang);
    const label = title || (video ? t('videos') : t('images'));
    useLayoutEffect(() => {
        const original = document.activeElement;
        closeButton.current?.focus({ preventScroll: true });
        return () => {
            if (original instanceof HTMLElement && original.isConnected)
                original.focus({ preventScroll: true });
        };
    }, []);
    async function copyPrompt() {
        try {
            await navigator.clipboard.writeText(prompt);
            notify(t('copiedPrompt'));
        }
        catch {
            notify(t('copyFailed'));
        }
    }
    return (_jsxs("div", { className: 'dsh-ig-lightbox-backdrop ig-viewer' + (details ? ' with-details' : ''), role: "dialog", "aria-modal": "true", "aria-label": label, onClick: close, onKeyDown: (e) => {
            if (e.key !== 'Tab')
                return;
            const stops = e.currentTarget.querySelectorAll('button:not(:disabled),a[href],video[controls],[tabindex="0"]');
            const start = stops[0], end = stops[stops.length - 1];
            if (e.shiftKey && e.target === start) {
                e.preventDefault();
                end?.focus();
            }
            if (!e.shiftKey && e.target === end) {
                e.preventDefault();
                start?.focus();
            }
        }, children: [_jsxs("div", { className: "dsh-ig-lightbox-topbar", onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: "dsh-ig-lightbox-meta", children: [video ? _jsx(Clapperboard, { size: 18 }) : _jsx(ImageIcon, { size: 18 }), _jsx("span", { children: label }), !!total && !!position && (_jsxs("span", { "aria-live": "polite", className: "dsh-ig-lightbox-counter", children: [position, " / ", total] }))] }), _jsxs("button", { type: "button", className: "ig-viewer-toggle", "aria-expanded": details, onClick: () => setDetails((open) => !open), children: [details ? _jsx(PanelRightClose, { size: 17 }) : _jsx(PanelRight, { size: 17 }), pickLocaleText(lang, { zh: '详情', en: 'Details', fr: 'Détails', ru: 'Подробности' })] }), _jsx("button", { ref: closeButton, type: "button", className: "dsh-ig-lightbox-close-btn", "aria-label": t('close'), title: t('close'), onClick: close, children: _jsx(X, { size: 18 }) })] }), _jsxs("div", { className: "ig-viewer-stage", children: [(previous || next) && (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "dsh-ig-lightbox-nav-btn dsh-ig-lightbox-nav-prev", title: t('prevImage'), disabled: !previous, onClick: (e) => {
                                    e.stopPropagation();
                                    previous?.();
                                }, children: _jsx(ChevronLeft, { size: 24 }) }), _jsx("button", { type: "button", className: "dsh-ig-lightbox-nav-btn dsh-ig-lightbox-nav-next", title: t('nextImage'), disabled: !next, onClick: (e) => {
                                    e.stopPropagation();
                                    next?.();
                                }, children: _jsx(ChevronRight, { size: 24 }) })] })), video ? children : _jsx(ViewerContext.Provider, { value: { lang: lang === 'zh' ? 'zh' : 'en', onClose: close }, children: _jsx(ImageViewport, { children: children }, position ?? prompt) })] }), details && (_jsxs("aside", { className: "dsh-ig-lightbox-bottombar", onClick: (e) => e.stopPropagation(), children: [(provider || model || size) && (_jsxs("div", { className: "ig-viewer-meta", children: [provider && _jsx("span", { className: "dsh-ig-tag", children: provider }), model && _jsx("span", { className: "dsh-ig-tag dsh-ig-tag-model", children: model }), size && _jsx("span", { className: "dsh-ig-tag", children: size })] })), _jsxs("div", { className: "ig-viewer-label", children: [_jsx("h3", { children: pickLocaleText(lang, { zh: '提示词', en: 'Prompt', fr: 'Prompt', ru: 'Промпт' }) }), _jsxs("button", { type: "button", className: "dsh-ig-lightbox-btn", disabled: !prompt, title: t('copyPpt'), onClick: copyPrompt, children: [_jsx(Copy, { size: 14 }), _jsx("span", { children: lang === 'zh' ? '复制' : t('copyPpt') })] })] }), _jsxs("div", { className: "ig-viewer-copy", tabIndex: 0, children: [_jsx("div", { className: "dsh-ig-lightbox-prompt-text", children: prompt ||
                                    pickLocaleText(lang, {
                                        zh: '没有保存提示词',
                                        en: 'No prompt saved',
                                        fr: 'Aucun prompt',
                                        ru: 'Нет промпта',
                                    }) }), warnings?.map((warning, i) => (_jsx("div", { role: "note", className: "dsh-ig-lightbox-prompt-text", children: warning }, i)))] }, position), actions && _jsx("div", { className: "dsh-ig-lightbox-actions", children: actions })] })), notice && _jsx(StudioToast, { message: notice })] }));
}
//# sourceMappingURL=studio-viewer.js.map