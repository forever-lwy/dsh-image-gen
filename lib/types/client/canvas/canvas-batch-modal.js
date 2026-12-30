import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Explicit cost-confirmation modal shown before launching any batch image or
 * video generation run from the infinite canvas.
 */
import { useEffect } from 'react';
import { AlertTriangle, Clapperboard, ImagePlus, Layers, Settings, Sparkles, X } from 'lucide-react';
import { pickLocaleText } from '../locale-language.js';
export const CanvasBatchConfirmModal = ({ lang, mode, items, waveCount, totalSeconds, waitingCount = 0, skippedMissingPromptCount = 0, providerLabel, modelLabel, configured, videoProviderLabel, videoModelLabel, videoConfigured, imageCount = 0, videoCount = 0, onOpenSettings, onConfirm, onCancel, }) => {
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === 'Escape')
                onCancel();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onCancel]);
    const isImages = mode === 'images';
    const isRework = mode === 'rework';
    const hasReworkImages = isRework && imageCount > 0;
    const hasReworkVideos = isRework && videoCount > 0;
    const effectiveConfigured = isRework
        ? (!hasReworkImages || configured) && (!hasReworkVideos || (videoConfigured ?? configured))
        : configured;
    const heading = isRework
        ? pickLocaleText(lang, {
            zh: `确认仅重跑已修改的 ${items.length} 个节点`,
            en: `Rerun ${items.length} AI-modified node${items.length === 1 ? '' : 's'}?`,
        })
        : isImages
            ? pickLocaleText(lang, {
                zh: `确认批量生成 ${items.length} 张首帧草稿`,
                en: `Generate ${items.length} draft keyframes?`,
            })
            : pickLocaleText(lang, {
                zh: `确认依次生成 ${items.length} 段视频镜头`,
                en: `Generate ${items.length} video shots sequentially?`,
            });
    const confirmText = isRework
        ? pickLocaleText(lang, {
            zh: `确认重跑 ${items.length} 个节点`,
            en: `Rerun ${items.length} node${items.length === 1 ? '' : 's'}`,
        })
        : isImages
            ? pickLocaleText(lang, {
                zh: `确认生成 ${items.length} 张首帧`,
                en: `Generate ${items.length} images`,
            })
            : pickLocaleText(lang, {
                zh: `确认生成 ${items.length} 段视频`,
                en: `Generate ${items.length} videos`,
            });
    return (_jsx("div", { className: "dsh-ig-rf-picker-backdrop nodrag nopan", onPointerDown: e => e.stopPropagation(), onClick: onCancel, children: _jsxs("div", { className: "dsh-ig-rf-picker-modal dsh-ig-rf-batch-modal", role: "dialog", "aria-modal": "true", "aria-label": heading, onClick: e => e.stopPropagation(), children: [_jsxs("div", { className: "dsh-ig-rf-picker-header", children: [_jsxs("div", { className: "dsh-ig-rf-batch-title", children: [isRework ? _jsx(Sparkles, { size: 16 }) : isImages ? _jsx(ImagePlus, { size: 16 }) : _jsx(Clapperboard, { size: 16 }), _jsx("strong", { children: heading })] }), _jsx("button", { type: "button", className: "dsh-ig-rf-batch-close", "aria-label": pickLocaleText(lang, { zh: '关闭', en: 'Close' }), onClick: onCancel, children: _jsx(X, { size: 15 }) })] }), _jsxs("div", { className: "dsh-ig-rf-batch-body", children: [_jsxs("div", { className: "dsh-ig-rf-batch-meta", children: [(!isRework || hasReworkImages) && (_jsxs("div", { children: [_jsx("span", { className: "dsh-ig-rf-batch-meta-label", children: isRework
                                                ? pickLocaleText(lang, { zh: '生图渠道', en: 'Image provider' })
                                                : pickLocaleText(lang, { zh: '当前渠道', en: 'Provider' }) }), _jsx("span", { className: "dsh-ig-rf-batch-meta-value", children: configured
                                                ? `${providerLabel}${modelLabel ? ` · ${modelLabel}` : ''}`
                                                : pickLocaleText(lang, { zh: '尚未配置可用渠道', en: 'No configured channel' }) })] })), hasReworkVideos && (_jsxs("div", { children: [_jsx("span", { className: "dsh-ig-rf-batch-meta-label", children: pickLocaleText(lang, { zh: '视频渠道', en: 'Video channel' }) }), _jsx("span", { className: "dsh-ig-rf-batch-meta-value", children: (videoConfigured ?? configured)
                                                ? `${videoProviderLabel ?? providerLabel}${(videoModelLabel ?? modelLabel) ? ` · ${videoModelLabel ?? modelLabel}` : ''}`
                                                : pickLocaleText(lang, { zh: '尚未配置可用渠道', en: 'No configured channel' }) })] })), _jsxs("div", { children: [_jsx("span", { className: "dsh-ig-rf-batch-meta-label", children: pickLocaleText(lang, { zh: '执行策略', en: 'Schedule' }) }), _jsx("span", { className: "dsh-ig-rf-batch-meta-value", children: isRework
                                                ? hasReworkImages && hasReworkVideos
                                                    ? pickLocaleText(lang, {
                                                        zh: `先重跑 ${imageCount} 张首帧（${waveCount} 轮），再依次重跑 ${videoCount} 段视频（约 ${totalSeconds ?? 0}s）`,
                                                        en: `${imageCount} image(s) first (${waveCount} wave${waveCount === 1 ? '' : 's'}), then ${videoCount} video(s) (~${totalSeconds ?? 0}s)`,
                                                    })
                                                    : hasReworkImages
                                                        ? pickLocaleText(lang, {
                                                            zh: `定向重跑 ${imageCount} 张首帧 · 旧版本自动保留`,
                                                            en: `Rerun ${imageCount} image(s) · previous versions kept`,
                                                        })
                                                        : pickLocaleText(lang, {
                                                            zh: `依次重跑 ${videoCount} 段视频（约 ${totalSeconds ?? 0}s）· 旧版本自动保留`,
                                                            en: `Rerun ${videoCount} video(s) (~${totalSeconds ?? 0}s) · previous versions kept`,
                                                        })
                                                : isImages
                                                    ? waveCount > 1
                                                        ? pickLocaleText(lang, {
                                                            zh: `按 ${waveCount} 轮依赖顺序执行（每轮最多 2 路并发）`,
                                                            en: `${waveCount} DAG waves (max 2 concurrent)`,
                                                        })
                                                        : pickLocaleText(lang, {
                                                            zh: '受控并发（最多 2 路）',
                                                            en: 'Max 2 concurrent',
                                                        })
                                                    : pickLocaleText(lang, {
                                                        zh: `串行生成 · 共约 ${totalSeconds ?? 0} 秒`,
                                                        en: `Sequential · ~${totalSeconds ?? 0}s total`,
                                                    }) })] })] }), !effectiveConfigured && (_jsxs("div", { className: "dsh-ig-rf-batch-warn is-error", children: [_jsx(AlertTriangle, { size: 14 }), _jsx("span", { children: isRework
                                        ? pickLocaleText(lang, { zh: '请先在插件设置中配置对应的图片 / 视频渠道后再重跑。', en: 'Configure the required image/video provider in plugin settings first.' })
                                        : isImages
                                            ? pickLocaleText(lang, { zh: '请先在插件设置中配置图片生成渠道后再批量运行。', en: 'Configure an image provider in plugin settings first.' })
                                            : pickLocaleText(lang, { zh: '请先在插件设置中配置视频生成渠道后再批量运行。', en: 'Configure a video channel in plugin settings first.' }) }), onOpenSettings !== undefined && (_jsxs("button", { type: "button", onClick: () => { onCancel(); onOpenSettings(); }, children: [_jsx(Settings, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '去配置', en: 'Settings' }) })] }))] })), isImages && waveCount > 1 && (_jsxs("div", { className: "dsh-ig-rf-batch-warn is-info", children: [_jsx(Layers, { size: 14 }), _jsx("span", { children: pickLocaleText(lang, {
                                        zh: `检测到参考链依赖，将分 ${waveCount} 轮依次生成，确保后续镜头复用刚生成的上游首帧。`,
                                        en: `Reference chain detected: running in ${waveCount} sequential waves so downstream shots inherit freshly generated frames.`,
                                    }) })] })), !isImages && waitingCount > 0 && (_jsxs("div", { className: "dsh-ig-rf-batch-warn", children: [_jsx(AlertTriangle, { size: 14 }), _jsx("span", { children: pickLocaleText(lang, {
                                        zh: `另有 ${waitingCount} 段视频依赖尚未生成的首/尾帧草稿，本次已自动跳过；请先批量生成首帧。`,
                                        en: `${waitingCount} video shot(s) depend on empty draft keyframes and were skipped. Generate keyframes first.`,
                                    }) })] })), skippedMissingPromptCount > 0 && (_jsxs("div", { className: "dsh-ig-rf-batch-warn", children: [_jsx(AlertTriangle, { size: 14 }), _jsx("span", { children: pickLocaleText(lang, {
                                        zh: `已跳过 ${skippedMissingPromptCount} 个缺少提示词的空白草稿。`,
                                        en: `Skipped ${skippedMissingPromptCount} blank draft(s) with no prompt.`,
                                    }) })] })), _jsx("div", { className: "dsh-ig-rf-batch-list", children: items.map((item, idx) => (_jsxs("div", { className: "dsh-ig-rf-batch-item", children: [_jsx("span", { className: "dsh-ig-rf-batch-item-idx", children: idx + 1 }), _jsxs("div", { className: "dsh-ig-rf-batch-item-text", children: [_jsxs("div", { className: "dsh-ig-rf-batch-item-head", children: [_jsx("strong", { children: item.title }), isRework && item.kind !== undefined && (_jsx("span", { className: `dsh-ig-rf-batch-wave-tag${item.kind === 'video' ? ' is-video' : ''}`, children: item.kind === 'video'
                                                            ? pickLocaleText(lang, { zh: '视频', en: 'Video' })
                                                            : pickLocaleText(lang, { zh: '首帧', en: 'Keyframe' }) })), (isImages || isRework) && waveCount > 1 && item.waveIndex !== undefined && (_jsx("span", { className: "dsh-ig-rf-batch-wave-tag", children: pickLocaleText(lang, { zh: `第 ${item.waveIndex + 1} 轮`, en: `Wave ${item.waveIndex + 1}` }) }))] }), item.reviewNote && (_jsx("span", { className: "dsh-ig-rf-batch-review-note", children: pickLocaleText(lang, { zh: `审片理由：${item.reviewNote}`, en: `Review: ${item.reviewNote}` }) })), _jsx("span", { className: "dsh-ig-rf-batch-item-sub", children: item.subtitle })] })] }, item.id))) }), _jsx("p", { className: "dsh-ig-rf-batch-note", children: pickLocaleText(lang, {
                                zh: '每次调用会按所选渠道计费；运行中随时可点顶部「停止剩余」阻止未开始的任务。',
                                en: 'Each item bills against your configured provider. You can stop remaining queued items at any time.',
                            }) })] }), _jsxs("div", { className: "dsh-ig-rf-picker-footer", children: [_jsx("button", { type: "button", className: "dsh-ig-rf-picker-cancel-btn", onClick: onCancel, children: pickLocaleText(lang, { zh: '取消', en: 'Cancel' }) }), _jsxs("button", { type: "button", className: "dsh-ig-rf-batch-confirm-btn", disabled: !effectiveConfigured || items.length === 0, onClick: onConfirm, children: [_jsx(Sparkles, { size: 13 }), _jsx("span", { children: confirmText })] })] })] }) }));
};
//# sourceMappingURL=canvas-batch-modal.js.map