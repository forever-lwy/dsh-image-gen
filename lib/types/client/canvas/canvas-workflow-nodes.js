import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { imageUrlFor as frameUrl } from '../../shared.js';
import { taskMessage } from './task-message.js';
/**
 * Media-first React Flow node components for the canvas video workflow:
 * - VideoNode: unified generation, progress, inline playback, version switching,
 *   stale indicator, and tail/current frame extraction.
 * - PromptNode: reusable amber style/character prompt card connectable downstream.
 */
import { memo, useContext, useEffect, useRef, useState } from 'react';
import { CanvasNodeToolbar } from './node-toolbar.js';
import { Handle, NodeResizer, Position } from '@xyflow/react';
import { AlertTriangle, Clapperboard, Download, ExternalLink, Frame, ImagePlus, LoaderCircle, Play, RotateCw, Scissors, Sparkles, Trash2, X, } from 'lucide-react';
import { videoUrl } from '../../shared.js';
import { fetchAttachmentBlob } from '../image-cache.js';
import { pickLocaleText } from '../locale-language.js';
import { GALLERY_IMAGE_MIME } from '../tl/gallery-image-transfer.js';
import { CanvasNodeActionsContext } from './canvas-nodes.js';
const VideoElapsedTimer = ({ startedAt }) => {
    const [elapsed, setElapsed] = useState(() => Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    useEffect(() => {
        const timer = window.setInterval(() => {
            setElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [startedAt]);
    const mins = Math.floor(elapsed / 60);
    const secs = String(elapsed % 60).padStart(2, '0');
    return _jsxs("span", { children: [mins, ":", secs] });
};
function videoStatusText(status, lang) {
    switch (status) {
        case 'submitting': return pickLocaleText(lang, { zh: '正在提交…', en: 'Submitting…' });
        case 'processing': return pickLocaleText(lang, { zh: '视频生成中', en: 'Generating video' });
        case 'downloading': return pickLocaleText(lang, { zh: '正在保存…', en: 'Saving video…' });
        case 'failed': return pickLocaleText(lang, { zh: '生成失败', en: 'Failed' });
        case 'timeout': return pickLocaleText(lang, { zh: '生成超时', en: 'Timed out' });
        case 'completed': return pickLocaleText(lang, { zh: '已完成', en: 'Completed' });
        default: return pickLocaleText(lang, { zh: '待生成', en: 'Draft' });
    }
}
export const VideoNodeComponent = memo(({ id, data, selected }) => {
    const { lang, singleSelectedId, onSwitchVideoVersion, onExtractVideoFrame, onResumeVideo, onOpenVideoInStudio, onDeleteNode, resolveVideoPreviewFrames, } = useContext(CanvasNodeActionsContext);
    const isRunning = data.status === 'submitting' || data.status === 'processing' || data.status === 'downloading';
    const isCompleted = data.status === 'completed' && data.asset !== undefined;
    const isFailed = data.status === 'failed' || data.status === 'timeout';
    const showActions = selected && singleSelectedId === id;
    const versions = data.versions ?? [];
    const activeVersionIndex = data.activeVersion ?? Math.max(0, versions.length - 1);
    const existingFrames = resolveVideoPreviewFrames(id);
    const frames = !existingFrames.firstSrc && data.frames?.firstFrame
        ? { ...existingFrames, firstSrc: frameUrl(data.frames.firstFrame) } : existingFrames;
    const specLabel = [data.size, data.seconds ? `${data.seconds}s` : ''].filter(Boolean).join(' · ');
    const [playing, setPlaying] = useState(false);
    const videoRef = useRef(null);
    const durationBadge = isCompleted && data.asset !== undefined
        ? `${Number(data.asset.seconds.toFixed(1))}s`
        : data.seconds ? `${data.seconds}s` : '';
    return (_jsxs("div", { className: `dsh-ig-rf-node dsh-ig-rf-video-node${selected ? ' is-selected' : ''}${data.stale ? ' is-stale' : ''}${data.agentRevision !== undefined ? ' is-agent-revised' : ''}`, children: [_jsx(NodeResizer, { isVisible: selected, minWidth: 200, minHeight: 140, keepAspectRatio: false, lineClassName: "dsh-ig-rf-resizer-line", handleClassName: "dsh-ig-rf-resizer-handle" }), _jsx(Handle, { type: "target", position: Position.Left, className: "dsh-ig-rf-handle" }), showActions && (_jsxs(CanvasNodeToolbar, { id: id, children: [isCompleted && data.asset !== undefined && (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", title: pickLocaleText(lang, { zh: '抽尾帧接下一镜', en: 'Extract tail frame & chain next shot' }), onClick: () => onExtractVideoFrame(id, 'tail', true), children: [_jsx(Scissors, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '抽尾帧接下一镜', en: 'Chain tail frame' }) })] }), _jsxs("button", { type: "button", title: pickLocaleText(lang, { zh: '抽当前帧为图片', en: 'Extract current frame' }), onClick: () => onExtractVideoFrame(id, 'current', false), children: [_jsx(Frame, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '抽当前帧', en: 'Grab frame' }) })] }), onOpenVideoInStudio !== undefined && (_jsx("button", { type: "button", title: pickLocaleText(lang, { zh: '发去视频工坊', en: 'Open in Video Studio' }), "aria-label": pickLocaleText(lang, { zh: '发去视频工坊', en: 'Open in Video Studio' }), onClick: () => onOpenVideoInStudio(data.asset), children: _jsx(ExternalLink, { size: 12 }) })), _jsx("a", { className: "dsh-ig-rf-action-link", href: `${videoUrl(data.asset.id)}&download=1`, download: `video-${data.asset.id}.mp4`, title: pickLocaleText(lang, { zh: '下载 MP4', en: 'Download MP4' }), "aria-label": pickLocaleText(lang, { zh: '下载 MP4', en: 'Download MP4' }), children: _jsx(Download, { size: 12 }) }), _jsx("span", { className: "dsh-ig-rf-actions-sep" })] })), _jsx("button", { type: "button", title: pickLocaleText(lang, { zh: '删除', en: 'Delete' }), "aria-label": pickLocaleText(lang, { zh: '删除', en: 'Delete' }), onClick: () => onDeleteNode(id), children: _jsx(Trash2, { size: 12 }) })] })), _jsxs("div", { className: "dsh-ig-rf-node-meta", children: [_jsxs("div", { className: "dsh-ig-rf-node-meta-left", children: [_jsx(Clapperboard, { size: 11 }), _jsx("span", { className: "dsh-ig-rf-node-title", title: data.title, children: data.title || pickLocaleText(lang, { zh: '视频镜头', en: 'Video shot' }) }), specLabel.length > 0 && _jsx("span", { className: "dsh-ig-rf-node-spec", children: specLabel })] }), _jsxs("div", { className: "dsh-ig-rf-node-meta-right nodrag nopan", onPointerDown: e => e.stopPropagation(), children: [data.agentRevision !== undefined && (_jsxs("span", { className: "dsh-ig-rf-revised-badge", title: data.agentRevision.note
                                    ? pickLocaleText(lang, {
                                        zh: `AI 审片已改写：${data.agentRevision.note}`,
                                        en: `Revised by AI review: ${data.agentRevision.note}`,
                                    })
                                    : pickLocaleText(lang, {
                                        zh: 'AI 审片已改写提示词，可点顶部确认条仅重跑已修改节点',
                                        en: 'Prompt revised by AI review; click the rework bar to rerun',
                                    }), children: [_jsx(Sparkles, { size: 10 }), _jsx("span", { children: pickLocaleText(lang, { zh: 'AI 已改写', en: 'AI revised' }) })] })), data.stale === true && data.agentRevision === undefined && (_jsxs("span", { className: "dsh-ig-rf-stale-badge", title: pickLocaleText(lang, { zh: '上游素材已更新，不会自动扣费；如需应用请在底部点击重新生成', en: 'Upstream changed; click Regenerate to apply' }), children: [_jsx("i", { className: "dsh-ig-rf-stale-dot", "aria-hidden": "true" }), _jsx("span", { children: pickLocaleText(lang, { zh: '上游已更新', en: 'Stale' }) })] })), versions.length > 1 && (_jsx("div", { className: "dsh-ig-rf-version-pills", children: versions.map((ver, idx) => (_jsxs("button", { type: "button", className: idx === activeVersionIndex ? 'is-active' : '', onClick: () => onSwitchVideoVersion(id, idx), children: ["v", idx + 1] }, `${ver.asset.id}-${idx}`))) }))] })] }), _jsx("div", { className: "dsh-ig-rf-video-stage", children: isRunning ? (_jsxs("div", { className: "dsh-ig-rf-video-progress", children: [frames.firstSrc !== undefined && (_jsx("img", { className: "dsh-ig-rf-video-backdrop", src: frames.firstSrc, alt: "", draggable: false })), _jsxs("div", { className: "dsh-ig-rf-video-progress-inner", children: [_jsx(LoaderCircle, { className: "dsh-ig-spin", size: 24 }), _jsxs("strong", { children: [videoStatusText(data.status, lang), data.progress !== undefined ? ` · ${data.progress}%` : ''] }), data.startedAt !== undefined && (_jsx("span", { className: "dsh-ig-rf-video-timer", children: _jsx(VideoElapsedTimer, { startedAt: data.startedAt }) })), data.progress !== undefined && (_jsx("div", { className: "dsh-ig-rf-progress-track", children: _jsx("div", { className: "dsh-ig-rf-progress-fill", style: { width: `${Math.min(100, Math.max(4, data.progress))}%` } }) }))] })] })) : isCompleted && data.asset !== undefined ? (_jsxs(_Fragment, { children: [_jsx("video", { ref: videoRef, "data-video-node-id": id, className: `dsh-ig-rf-video-el${playing ? ' nodrag nowheel' : ''}`, src: videoUrl(data.asset.id), controls: playing, playsInline: true, preload: "metadata", onPlay: () => setPlaying(true), onPause: () => setPlaying(false), onEnded: () => setPlaying(false) }, data.asset.id), !playing && (_jsxs("button", { type: "button", className: "dsh-ig-rf-video-play-pill nodrag nopan", onPointerDown: e => e.stopPropagation(), onClick: e => {
                                e.stopPropagation();
                                void videoRef.current?.play().catch(() => { });
                            }, children: [_jsx(Play, { size: 10, fill: "currentColor" }), _jsx("span", { children: durationBadge })] }))] })) : isFailed ? (_jsxs("div", { className: "dsh-ig-rf-video-error", children: [_jsx(AlertTriangle, { size: 20 }), _jsx("span", { className: "dsh-ig-rf-video-error-text", title: data.error ? taskMessage(data.error, lang === 'zh') : undefined, children: data.error ? taskMessage(data.error, lang === 'zh') : videoStatusText(data.status, lang) }), data.resumable === true && (_jsxs("button", { type: "button", className: "nodrag nopan", onPointerDown: e => e.stopPropagation(), onClick: () => onResumeVideo(id), children: [_jsx(RotateCw, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '继续完成（不重新生成）', en: 'Resume (free)' }) })] }))] })) : (_jsxs("div", { className: "dsh-ig-rf-video-idle", children: [(frames.firstSrc !== undefined || frames.lastSrc !== undefined) ? (_jsxs("div", { className: `dsh-ig-rf-video-frames-preview${frames.firstSrc && frames.lastSrc ? ' is-pair' : ''}`, children: [frames.firstSrc !== undefined && (_jsxs("div", { className: "dsh-ig-rf-video-frame-slot", children: [_jsx("img", { src: frames.firstSrc, alt: "", draggable: false }), _jsx("span", { children: pickLocaleText(lang, { zh: '首帧', en: 'First' }) })] })), frames.lastSrc !== undefined && (_jsxs("div", { className: "dsh-ig-rf-video-frame-slot", children: [_jsx("img", { src: frames.lastSrc, alt: "", draggable: false }), _jsx("span", { children: pickLocaleText(lang, { zh: '尾帧', en: 'Last' }) })] }))] })) : (_jsx("div", { className: "dsh-ig-rf-video-empty-icon", children: _jsx(Clapperboard, { size: 24 }) })), _jsx("div", { className: "dsh-ig-rf-video-idle-caption", children: data.prompt.trim().length > 0
                                ? data.prompt
                                : selected
                                    ? pickLocaleText(lang, { zh: '在底部输入框填写运镜并生成', en: 'Describe motion in bottom bar' })
                                    : pickLocaleText(lang, { zh: '选中后在底部输入框填写运镜并生成', en: 'Select and describe motion below' }) })] })) }), _jsx(Handle, { type: "source", position: Position.Right, className: "dsh-ig-rf-handle is-plus" })] }));
});
export const PromptNodeComponent = memo(({ id, data, selected }) => {
    const { lang, onUpdatePromptNode, onOpenPromptImagePicker, onClearPromptImage } = useContext(CanvasNodeActionsContext);
    const [editing, setEditing] = useState(false);
    const [resolvedImageSrc, setResolvedImageSrc] = useState(data.imageSrc ?? '');
    const [dragOver, setDragOver] = useState(false);
    useEffect(() => {
        if (data.imageSrc && data.imageSrc.length > 0) {
            setResolvedImageSrc(data.imageSrc);
            return;
        }
        if (data.attachment === undefined) {
            setResolvedImageSrc('');
            return;
        }
        let active = true;
        let objectUrl;
        void fetchAttachmentBlob(data.attachment).then(blob => {
            if (!active)
                return;
            objectUrl = URL.createObjectURL(blob);
            setResolvedImageSrc(objectUrl);
        }).catch(() => {
            if (active)
                setResolvedImageSrc('');
        });
        return () => {
            active = false;
            if (objectUrl !== undefined)
                URL.revokeObjectURL(objectUrl);
        };
    }, [data.attachment, data.imageSrc]);
    const placeholder = pickLocaleText(lang, {
        zh: '双击或选中后在底部输入角色/风格设定词…',
        en: 'Double-click or use bottom bar to edit character/style prompt…',
    });
    const openPicker = () => {
        onOpenPromptImagePicker(id);
    };
    return (_jsxs("div", { className: `dsh-ig-rf-node dsh-ig-rf-prompt-node${selected ? ' is-selected' : ''}${dragOver ? ' is-drag-over' : ''}`, onDoubleClick: e => { e.stopPropagation(); setEditing(true); }, onDragOver: e => {
            if (!e.dataTransfer.types.includes(GALLERY_IMAGE_MIME) && !e.dataTransfer.types.includes('Files'))
                return;
            e.preventDefault();
            setDragOver(true);
        }, onDragLeave: () => setDragOver(false), onDrop: () => { setDragOver(false); }, children: [_jsx(NodeResizer, { isVisible: selected, minWidth: 200, minHeight: 160, lineClassName: "dsh-ig-rf-resizer-line", handleClassName: "dsh-ig-rf-resizer-handle" }), _jsxs("div", { className: "dsh-ig-rf-node-meta", children: [_jsxs("div", { className: "dsh-ig-rf-node-meta-left", children: [_jsx(Sparkles, { size: 11 }), _jsx("span", { className: "dsh-ig-rf-node-title", title: data.title, children: data.title || pickLocaleText(lang, { zh: '角色 / 风格卡', en: 'Character / Style' }) })] }), resolvedImageSrc.length > 0 && (_jsx("div", { className: "dsh-ig-rf-node-meta-right", children: _jsx("span", { className: "dsh-ig-rf-prompt-badge", children: pickLocaleText(lang, { zh: '图+词', en: 'Ref+Text' }) }) }))] }), resolvedImageSrc.length > 0 ? (_jsxs("div", { className: "dsh-ig-rf-prompt-media", children: [_jsx("img", { src: resolvedImageSrc, alt: data.title || 'reference', draggable: false }), _jsxs("div", { className: "dsh-ig-rf-prompt-media-actions nodrag nopan", onPointerDown: e => e.stopPropagation(), children: [_jsx("button", { type: "button", title: pickLocaleText(lang, { zh: '更换参考图（素材库 / 画布 / 本地）', en: 'Replace image' }), onClick: openPicker, children: _jsx(ImagePlus, { size: 11 }) }), _jsx("button", { type: "button", title: pickLocaleText(lang, { zh: '移除参考图', en: 'Remove image' }), onClick: () => onClearPromptImage(id), children: _jsx(X, { size: 11 }) })] })] })) : (_jsxs("button", { type: "button", className: "dsh-ig-rf-prompt-upload nodrag nopan", onPointerDown: e => e.stopPropagation(), onClick: openPicker, children: [_jsx(ImagePlus, { size: 14 }), _jsx("span", { children: pickLocaleText(lang, { zh: '选择参考图', en: 'Choose image' }) })] })), editing ? (_jsx("textarea", { className: "dsh-ig-rf-prompt-textarea nodrag nowheel", value: data.prompt, placeholder: placeholder, autoFocus: true, onChange: e => onUpdatePromptNode(id, { prompt: e.target.value }), onBlur: () => setEditing(false), onKeyDown: e => {
                    e.stopPropagation();
                    if (e.key === 'Escape')
                        setEditing(false);
                } })) : (_jsx("div", { className: `dsh-ig-rf-prompt-body${data.prompt.trim().length === 0 ? ' is-empty' : ''}`, children: data.prompt.trim().length > 0 ? data.prompt : placeholder })), _jsx(Handle, { type: "source", position: Position.Right, className: "dsh-ig-rf-handle is-plus" })] }));
});
//# sourceMappingURL=canvas-workflow-nodes.js.map