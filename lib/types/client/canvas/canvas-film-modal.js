import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Lightweight film assembly modal for combining 2+ completed video clips from
 * a canvas section (or manual multi-selection) via lossless server-side MP4 remux.
 *
 * Supports drag-and-drop & button reordering, excluding/restoring unwanted
 * clips, custom film title, and optional mute (removes noisy AI audio or lets
 * mixed silent/audio clips merge cleanly).
 */
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, Film, GripVertical, LoaderCircle, RotateCcw, Trash2, Volume2, VolumeX, X, } from 'lucide-react';
import { videoUrl } from '../../shared.js';
import { pickLocaleText } from '../locale-language.js';
function formatSeconds(node) {
    const assetSecs = node.data.asset?.seconds;
    if (typeof assetSecs === 'number' && Number.isFinite(assetSecs) && assetSecs > 0) {
        return assetSecs;
    }
    const parsed = Number(node.data.seconds);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}
export const CanvasFilmComposerModal = ({ lang, clips, defaultTitle, sectionTitle, resolveThumb, merging, error, onConfirm, onCancel, }) => {
    const [orderedIds, setOrderedIds] = useState(() => clips.map(c => c.id));
    const [removedIds, setRemovedIds] = useState([]);
    const [title, setTitle] = useState(defaultTitle);
    const [mute, setMute] = useState(false);
    const [draggingId, setDraggingId] = useState(null);
    const [dragOverId, setDragOverId] = useState(null);
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === 'Escape' && !merging)
                onCancel();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [merging, onCancel]);
    const clipById = useMemo(() => {
        const map = new Map();
        for (const clip of clips)
            map.set(clip.id, clip);
        return map;
    }, [clips]);
    const activeClips = useMemo(() => orderedIds.map(id => clipById.get(id)).filter((c) => c !== undefined), [clipById, orderedIds]);
    const removedClips = useMemo(() => removedIds.map(id => clipById.get(id)).filter((c) => c !== undefined), [clipById, removedIds]);
    const totalDuration = useMemo(() => activeClips.reduce((sum, clip) => sum + formatSeconds(clip), 0), [activeClips]);
    const moveClip = (fromIndex, toIndex) => {
        if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || toIndex >= orderedIds.length)
            return;
        setOrderedIds(prev => {
            const next = [...prev];
            const [moved] = next.splice(fromIndex, 1);
            if (moved === undefined)
                return prev;
            next.splice(toIndex, 0, moved);
            return next;
        });
    };
    const removeClip = (clipId) => {
        setOrderedIds(prev => prev.filter(id => id !== clipId));
        setRemovedIds(prev => (prev.includes(clipId) ? prev : [...prev, clipId]));
    };
    const restoreClip = (clipId) => {
        setRemovedIds(prev => prev.filter(id => id !== clipId));
        setOrderedIds(prev => (prev.includes(clipId) ? prev : [...prev, clipId]));
    };
    const handleDropOn = (targetId) => {
        if (draggingId === null || draggingId === targetId) {
            setDraggingId(null);
            setDragOverId(null);
            return;
        }
        const fromIndex = orderedIds.indexOf(draggingId);
        const toIndex = orderedIds.indexOf(targetId);
        moveClip(fromIndex, toIndex);
        setDraggingId(null);
        setDragOverId(null);
    };
    const canConfirm = activeClips.length >= 2 && !merging;
    const heading = sectionTitle
        ? pickLocaleText(lang, {
            zh: `合成「${sectionTitle}」成片`,
            en: `Assemble "${sectionTitle}" Film`,
        })
        : pickLocaleText(lang, {
            zh: '编排并合成成片 MP4',
            en: 'Assemble Film MP4',
        });
    return (_jsx("div", { className: "dsh-ig-rf-picker-backdrop nodrag nopan", onPointerDown: e => e.stopPropagation(), onClick: () => { if (!merging)
            onCancel(); }, children: _jsxs("div", { className: "dsh-ig-rf-picker-modal dsh-ig-rf-batch-modal dsh-ig-rf-film-modal", role: "dialog", "aria-modal": "true", "aria-label": heading, onClick: e => e.stopPropagation(), children: [_jsxs("div", { className: "dsh-ig-rf-picker-header", children: [_jsxs("div", { className: "dsh-ig-rf-batch-title", children: [_jsx(Film, { size: 16 }), _jsx("strong", { children: heading })] }), _jsx("button", { type: "button", className: "dsh-ig-rf-batch-close", disabled: merging, "aria-label": pickLocaleText(lang, { zh: '关闭', en: 'Close' }), onClick: onCancel, children: _jsx(X, { size: 15 }) })] }), _jsxs("div", { className: "dsh-ig-rf-batch-body", children: [_jsxs("div", { className: "dsh-ig-rf-film-controls", children: [_jsxs("label", { className: "dsh-ig-rf-film-field", children: [_jsx("span", { children: pickLocaleText(lang, { zh: '成片标题', en: 'Film title' }) }), _jsx("input", { type: "text", value: title, maxLength: 120, disabled: merging, placeholder: defaultTitle, onChange: e => setTitle(e.target.value) })] }), _jsxs("div", { className: "dsh-ig-rf-film-field", children: [_jsx("span", { children: pickLocaleText(lang, { zh: '音轨处理', en: 'Audio' }) }), _jsxs("div", { className: "dsh-ig-rf-film-audio-toggle", role: "group", "aria-label": pickLocaleText(lang, { zh: '音轨处理', en: 'Audio' }), children: [_jsxs("button", { type: "button", disabled: merging, className: !mute ? 'is-active' : '', onClick: () => setMute(false), children: [_jsx(Volume2, { size: 13 }), _jsx("span", { children: pickLocaleText(lang, { zh: '保留原声', en: 'Keep audio' }) })] }), _jsxs("button", { type: "button", disabled: merging, className: mute ? 'is-active' : '', onClick: () => setMute(true), children: [_jsx(VolumeX, { size: 13 }), _jsx("span", { children: pickLocaleText(lang, { zh: '静音输出', en: 'Mute' }) })] })] }), _jsx("small", { className: "dsh-ig-rf-film-audio-hint", children: mute
                                                ? pickLocaleText(lang, { zh: '将移除所有原声轨道（可去除杂音，或兼容有声/无声镜头混拼）', en: 'Strips audio tracks (removes noise and allows mixing silent & audio clips)' })
                                                : pickLocaleText(lang, { zh: '1 秒无损直拼并保留各镜原声；若混拼有声与无声镜头报错可切换为静音', en: 'Fast lossless remux keeping original audio; switch to Mute if audio tracks differ' }) })] })] }), error && (_jsxs("div", { className: "dsh-ig-rf-batch-warn is-error", role: "alert", children: [_jsx(AlertTriangle, { size: 14 }), _jsx("span", { children: error })] })), _jsxs("div", { className: "dsh-ig-rf-film-list-head", children: [_jsx("span", { children: pickLocaleText(lang, {
                                        zh: `镜头顺序（${activeClips.length} 段 · 共约 ${totalDuration.toFixed(1).replace(/\.0$/, '')}s）`,
                                        en: `Shot order (${activeClips.length} clips · ~${totalDuration.toFixed(1).replace(/\.0$/, '')}s)`,
                                    }) }), _jsx("small", { children: pickLocaleText(lang, { zh: '拖拽或点箭头调整顺序', en: 'Drag or use arrows to reorder' }) })] }), _jsx("div", { className: "dsh-ig-rf-batch-list dsh-ig-rf-film-list", children: activeClips.map((clip, index) => {
                                const thumb = resolveThumb(clip.id);
                                const secs = formatSeconds(clip);
                                const isDragging = draggingId === clip.id;
                                const isDragOver = dragOverId === clip.id && draggingId !== clip.id;
                                return (_jsxs("div", { draggable: !merging, className: `dsh-ig-rf-film-item${isDragging ? ' is-dragging' : ''}${isDragOver ? ' is-drag-over' : ''}`, onDragStart: e => {
                                        setDraggingId(clip.id);
                                        e.dataTransfer.effectAllowed = 'move';
                                        try {
                                            e.dataTransfer.setData('text/plain', clip.id);
                                        }
                                        catch { /* ignore */ }
                                    }, onDragOver: e => {
                                        e.preventDefault();
                                        e.dataTransfer.dropEffect = 'move';
                                        if (dragOverId !== clip.id)
                                            setDragOverId(clip.id);
                                    }, onDragLeave: () => {
                                        if (dragOverId === clip.id)
                                            setDragOverId(null);
                                    }, onDrop: e => {
                                        e.preventDefault();
                                        handleDropOn(clip.id);
                                    }, onDragEnd: () => {
                                        setDraggingId(null);
                                        setDragOverId(null);
                                    }, children: [_jsx("span", { className: "dsh-ig-rf-film-drag-handle", "aria-hidden": "true", children: _jsx(GripVertical, { size: 13 }) }), _jsx("span", { className: "dsh-ig-rf-batch-item-idx", children: index + 1 }), _jsx("div", { className: "dsh-ig-rf-film-thumb", children: thumb ? (_jsx("img", { src: thumb, alt: "", draggable: false })) : clip.data.asset ? (_jsx("video", { src: videoUrl(clip.data.asset.id), muted: true, playsInline: true, preload: "metadata" })) : null }), _jsxs("div", { className: "dsh-ig-rf-batch-item-text", children: [_jsxs("div", { className: "dsh-ig-rf-batch-item-head", children: [_jsx("strong", { children: clip.data.title || clip.id }), _jsxs("span", { className: "dsh-ig-rf-batch-wave-tag", children: [clip.data.size || '16:9', " \u00B7 ", Number(secs.toFixed(1)), "s"] })] }), clip.data.prompt && (_jsx("span", { className: "dsh-ig-rf-batch-item-sub", children: clip.data.prompt.slice(0, 72) }))] }), _jsxs("div", { className: "dsh-ig-rf-film-item-actions", children: [_jsx("button", { type: "button", disabled: merging || index === 0, title: pickLocaleText(lang, { zh: '上移', en: 'Move up' }), "aria-label": pickLocaleText(lang, { zh: '上移', en: 'Move up' }), onClick: () => moveClip(index, index - 1), children: _jsx(ArrowUp, { size: 12 }) }), _jsx("button", { type: "button", disabled: merging || index === activeClips.length - 1, title: pickLocaleText(lang, { zh: '下移', en: 'Move down' }), "aria-label": pickLocaleText(lang, { zh: '下移', en: 'Move down' }), onClick: () => moveClip(index, index + 1), children: _jsx(ArrowDown, { size: 12 }) }), _jsx("button", { type: "button", className: "is-danger", disabled: merging, title: pickLocaleText(lang, { zh: '剔除此镜头', en: 'Exclude clip' }), "aria-label": pickLocaleText(lang, { zh: '剔除此镜头', en: 'Exclude clip' }), onClick: () => removeClip(clip.id), children: _jsx(Trash2, { size: 12 }) })] })] }, clip.id));
                            }) }), activeClips.length < 2 && (_jsxs("div", { className: "dsh-ig-rf-batch-warn", children: [_jsx(AlertTriangle, { size: 14 }), _jsx("span", { children: pickLocaleText(lang, {
                                        zh: '至少需要保留 2 段视频才能合成成片。',
                                        en: 'Keep at least 2 clips to assemble a film.',
                                    }) })] })), removedClips.length > 0 && (_jsxs("div", { className: "dsh-ig-rf-film-removed", children: [_jsx("span", { className: "dsh-ig-rf-film-removed-label", children: pickLocaleText(lang, {
                                        zh: `已剔除 (${removedClips.length})：`,
                                        en: `Excluded (${removedClips.length}):`,
                                    }) }), _jsx("div", { className: "dsh-ig-rf-film-removed-chips", children: removedClips.map(clip => (_jsxs("button", { type: "button", disabled: merging, onClick: () => restoreClip(clip.id), children: [_jsx(RotateCcw, { size: 11 }), _jsx("span", { children: clip.data.title || clip.id })] }, clip.id))) })] }))] }), _jsxs("div", { className: "dsh-ig-rf-picker-footer", children: [_jsx("button", { type: "button", className: "dsh-ig-rf-picker-cancel-btn", disabled: merging, onClick: onCancel, children: pickLocaleText(lang, { zh: '取消', en: 'Cancel' }) }), _jsxs("button", { type: "button", className: "dsh-ig-rf-batch-confirm-btn", disabled: !canConfirm, onClick: () => {
                                const trimmed = title.trim();
                                onConfirm({
                                    clipNodeIds: activeClips.map(c => c.id),
                                    title: trimmed.length > 0 ? trimmed.slice(0, 120) : defaultTitle,
                                    mute,
                                });
                            }, children: [merging ? _jsx(LoaderCircle, { size: 13, className: "dsh-ig-spin" }) : _jsx(Film, { size: 13 }), _jsx("span", { children: merging
                                        ? pickLocaleText(lang, { zh: '正在无损合成…', en: 'Merging…' })
                                        : pickLocaleText(lang, {
                                            zh: `合成成片 (${activeClips.length}段)`,
                                            en: `Assemble film (${activeClips.length})`,
                                        }) })] })] })] }) }));
};
//# sourceMappingURL=canvas-film-modal.js.map