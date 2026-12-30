import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Film, Copy, Download, FileText, Heart, Play, Trash2 } from 'lucide-react';
import { VideoThumbnail } from './video-view.js';
import { isVideo } from './gallery-store.js';
import { galleryThumbKey, getGalleryThumb, putGalleryThumb, toggleFavoriteGalleryItem, GALLERY_THUMB_WIDTH, } from './gallery-store.js';
import { useInView } from './studio-helpers.js';
import { thumbUrlFor, videoUrl } from '../shared.js';
import { fetchAttachmentBlob } from './image-cache.js';
import { copyImageBlob, createImageThumbnail, downloadBlobUrl } from './browser-image-utils.js';
import { startGalleryImageDrag } from './tl/gallery-image-transfer.js';
import { GalleryCanvasButton, GalleryVideoCanvasButton } from './tl/gallery-canvas-button.js';
import { fetchGalleryItemBlob, galleryDownloadName, shouldPrefetchOriginal } from './gallery-media.js';
import { formatCardMeta, formatRelativeTime } from './gallery-format.js';
import { GalleryGifTile } from './gif-gallery.js';
export const GalleryCard = memo(function GalleryCard({ lang, item, index, isManageMode, isSelected, t, actions, }) {
    const [setCardRef, inView] = useInView();
    const [url, setUrl] = useState();
    const [blob, setBlob] = useState();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState();
    const [thumbFailed, setThumbFailed] = useState(false);
    const [thumbAttempt, setThumbAttempt] = useState(0);
    const [hovered, setHovered] = useState(false);
    // The host renders a cached 320px variant, so tiles never fetch originals;
    // the in-page pipeline below only runs when that route is unavailable.
    const serverThumbUrl = thumbUrlFor(item.attachment);
    const displayUrl = url ?? (thumbFailed ? undefined : (thumbAttempt === 0 ? serverThumbUrl : serverThumbUrl + '&retry=1'));
    const originalRef = useRef(undefined);
    const ensureAttachment = useCallback(async () => {
        if (blob)
            return blob;
        const pending = originalRef.current ?? (originalRef.current = fetchAttachmentBlob(item.attachment));
        try {
            const original = await pending;
            setBlob(original);
            return original;
        }
        finally {
            originalRef.current = undefined;
        }
    }, [blob, item.attachment]);
    const ensureOriginal = useCallback(async () => {
        // Copy/download always want the raw bytes; drag prefetch keeps the smaller
        // attachment because a hover must not pull a multi-megabyte original.
        if (item.original !== undefined)
            return fetchGalleryItemBlob(item);
        return ensureAttachment();
    }, [ensureAttachment, item]);
    useEffect(() => {
        if (!inView || !thumbFailed)
            return;
        let active = true;
        let objectUrl;
        setUrl(undefined);
        setError(undefined);
        setLoading(true);
        const thumbnailKey = galleryThumbKey(item.attachment.attachmentId);
        void (async () => {
            try {
                const cached = await getGalleryThumb(thumbnailKey);
                if (!active)
                    return;
                if (cached) {
                    objectUrl = URL.createObjectURL(cached);
                    setUrl(objectUrl);
                    setLoading(false);
                    return;
                }
                const original = await fetchAttachmentBlob(item.attachment);
                if (!active)
                    return;
                const thumbnail = await createImageThumbnail(original, GALLERY_THUMB_WIDTH);
                if (!active)
                    return;
                if (thumbnail !== original)
                    void putGalleryThumb(thumbnailKey, thumbnail);
                objectUrl = URL.createObjectURL(thumbnail);
                setUrl(objectUrl);
                setLoading(false);
            }
            catch (err) {
                if (active) {
                    setError(err instanceof Error ? err.message : String(err));
                    setLoading(false);
                }
            }
        })();
        return () => {
            active = false;
            if (objectUrl)
                URL.revokeObjectURL(objectUrl);
        };
    }, [item.attachment.attachmentId, inView, thumbFailed]);
    const copyPrompt = async (e) => {
        e.stopPropagation();
        try {
            await navigator.clipboard.writeText(item.prompt);
            actions.toast(t('copiedPrompt'));
        }
        catch {
            actions.toast(t('copyFailed'));
        }
    };
    const copyImage = async (e) => {
        e.stopPropagation();
        try {
            const ok = await copyImageBlob(await ensureOriginal());
            actions.toast(ok ? t('copiedImage') : t('copyFailed'));
        }
        catch {
            actions.toast(t('copyFailed'));
        }
    };
    const downloadImage = async (e) => {
        e.stopPropagation();
        try {
            const blob = await ensureOriginal();
            const objectUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = objectUrl;
            a.download = galleryDownloadName(item, blob);
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(objectUrl);
        }
        catch {
            // Nothing to download when the attachment cannot be fetched.
        }
    };
    const toggleFavorite = async (e) => {
        e.stopPropagation();
        const nextStatus = await toggleFavoriteGalleryItem(item.id);
        actions.toast(nextStatus ? t('favoriteAdded') : t('favoriteRemoved'));
    };
    // Label for top badge: show model or fallback to provider
    const badgeLabel = item.model || item.provider;
    return (_jsxs("div", { ref: setCardRef, className: `dsh-ig-gallery-card ${isSelected ? 'is-selected' : ''} ${isManageMode ? 'is-manage-mode' : ''}`, onClick: (e) => actions.click(item, index, e), onPointerEnter: () => {
            setHovered(true);
            // Native drag-out needs a decoded blob at dragstart, which cannot
            // await; prefetch on hover, but keep large raw originals out of it.
            if (blob !== undefined)
                return;
            if (shouldPrefetchOriginal(item.original))
                void fetchGalleryItemBlob(item).then(setBlob).catch(() => undefined);
            else
                void ensureAttachment().catch(() => undefined);
        }, onPointerLeave: () => setHovered(false), children: [_jsxs("div", { className: "dsh-ig-gallery-card-media", children: [_jsx("button", { type: "button", className: `dsh-ig-card-checkbox ${isSelected ? 'is-checked' : ''}`, title: isSelected ? t('clearSelect') : t('manage'), onClick: (e) => actions.toggleSelect(item, index, e), children: isSelected && _jsx(Check, { size: 11, strokeWidth: 3 }) }), loading && displayUrl === undefined && _jsx("div", { className: "dsh-ig-gallery-card-loading", children: "..." }), error && _jsxs("div", { className: "dsh-ig-gallery-card-error", children: ["\u26A0\uFE0F ", error] }), displayUrl !== undefined && (_jsx("img", { className: "dsh-ig-gallery-card-img", src: displayUrl, alt: item.prompt, loading: "lazy", decoding: "async", onLoad: () => setLoading(false), onError: () => {
                            if (url !== undefined)
                                return;
                            if (thumbAttempt === 0)
                                setThumbAttempt(1);
                            else
                                setThumbFailed(true);
                        }, draggable: !isManageMode, onDragStart: event => {
                            if (isManageMode)
                                event.preventDefault();
                            else
                                startGalleryImageDrag(event, item, blob);
                        } })), _jsx(GalleryGifTile, { item: item, lang: lang, hovered: hovered }), _jsxs("div", { className: "dsh-ig-card-toolbar", children: [!isManageMode && _jsx(GalleryCanvasButton, { item: item, lang: lang, className: "dsh-ig-tool-btn", onToast: actions.toast }), _jsx("button", { type: "button", className: "dsh-ig-tool-btn", title: t('copyImg'), onClick: (e) => {
                                    void copyImage(e);
                                }, children: _jsx(Copy, { size: 13 }) }), _jsx("button", { type: "button", className: "dsh-ig-tool-btn", title: t('download'), onClick: (e) => {
                                    void downloadImage(e);
                                }, children: _jsx(Download, { size: 13 }) }), _jsx("button", { type: "button", className: "dsh-ig-tool-btn", title: t('copyPpt'), onClick: (e) => {
                                    void copyPrompt(e);
                                }, children: _jsx(FileText, { size: 13 }) }), _jsx("button", { type: "button", className: "dsh-ig-tool-btn dsh-ig-tool-btn-danger", title: t('delete'), onClick: (e) => {
                                    e.stopPropagation();
                                    actions.requestDelete(item);
                                }, children: _jsx(Trash2, { size: 13 }) })] })] }), _jsx(CardMeta, { item, actions, t })] }));
});
function CardMeta({ item, actions, t }) {
    const toggleFavorite = async (e) => {
        e.stopPropagation();
        const nextStatus = await toggleFavoriteGalleryItem(item.id, isVideo(item));
        actions.toast(nextStatus ? t('favoriteAdded') : t('favoriteRemoved'));
    };
    // Label for top badge: show model or fallback to provider
    const badgeLabel = item.model || (isVideo(item) ? 'MP4' : item.provider);
    return (_jsxs("div", { className: "dsh-ig-gallery-card-meta", children: [_jsx("div", { className: "dsh-ig-card-badge-row", children: _jsx("span", { className: "dsh-ig-card-badge", title: badgeLabel, children: badgeLabel }) }), _jsx("div", { className: "dsh-ig-gallery-card-prompt-line", title: item.prompt, children: item.prompt }), _jsxs("div", { className: "dsh-ig-card-footer-row", children: [_jsxs("span", { className: "dsh-ig-card-meta-text", children: [isVideo(item) ? item.width + ' × ' + item.height : formatCardMeta(item), " \u00B7 ", formatRelativeTime(item.createdAt, t)] }), _jsx("button", { type: "button", className: `dsh-ig-card-fav-btn ${item.isFavorite ? 'is-favorited' : ''}`, title: item.isFavorite ? t('favoriteRemoved') : t('favoriteAdded'), onClick: (e) => {
                            void toggleFavorite(e);
                        }, children: _jsx(Heart, { size: 15, fill: item.isFavorite ? 'currentColor' : 'none' }) })] })] }));
}
export function GalleryClipGroup({ clips, t, onOpen, isManageMode, isSelected, onSelect, onDelete }) {
    const first = clips[0];
    const seconds = Math.round(clips.reduce((sum, item) => sum + item.seconds, 0));
    return (_jsxs("div", { className: `dsh-ig-gallery-card dsh-ig-clip-group ${isSelected ? 'is-selected' : ''} ${isManageMode ? 'is-manage-mode' : ''}`, children: [_jsxs("button", { type: "button", className: "dsh-ig-clip-body", "aria-pressed": isManageMode ? isSelected : undefined, onClick: event => isManageMode || event.shiftKey ? onSelect(event) : onOpen(), children: [_jsxs("span", { className: "dsh-ig-gallery-card-media", children: [clips.slice(0, 3).map(clip => _jsx(VideoThumbnail, { asset: clip, pixels: 360 }, clip.id)), _jsxs("span", { className: "dsh-ig-video-open", children: [_jsx(Film, { size: 14 }), t('clipCount', { n: String(clips.length) })] })] }), _jsxs("span", { className: "dsh-ig-gallery-card-meta", children: [_jsxs("span", { className: "dsh-ig-card-badge", children: [t('clipGroup'), " \u00B7 ", Math.floor(seconds / 60), ":", String(seconds % 60).padStart(2, '0')] }), _jsx("span", { className: "dsh-ig-gallery-card-prompt-line", title: first.prompt, children: first.prompt }), _jsxs("span", { className: "dsh-ig-card-footer-row", children: [_jsx("span", { className: "dsh-ig-card-meta-text", children: formatRelativeTime(first.createdAt, t) }), _jsx("span", { className: "dsh-ig-open-clips", children: isManageMode
                                            ? t(isSelected ? 'clearGroup' : 'selectGroup')
                                            : _jsxs(_Fragment, { children: [t('openClips'), _jsx(ChevronRight, { size: 14 })] }) })] })] })] }), _jsx("button", { type: "button", className: `dsh-ig-card-checkbox ${isSelected ? 'is-checked' : ''}`, "aria-pressed": isSelected, title: t(isSelected ? 'clearGroup' : 'selectGroup'), onClick: onSelect, children: isSelected && _jsx(Check, { size: 11, strokeWidth: 3 }) }), !isManageMode && _jsx("div", { className: "dsh-ig-card-toolbar", children: _jsx("button", { type: "button", className: "dsh-ig-tool-btn dsh-ig-tool-btn-danger", title: t('removeGroup', { n: String(clips.length) }), onClick: onDelete, children: _jsx(Trash2, { size: 13 }) }) })] }));
}
export const GalleryVideoCard = memo(function GalleryVideoCard({ lang, item, index, isManageMode, isSelected, t, actions, originals, onOpen, position, }) {
    const [hovered, setHovered] = useState(false);
    const duration = Math.round(item.seconds);
    const src = videoUrl(item.id);
    return (_jsxs("div", { className: `dsh-ig-gallery-card dsh-ig-video-tile ${isSelected ? 'is-selected' : ''} ${isManageMode ? 'is-manage-mode' : ''}`, onClick: event => actions.click(item, index, event), onPointerEnter: event => {
            if (event.pointerType === 'mouse' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                setHovered(true);
        }, onPointerLeave: () => setHovered(false), children: [_jsxs("div", { className: "dsh-ig-gallery-card-media", children: [_jsx("button", { type: "button", className: `dsh-ig-card-checkbox ${isSelected ? 'is-checked' : ''}`, title: isSelected ? t('clearSelect') : t('manage'), onClick: e => actions.toggleSelect(item, index, e), children: isSelected && _jsx(Check, { size: 11, strokeWidth: 3 }) }), _jsx(VideoThumbnail, { asset: item, pixels: 480 }), hovered && !isManageMode && _jsx("video", { src: src, muted: true, playsInline: true, autoPlay: true, loop: true }), originals && !isManageMode && _jsxs("button", { type: "button", className: "dsh-ig-video-open dsh-ig-video-parts", onClick: event => { event.stopPropagation(); onOpen?.(); }, children: [_jsx(Film, { size: 13 }), t('originalCount', { n: String(originals) }), _jsx(ChevronRight, { size: 12 })] }), position && _jsx("span", { className: "dsh-ig-video-open dsh-ig-video-parts", children: String(position).padStart(2, '0') }), _jsxs("button", { type: "button", className: "dsh-ig-video-open", "aria-label": t('playVideo') + ' ' + item.prompt, children: [_jsx(Play, { size: 12, fill: "currentColor" }), Math.floor(duration / 60), ":", String(duration % 60).padStart(2, '0')] }), _jsxs("div", { className: "dsh-ig-card-toolbar", children: [!isManageMode && _jsx(GalleryVideoCanvasButton, { item: item, lang: lang, className: "dsh-ig-tool-btn", onToast: actions.toast }), _jsx("a", { className: "dsh-ig-tool-btn", title: t('downloadVideo'), href: src + '&download=1', download: true, onClick: e => e.stopPropagation(), children: _jsx(Download, { size: 13 }) }), _jsx("button", { type: "button", className: "dsh-ig-tool-btn", title: t('copyPpt'), onClick: async (e) => {
                                    e.stopPropagation();
                                    try {
                                        await navigator.clipboard.writeText(item.prompt);
                                        actions.toast(t('copiedPrompt'));
                                    }
                                    catch {
                                        actions.toast(t('copyFailed'));
                                    }
                                }, children: _jsx(FileText, { size: 13 }) }), _jsx("button", { type: "button", className: "dsh-ig-tool-btn dsh-ig-tool-btn-danger", title: t('delete'), onClick: e => { e.stopPropagation(); actions.requestDelete(item); }, children: _jsx(Trash2, { size: 13 }) })] })] }), _jsx(CardMeta, { item, actions, t })] }));
});
//# sourceMappingURL=gallery-card.js.map