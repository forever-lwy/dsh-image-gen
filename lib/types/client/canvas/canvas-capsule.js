import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { FloatingFocusManager, FloatingPortal } from '@floating-ui/react';
import { useStudioPanel } from '../studio-panel.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, Check, Clapperboard, ListVideo, PanelsTopLeft, Image as ImageIcon, ImagePlus, LoaderCircle, Plus, RotateCw, Scissors, Settings2, Sparkles, X, } from 'lucide-react';
import { thumbUrlFor, } from '../../shared.js';
import { videoCapability } from '../../video-capabilities.js';
import { activeImageChoice, activeVideoChannel, imageModelChoices, videoParameters, } from './canvas-composer.js';
import { pickLocaleText } from '../locale-language.js';
import { studioProfileLabel } from '../studio-helpers.js';
import { composeEffectivePrompt, resolveUpstreamInputs, } from './canvas-video-workflow.js';
import { ImageTools, InputImages, useReferenceInput } from './canvas-image-tools.js';
import { CanvasStoryboard } from './canvas-storyboard.js';
import { clipInput, imageOutput, reusableShots, videoIssue } from './canvas-output.js';
const IMAGE_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4'];
function imageNodeThumb(node) {
    if (node.data.src.length > 0)
        return node.data.src;
    if (node.data.attachment !== undefined)
        return thumbUrlFor(node.data.attachment, 64);
    return undefined;
}
function promptNodeThumb(node) {
    if (node.data.imageSrc && node.data.imageSrc.length > 0)
        return node.data.imageSrc;
    if (node.data.attachment !== undefined)
        return thumbUrlFor(node.data.attachment, 64);
    return undefined;
}
const emptyInputs = resolveUpstreamInputs('', [], []);
function channelSupportsFrames(channel, slot) {
    if (channel === undefined)
        return false;
    if (channel.capabilities) {
        return slot === 'last' ? channel.capabilities.frames === 'first-last' : channel.capabilities.frames !== 'none';
    }
    const cap = videoCapability(channel.provider, channel.model);
    if (cap === undefined)
        return false;
    return slot === 'last' ? cap.frames === 'first-last' : cap.frames !== 'none';
}
const StylePickerTrigger = ({ lang, allPromptNodes, attachedIds, onToggle }) => {
    const { open, trigger, panel, context, root } = useStudioPanel('top-start');
    if (allPromptNodes.length === 0)
        return null;
    return (_jsxs("div", { className: "dsh-ig-rf-style-picker-wrap", children: [_jsxs("button", { type: "button", className: `dsh-ig-rf-chip-add${open ? ' is-open' : ''}`, ...trigger, children: [_jsx(Plus, { size: 10 }), _jsx("span", { children: pickLocaleText(lang, { zh: '角色/风格', en: 'Style' }) })] }), open && (_jsx(FloatingPortal, { root: root, children: _jsx(FloatingFocusManager, { context: context, modal: false, children: _jsxs("div", { ...panel, className: "dsh-ig-rf-style-popover", "aria-label": pickLocaleText(lang, { zh: '挂载角色 / 风格卡', en: 'Attach character / style' }), children: [_jsx("div", { className: "dsh-ig-rf-style-popover-title", children: pickLocaleText(lang, { zh: '挂载角色 / 风格卡', en: 'Attach character / style' }) }), allPromptNodes.map(p => {
                                const active = attachedIds.has(p.id);
                                const thumb = promptNodeThumb(p);
                                return (_jsxs("button", { type: "button", "aria-pressed": active, className: active ? 'is-active' : '', onClick: () => onToggle(p.id), children: [_jsx("span", { className: "dsh-ig-rf-style-popover-thumb", children: thumb !== undefined ? _jsx("img", { src: thumb, alt: "" }) : _jsx(Sparkles, { size: 12 }) }), _jsxs("span", { className: "dsh-ig-rf-style-popover-copy", children: [_jsx("strong", { children: p.data.title || pickLocaleText(lang, { zh: '未命名设定卡', en: 'Untitled' }) }), _jsx("small", { children: p.data.prompt.trim() || pickLocaleText(lang, { zh: '暂无设定词', en: 'No prompt' }) })] }), _jsx("span", { className: "dsh-ig-rf-style-popover-check", children: active ? _jsx(Check, { size: 12 }) : null })] }, p.id));
                            })] }) }) }))] }));
};
export const CanvasCapsule = ({ hidden, picker, storyEditorNode, onEditorOpened, onCompare, onOpenTasks, runningCount, lang, node, upstream = emptyInputs, allPromptNodes, downstreamCount, studioConfig, videoChannels, defaultVideoSource, selectedImageTarget, onClearSelection, onCreateImage, onCreateVideo, focusTrigger, onUpdateImageNode, onUpdateVideoNode, onUpdatePromptNode, onOpenPromptImagePicker, onClearPromptImage, onToggleStyleLink, onDetachEdge, onSwapVideoFrames, onGenerateImage, onGenerateVideo, onResumeVideo, onQuickCreateVideoFromImage, onExtractVideoFrame, onOpenSettings, }) => {
    // Unsubmitted prompts belong to the composer, not to the graph or its undo history.
    const [mode, setMode] = useState('image');
    const [imageDraft, setImageDraft] = useState({});
    const [videoDraft, setVideoDraft] = useState({ prompt: '', size: '16:9', seconds: '5' });
    const promptRef = useRef(null);
    const previousFocusTrigger = useRef(focusTrigger);
    useEffect(() => {
        if (previousFocusTrigger.current === focusTrigger)
            return;
        previousFocusTrigger.current = focusTrigger;
        promptRef.current?.focus({ preventScroll: true });
    }, [focusTrigger]);
    const zh = lang === 'zh';
    const [editor, setEditor] = useState();
    useEffect(() => { setEditor(undefined); }, [node?.id, mode, hidden]);
    useEffect(() => {
        if (storyEditorNode && storyEditorNode === node?.id) {
            setEditor('story');
            onEditorOpened();
        }
    }, [node?.id, storyEditorNode, onEditorOpened]);
    const currentImages = (node?.type === 'image' ? node.data : imageDraft).inputImages ?? [];
    const refCount = currentImages.length + upstream.referenceImages.length + upstream.styleReferenceImages.length;
    const hasUpstreamRefs = refCount > 0;
    const referenceInput = useReferenceInput(picker, node?.id ?? mode, currentImages, refCount, inputImages => {
        if (node?.type === 'image')
            onUpdateImageNode(node.id, { inputImages });
        else
            setImageDraft(prev => ({ ...prev, inputImages }));
    });
    const imageChoices = useMemo(() => imageModelChoices(studioConfig?.providers ?? [], hasUpstreamRefs ? 'edit' : 'generate'), [studioConfig, hasUpstreamRefs]);
    const attachedStyleIds = useMemo(() => new Set(upstream.styleNodes.map(s => s.node.id)), [upstream.styleNodes]);
    if (hidden)
        return null;
    const imageLabel = pickLocaleText(lang, { zh: '图片', en: 'Image', fr: 'Image', ru: 'Изображение' });
    const videoLabel = pickLocaleText(lang, { zh: '视频', en: 'Video', fr: 'Vidéo', ru: 'Видео' });
    const title = node?.type === 'prompt'
        ? pickLocaleText(lang, { zh: '角色 / 风格', en: 'Character / Style', fr: 'Personnage / Style', ru: 'Персонаж / Стиль' })
        : node?.data.title || (node?.type === 'image' ? node.data.name || imageLabel : videoLabel);
    const tasksLabel = zh ? '任务中心' : 'Tasks';
    const header = (tools) => (_jsxs("div", { className: "dsh-ig-rf-composer-head", children: [node ? (_jsxs("span", { className: "dsh-ig-rf-composer-subject", title: title, children: [node.type === 'prompt' ? _jsx(Sparkles, { size: 14 }) : node.type === 'video' ? _jsx(Clapperboard, { size: 14 }) : _jsx(ImageIcon, { size: 14 }), _jsx("strong", { children: title })] })) : (_jsxs("div", { className: "dsh-ig-rf-composer-mode", "data-mode": mode, role: "group", "aria-label": pickLocaleText(lang, { zh: '生成类型', en: 'Generation type', fr: 'Type de création', ru: 'Тип генерации' }), children: [_jsxs("button", { type: "button", "aria-pressed": mode === 'image', onClick: () => setMode('image'), children: [_jsx(ImageIcon, { size: 14 }), imageLabel] }), _jsxs("button", { type: "button", "aria-pressed": mode === 'video', onClick: () => setMode('video'), children: [_jsx(Clapperboard, { size: 14 }), videoLabel] })] })), _jsxs("div", { className: "ig-create-tools", children: [tools, _jsxs("button", { type: "button", title: tasksLabel, "aria-label": tasksLabel, onClick: onOpenTasks, children: [_jsx(ListVideo, { size: 16 }), _jsx("span", { children: zh ? '任务' : 'Tasks' }), runningCount > 0 && _jsx("em", { children: runningCount })] }), node && _jsxs("button", { type: "button", className: "dsh-ig-rf-composer-new", onClick: onClearSelection, children: [_jsx(Plus, { size: 14 }), pickLocaleText(lang, { zh: '新建', en: 'New', fr: 'Créer', ru: 'Создать' })] })] })] }));
    if (node?.type === 'prompt') {
        const refThumb = promptNodeThumb(node);
        return (_jsxs("div", { className: "dsh-ig-rf-capsule is-prompt nodrag nopan", onPointerDown: e => e.stopPropagation(), children: [header(), _jsxs("div", { className: "dsh-ig-rf-capsule-prompt-top", children: [_jsxs("div", { className: "dsh-ig-rf-capsule-thumb-slot", children: [_jsx("button", { type: "button", className: "dsh-ig-rf-capsule-thumb-btn", title: pickLocaleText(lang, { zh: refThumb ? '更换参考图（素材库 / 画布 / 本地）' : '选择参考图（素材库 / 画布 / 本地）', en: refThumb ? 'Replace image' : 'Choose image' }), onClick: () => onOpenPromptImagePicker(node.id), children: refThumb !== undefined ? _jsx("img", { src: refThumb, alt: "" }) : _jsx(ImagePlus, { size: 15 }) }), refThumb !== undefined && (_jsx("button", { type: "button", className: "dsh-ig-rf-capsule-thumb-clear", title: pickLocaleText(lang, { zh: '移除参考图', en: 'Remove image' }), onClick: () => onClearPromptImage(node.id), children: _jsx(X, { size: 9 }) }))] }), _jsx("input", { type: "text", className: "dsh-ig-rf-capsule-title-input", value: node.data.title, placeholder: pickLocaleText(lang, { zh: '角色 / 风格卡名称', en: 'Character / style title' }), onChange: e => onUpdatePromptNode(node.id, { title: e.target.value }) }), _jsx("span", { className: "dsh-ig-rf-capsule-hint", children: pickLocaleText(lang, {
                                zh: `已关联 ${downstreamCount} 个节点`,
                                en: `${downstreamCount} linked`,
                            }) })] }), _jsx("textarea", { ref: promptRef, className: "dsh-ig-rf-capsule-textarea", rows: 2, maxLength: 4000, value: node.data.prompt, placeholder: pickLocaleText(lang, {
                        zh: '写下可复用的画风、光影或角色外貌设定…',
                        en: 'Describe reusable style, lighting, or character traits…',
                    }), onChange: e => onUpdatePromptNode(node.id, { prompt: e.target.value }) })] }));
    }
    if (node?.type === 'image' || (!node && mode === 'image')) {
        const selected = node?.type === 'image' ? node : undefined;
        const data = selected?.data ?? imageDraft;
        const update = (patch) => {
            if (selected)
                onUpdateImageNode(selected.id, patch);
            else
                setImageDraft(prev => ({ ...prev, ...patch }));
        };
        const choice = activeImageChoice(imageChoices, data, selectedImageTarget);
        const activeImageProfile = choice?.profile;
        const generating = selected?.data.generating;
        const isBusy = (generating !== undefined && generating.error === undefined) || selected?.data.pending?.status === 'running';
        const hasImage = selected && (selected.data.src.length > 0 || selected.data.attachment !== undefined);
        const isGif = selected?.data.attachment?.mediaType === 'image/gif' || selected?.data.src.startsWith('data:image/gif');
        const ratioOpts = activeImageProfile?.ratioOptions && activeImageProfile.ratioOptions.length > 0
            ? activeImageProfile.ratioOptions
            : IMAGE_RATIOS.map(r => ({ value: r, label: r }));
        const ratio = ratioOpts.some(o => o.value === data.ratio)
            ? data.ratio
            : (activeImageProfile?.defaultRatio && ratioOpts.some(o => o.value === activeImageProfile.defaultRatio)
                ? activeImageProfile.defaultRatio
                : ratioOpts[0]?.value ?? '16:9');
        const qualityOpts = (activeImageProfile?.provider === 'openai-compat' ? activeImageProfile.resolutionOptions?.[ratio] : undefined)
            ?? activeImageProfile?.qualityOptions ?? [];
        const output = imageOutput(activeImageProfile, choice?.model ?? '', ratio, data.imageSettings, refCount, zh);
        const quality = qualityOpts.some(o => o.value === data.quality)
            ? data.quality
            : (activeImageProfile?.defaultQuality && qualityOpts.some(o => o.value === activeImageProfile.defaultQuality)
                ? activeImageProfile.defaultQuality
                : qualityOpts[0]?.value);
        const batchCount = !output.single && (data.batchCount === 2 || data.batchCount === 4) ? data.batchCount : 1;
        const promptValue = data.prompt ?? '';
        const effectivePreview = composeEffectivePrompt(upstream.combinedStylePrefix, promptValue);
        const hasPrompt = promptValue.trim().length > 0 || upstream.combinedStylePrefix.length > 0;
        const locked = isBusy || referenceInput.busy;
        const options = choice && {
            provider: choice.profile.provider,
            channel: choice.profile.channel,
            model: choice.model,
            ratio, quality, count: batchCount,
            imageSettings: data.imageSettings,
            inputImages: data.inputImages,
        };
        const canGenerate = !locked && !!options && hasPrompt && !output.issue;
        const triggerGenerate = () => {
            if (!canGenerate || !options)
                return;
            if (selected)
                onGenerateImage(selected.id, options);
            else {
                onCreateImage(promptValue, options);
                setImageDraft(prev => ({ ...prev, prompt: '' }));
            }
        };
        return (_jsxs("div", { className: "dsh-ig-rf-capsule nodrag nopan", onPointerDown: e => e.stopPropagation(), "data-reference-input": "", onDragOver: e => e.preventDefault(), onDrop: locked ? e => e.preventDefault() : referenceInput.onDrop, onPaste: locked ? undefined : referenceInput.onPaste, children: [header(_jsx(ImageTools, { picker: picker, active: choice, choices: imageChoices, refs: refCount, base: options, output: output, seed: selected?.data.resultSeed, locked: locked, promptReady: hasPrompt, update: update, add: referenceInput.add, compare: jobs => onCompare(selected?.id, promptValue, jobs) }, selected?.id ?? 'draft')), currentImages.length > 0 && _jsx(InputImages, { images: currentImages, zh: zh, locked: locked, update: inputImages => { referenceInput.clearError(); update({ inputImages }); } }), referenceInput.busy && _jsx("small", { role: "status", children: zh ? '正在添加参考图…' : 'Adding references…' }), (output.issue || referenceInput.error) && _jsxs("div", { role: "alert", className: "dsh-ig-rf-capsule-warn", children: [output.issue || referenceInput.error, referenceInput.error && _jsx("button", { type: "button", onClick: referenceInput.clearError, children: _jsx(X, { size: 12 }) })] }), selected && (upstream.referenceImages.length > 0 || upstream.styleNodes.length > 0 || allPromptNodes.length > 0) && (_jsxs("div", { className: "dsh-ig-rf-capsule-chips", children: [_jsx(StylePickerTrigger, { lang: lang, allPromptNodes: allPromptNodes, attachedIds: attachedStyleIds, onToggle: pid => onToggleStyleLink(pid, selected.id) }), upstream.referenceImages.map(ref => {
                            const thumb = imageNodeThumb(ref.node);
                            return (_jsxs("span", { className: "dsh-ig-rf-chip", children: [thumb !== undefined && _jsx("img", { src: thumb, alt: "" }), _jsx("span", { children: pickLocaleText(lang, { zh: '参考', en: 'Ref' }) }), _jsx("button", { type: "button", "aria-label": pickLocaleText(lang, { zh: '解除连线', en: 'Detach' }), onClick: () => onDetachEdge(ref.edgeId), children: _jsx(X, { size: 10 }) })] }, ref.edgeId));
                        }), upstream.styleNodes.map(style => {
                            const sThumb = promptNodeThumb(style.node);
                            return (_jsxs("span", { className: "dsh-ig-rf-chip is-style", children: [sThumb !== undefined ? _jsx("img", { src: sThumb, alt: "" }) : _jsx(Sparkles, { size: 10 }), _jsx("span", { children: style.node.data.title || pickLocaleText(lang, { zh: '角色/风格', en: 'Style' }) }), _jsx("button", { type: "button", "aria-label": pickLocaleText(lang, { zh: '解除连线', en: 'Detach' }), onClick: () => onDetachEdge(style.edgeId), children: _jsx(X, { size: 10 }) })] }, style.edgeId));
                        })] })), _jsx("textarea", { ref: promptRef, className: "dsh-ig-rf-capsule-textarea", "aria-keyshortcuts": "Control+Enter Meta+Enter", "aria-label": pickLocaleText(lang, { zh: '图片提示词', en: 'Image prompt', fr: 'Description de l’image', ru: 'Описание изображения' }), rows: 2, maxLength: 4000, readOnly: isBusy, value: promptValue, placeholder: hasUpstreamRefs
                        ? pickLocaleText(lang, { zh: '描述如何结合参考图生成新画面…', en: 'Describe scene with references…' })
                        : pickLocaleText(lang, { zh: '描述你想生成的画面…', en: 'Describe the image…' }), onChange: e => update({ prompt: e.target.value }), onKeyDown: e => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.repeat && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            triggerGenerate();
                        }
                    } }), (upstream.combinedStylePrefix.length > 0 || upstream.styleReferenceImages.length > 0) && (_jsxs("div", { className: "dsh-ig-rf-capsule-preview", title: effectivePreview, children: [_jsx("span", { children: effectivePreview || pickLocaleText(lang, { zh: '（仅参考图）', en: '(reference only)' }) }), upstream.styleReferenceImages.length > 0 && (_jsx("em", { children: pickLocaleText(lang, { zh: `+${upstream.styleReferenceImages.length} 图`, en: `+${upstream.styleReferenceImages.length} img` }) }))] })), _jsxs("div", { className: "dsh-ig-rf-capsule-controls", children: [_jsxs("div", { className: "dsh-ig-rf-capsule-selects", children: [imageChoices.length > 0 ? (_jsx("select", { disabled: isBusy, value: choice ? imageChoices.indexOf(choice) : '', onChange: e => {
                                        const next = imageChoices[Number(e.target.value)];
                                        if (!next)
                                            return;
                                        update({ generationTarget: next.target, generationModel: next.model, imageSettings: undefined });
                                    }, "aria-label": pickLocaleText(lang, { zh: '选择图片模型', en: 'Image model' }), children: imageChoices.map((option, index) => (_jsxs("option", { value: index, children: [studioProfileLabel(option.profile, lang), " \u00B7 ", option.label] }, index))) })) : (_jsxs("button", { type: "button", className: "dsh-ig-rf-capsule-link", onClick: () => onOpenSettings?.(), children: [_jsx(Settings2, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '配置图片渠道', en: 'Configure' }) })] })), _jsx("select", { disabled: isBusy, value: ratio, onChange: e => update({ ratio: e.target.value }), "aria-label": pickLocaleText(lang, { zh: '比例', en: 'Ratio' }), children: ratioOpts.map(opt => _jsx("option", { value: opt.value, children: opt.label }, opt.value)) }), qualityOpts.length > 1 && quality !== undefined && (_jsx("select", { disabled: isBusy, value: quality, onChange: e => update({ quality: e.target.value }), "aria-label": pickLocaleText(lang, { zh: '清晰度', en: 'Quality' }), children: qualityOpts.map(opt => _jsx("option", { value: opt.value, children: opt.label }, opt.value)) })), _jsxs("select", { disabled: locked || output.single, value: String(batchCount), onChange: e => {
                                        const n = Number(e.target.value);
                                        update({ batchCount: n === 2 || n === 4 ? n : 1 });
                                    }, "aria-label": pickLocaleText(lang, { zh: '生成张数', en: 'Count' }), children: [_jsx("option", { value: "1", children: output.request.output ? 'GIF' : output.request.seed !== undefined ? 'Seed ×1' : '×1' }), _jsx("option", { value: "2", children: "\u00D72" }), _jsx("option", { value: "4", children: "\u00D74" })] })] }), _jsxs("div", { className: "dsh-ig-rf-capsule-actions", children: [hasImage && !isGif && (_jsxs("button", { type: "button", className: "dsh-ig-rf-capsule-secondary", onClick: () => onQuickCreateVideoFromImage(selected.id), children: [_jsx(Clapperboard, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '做视频', en: 'Video' }) })] })), _jsxs("button", { type: "button", className: "dsh-ig-rf-capsule-primary", disabled: !canGenerate, onClick: triggerGenerate, children: [isBusy ? _jsx(LoaderCircle, { size: 12, className: "dsh-ig-spin" }) : _jsx(ImagePlus, { size: 12 }), _jsx("span", { children: isBusy
                                                ? pickLocaleText(lang, { zh: '生成中…', en: 'Generating…' })
                                                : batchCount > 1
                                                    ? (hasImage
                                                        ? pickLocaleText(lang, { zh: `新版本 ×${batchCount}`, en: `New ×${batchCount}` })
                                                        : pickLocaleText(lang, { zh: `生成 ${batchCount} 张`, en: `Generate ×${batchCount}` }))
                                                    : hasImage
                                                        ? pickLocaleText(lang, { zh: '生成新版本', en: 'New version' })
                                                        : pickLocaleText(lang, { zh: '生成图片', en: 'Generate image', fr: 'Générer l’image', ru: 'Создать изображение' }) })] })] })] })] }));
    }
    const selected = node?.type === 'video' ? node : undefined;
    const data = selected?.data ?? videoDraft;
    const update = (patch) => {
        if (selected)
            onUpdateVideoNode(selected.id, patch);
        else
            setVideoDraft(prev => ({ ...prev, ...patch }));
    };
    const status = selected?.data.status;
    const isRunning = status === 'submitting' || status === 'processing' || status === 'downloading';
    const isCompleted = status === 'completed' && selected?.data.asset !== undefined;
    const activeChannel = activeVideoChannel(videoChannels, defaultVideoSource, data);
    const { ratios, size: currentRatio, durations: durationOpts, custom, seconds: currentSeconds } = videoParameters(activeChannel, data);
    const videoInput = activeChannel && clipInput(data, activeChannel, composeEffectivePrompt(upstream.combinedStylePrefix, data.prompt), currentRatio, currentSeconds);
    const reused = videoInput && activeChannel ? reusableShots(data.reuseDraft, videoInput, activeChannel.model) : [];
    const linked = { firstFrame: !!upstream.firstFrame, lastFrame: !!upstream.lastFrame };
    const shots = data.story?.shots.length ?? 0;
    const total = data.story?.shotSeconds.reduce((a, b) => a + b, 0) ?? 0;
    const firstGif = upstream.firstFrame?.node.data.attachment?.mediaType === 'image/gif'
        || upstream.firstFrame?.node.data.src.startsWith('data:image/gif') === true;
    const lastGif = upstream.lastFrame?.node.data.attachment?.mediaType === 'image/gif'
        || upstream.lastFrame?.node.data.src.startsWith('data:image/gif') === true;
    let validationIssue = '';
    if (firstGif || lastGif) {
        validationIssue = pickLocaleText(lang, { zh: '首尾帧不支持 GIF，请改用 PNG/JPEG/WebP', en: 'GIF cannot be used as video frame' });
    }
    else if (upstream.lastFrame && !upstream.firstFrame && !data.frames?.firstFrame) {
        validationIssue = pickLocaleText(lang, { zh: '尾帧需要同时绑定首帧', en: 'Last frame requires a first frame' });
    }
    else if (activeChannel && upstream.lastFrame && !channelSupportsFrames(activeChannel, 'last')) {
        validationIssue = pickLocaleText(lang, { zh: '当前渠道不支持首尾帧，请切换渠道或移除尾帧', en: 'Channel does not support last frame' });
    }
    else if (activeChannel && upstream.firstFrame && !channelSupportsFrames(activeChannel, 'first')) {
        validationIssue = pickLocaleText(lang, { zh: '当前渠道不支持首帧图生视频，请切换渠道或移除首帧', en: 'Channel does not support first frame' });
    }
    else if (videoChannels && !activeChannel?.configured) {
        validationIssue = pickLocaleText(lang, { zh: '请先在插件设置中配置视频生成渠道', en: 'Configure a video channel in settings first' });
    }
    const hasPrompt = data.prompt.trim().length > 0 || upstream.combinedStylePrefix.length > 0;
    if (!validationIssue && videoInput && activeChannel) {
        if (upstream.lastFrame && shots) {
            validationIssue = zh ? '多镜头不支持尾帧，请解除尾帧连线' : 'Detach the last frame for storyboards';
        }
        else
            validationIssue = videoIssue({ ...videoInput, prompt: videoInput.prompt || '-' }, activeChannel, zh, linked);
    }
    const canGenerate = !isRunning && activeChannel?.configured === true && validationIssue.length === 0 && hasPrompt;
    const triggerGenerate = () => {
        if (!canGenerate || !activeChannel)
            return;
        if (selected)
            onGenerateVideo(selected.id);
        else {
            onCreateVideo({
                prompt: data.prompt,
                provider: activeChannel.provider,
                channel: activeChannel.channel,
                model: activeChannel.model,
                size: currentRatio,
                seconds: shots ? String(total) : currentSeconds,
                story: data.story,
                frames: data.frames,
            });
            setVideoDraft(prev => ({ ...prev, prompt: '', story: undefined, frames: undefined, seconds: currentSeconds }));
        }
    };
    const firstThumb = upstream.firstFrame ? imageNodeThumb(upstream.firstFrame.node) : undefined;
    const lastThumb = upstream.lastFrame ? imageNodeThumb(upstream.lastFrame.node) : undefined;
    return (_jsxs("div", { className: "dsh-ig-rf-capsule nodrag nopan", onPointerDown: e => e.stopPropagation(), children: [header(_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", title: zh ? '设置首尾帧或参考图' : 'Frame inputs', "aria-label": zh ? '设置首尾帧或参考图' : 'Frame inputs', disabled: !activeChannel || isRunning, onClick: () => setEditor('frames'), children: [_jsx(ImagePlus, { size: 15 }), _jsx("span", { children: zh ? '帧与参考图' : 'Frames' })] }), _jsxs("button", { type: "button", title: zh ? '分镜编排' : 'Storyboard', "aria-label": zh ? '分镜编排' : 'Storyboard', disabled: !activeChannel || isRunning, onClick: () => setEditor('story'), children: [_jsx(PanelsTopLeft, { size: 15 }), _jsx("span", { children: zh ? '分镜' : 'Storyboard' })] })] })), editor && activeChannel && videoInput && _jsx(CanvasStoryboard, { picker: picker, input: { ...videoInput, prompt: data.prompt }, channel: activeChannel, initialBoard: editor === 'story', planId: selected?.data.planId, reuse: data.reuseDraft, linked: linked, apply: draft => { update(draft); setEditor(undefined); }, close: () => setEditor(undefined) }, selected?.id ?? 'draft'), (data.frames?.firstFrame || data.frames?.lastFrame || data.frames?.reference || shots > 0) &&
                _jsxs("div", { className: "ig-create-summary", children: [([data.frames?.firstFrame, data.frames?.lastFrame, data.frames?.reference]).map((ref, i) => ref && _jsx("img", { src: thumbUrlFor(ref, 72), alt: (zh ? ['首帧', '尾帧', '参考图'] : ['First', 'Last', 'Reference'])[i] }, i)), data.story && _jsxs("button", { type: "button", disabled: isRunning, onClick: () => setEditor('story'), children: [_jsxs("span", { children: [shots, " ", zh ? '镜' : 'shots', " \u00B7 ", total, "s"] }), _jsx("i", { children: data.story.shotSeconds.map((time, i) => _jsx("b", { style: { flexGrow: time }, title: time + 's' }, i)) }), reused.length > 0 && _jsxs("span", { children: [zh ? '复用 ' : 'Reused ', reused.length] })] })] }), selected && (upstream.firstFrame || upstream.lastFrame || upstream.styleNodes.length > 0 || allPromptNodes.length > 0 || selected?.data.stale === true) && (_jsxs("div", { className: "dsh-ig-rf-capsule-chips", children: [_jsx(StylePickerTrigger, { lang: lang, allPromptNodes: allPromptNodes, attachedIds: attachedStyleIds, onToggle: pid => onToggleStyleLink(pid, selected.id) }), upstream.firstFrame && (_jsxs("span", { className: "dsh-ig-rf-chip is-first", children: [firstThumb !== undefined && _jsx("img", { src: firstThumb, alt: "" }), _jsx("span", { children: pickLocaleText(lang, { zh: '首帧', en: 'First' }) }), _jsx("button", { type: "button", "aria-label": pickLocaleText(lang, { zh: '解除连线', en: 'Detach' }), onClick: () => onDetachEdge(upstream.firstFrame.edgeId), children: _jsx(X, { size: 10 }) })] })), upstream.firstFrame && upstream.lastFrame && (_jsx("button", { type: "button", className: "dsh-ig-rf-chip-swap", title: pickLocaleText(lang, { zh: '对调首尾帧', en: 'Swap first & last frame' }), onClick: () => onSwapVideoFrames(selected.id), children: _jsx(ArrowLeftRight, { size: 10 }) })), upstream.lastFrame && (_jsxs("span", { className: "dsh-ig-rf-chip is-last", children: [lastThumb !== undefined && _jsx("img", { src: lastThumb, alt: "" }), _jsx("span", { children: pickLocaleText(lang, { zh: '尾帧', en: 'Last' }) }), _jsx("button", { type: "button", "aria-label": pickLocaleText(lang, { zh: '解除连线', en: 'Detach' }), onClick: () => onDetachEdge(upstream.lastFrame.edgeId), children: _jsx(X, { size: 10 }) })] })), upstream.styleNodes.map(style => {
                        const sThumb = promptNodeThumb(style.node);
                        return (_jsxs("span", { className: "dsh-ig-rf-chip is-style", children: [sThumb !== undefined ? _jsx("img", { src: sThumb, alt: "" }) : _jsx(Sparkles, { size: 10 }), _jsx("span", { children: style.node.data.title || pickLocaleText(lang, { zh: '角色/风格', en: 'Style' }) }), _jsx("button", { type: "button", "aria-label": pickLocaleText(lang, { zh: '解除连线', en: 'Detach' }), onClick: () => onDetachEdge(style.edgeId), children: _jsx(X, { size: 10 }) })] }, style.edgeId));
                    }), selected?.data.stale === true && (_jsxs("span", { className: "dsh-ig-rf-chip-stale", children: [_jsx("i", { className: "dsh-ig-rf-stale-dot", "aria-hidden": "true" }), _jsx("span", { children: pickLocaleText(lang, { zh: '上游已更新', en: 'Stale' }) })] }))] })), _jsx("textarea", { ref: promptRef, className: "dsh-ig-rf-capsule-textarea", "aria-label": pickLocaleText(lang, { zh: '视频提示词', en: 'Video prompt', fr: 'Description de la vidéo', ru: 'Описание видео' }), readOnly: isRunning, rows: 2, maxLength: 8000, value: data.prompt, placeholder: pickLocaleText(lang, {
                    zh: '描述主体动作与镜头运动…',
                    en: 'Describe motion & camera move…',
                }), onChange: e => update({ prompt: e.target.value }), onKeyDown: e => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.repeat && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        triggerGenerate();
                    }
                } }), (upstream.combinedStylePrefix.length > 0 || upstream.styleReferenceImages.length > 0) && (() => {
                const effectiveVideoPrompt = composeEffectivePrompt(upstream.combinedStylePrefix, data.prompt);
                const channelRefCapable = activeChannel?.capabilities
                    ? activeChannel.capabilities.reference
                    : videoCapability(activeChannel?.provider, activeChannel?.model)?.reference === true;
                const willSendStyleRef = upstream.styleReferenceImages.length > 0 && !data.frames?.reference && !data.frames?.firstFrame && !data.story?.shotFrames?.some(Boolean) && !upstream.firstFrame && !upstream.lastFrame && channelRefCapable;
                return (_jsxs("div", { className: "dsh-ig-rf-capsule-preview", title: effectiveVideoPrompt, children: [_jsx("span", { children: effectiveVideoPrompt }), upstream.styleReferenceImages.length > 0 && (_jsx("em", { children: willSendStyleRef
                                ? pickLocaleText(lang, { zh: '+参考图', en: '+ref' })
                                : pickLocaleText(lang, { zh: '仅文字', en: 'text' }) }))] }));
            })(), validationIssue.length > 0 && (_jsxs("div", { className: "dsh-ig-rf-capsule-warn", children: [_jsx(AlertTriangle, { size: 11 }), _jsx("span", { children: validationIssue }), !activeChannel?.configured && onOpenSettings !== undefined && (_jsx("button", { type: "button", className: "dsh-ig-rf-capsule-link", onClick: () => onOpenSettings(), children: pickLocaleText(lang, { zh: '去配置', en: 'Settings' }) }))] })), _jsxs("div", { className: "dsh-ig-rf-capsule-controls", children: [_jsxs("div", { className: "dsh-ig-rf-capsule-selects", children: [_jsxs("select", { disabled: !videoChannels?.length || isRunning, value: activeChannel?.id ?? '', "aria-label": pickLocaleText(lang, { zh: '选择视频渠道', en: 'Video channel' }), onChange: e => {
                                    const next = videoChannels?.find(c => c.id === e.target.value);
                                    if (next === undefined)
                                        return;
                                    const { size: nextSize, seconds: nextSeconds } = videoParameters(next, { size: currentRatio, seconds: currentSeconds });
                                    update({
                                        provider: next.provider,
                                        channel: next.provider === 'openai-compat' ? next.channel : undefined,
                                        model: next.model,
                                        size: nextSize,
                                        seconds: shots ? String(total) : nextSeconds,
                                    });
                                }, children: [!videoChannels?.length && (_jsx("option", { value: "", children: videoChannels ? pickLocaleText(lang, { zh: '未配置渠道', en: 'No channels' }) : pickLocaleText(lang, { zh: '加载中…', en: 'Loading…' }) })), videoChannels?.map(c => (_jsxs("option", { value: c.id, children: [c.label, " \u00B7 ", c.model] }, c.id)))] }), _jsx("select", { disabled: isRunning, value: currentRatio, "aria-label": pickLocaleText(lang, { zh: '画面比例', en: 'Aspect ratio' }), onChange: e => update({ size: e.target.value }), children: ratios.map(r => _jsx("option", { value: r, children: r }, r)) }), !shots && _jsxs("select", { disabled: isRunning, value: currentSeconds, "aria-label": pickLocaleText(lang, { zh: '视频时长', en: 'Duration' }), onChange: e => update({ seconds: e.target.value }), children: [_jsx("option", { value: "", children: zh ? '自动' : 'Auto' }), durationOpts.map(s => _jsxs("option", { value: s, children: [s, "s"] }, s)), custom.length > 0 && _jsx("optgroup", { label: zh ? '自定义秒数（渠道未声明范围）' : 'Custom seconds (limits unknown)', children: custom.map(n => _jsxs("option", { value: n, children: [n, "s"] }, n)) })] })] }), _jsxs("div", { className: "dsh-ig-rf-capsule-actions", children: [isCompleted && selected && (_jsxs("button", { type: "button", className: "dsh-ig-rf-capsule-secondary", onClick: () => onExtractVideoFrame(selected.id, 'tail', true), children: [_jsx(Scissors, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '接下一镜', en: 'Next shot' }) })] })), selected?.data.resumable === true && !isRunning && (_jsxs("button", { type: "button", className: "dsh-ig-rf-capsule-secondary is-resume", onClick: () => onResumeVideo(selected.id), children: [_jsx(RotateCw, { size: 12 }), _jsx("span", { children: pickLocaleText(lang, { zh: '继续完成', en: 'Resume' }) })] })), _jsxs("button", { type: "button", className: "dsh-ig-rf-capsule-primary", disabled: !canGenerate, onClick: triggerGenerate, children: [isRunning ? _jsx(LoaderCircle, { size: 12, className: "dsh-ig-spin" }) : _jsx(Clapperboard, { size: 12 }), _jsx("span", { children: isRunning
                                            ? pickLocaleText(lang, { zh: '生成中…', en: 'Generating…' })
                                            : shots > 0
                                                ? (zh ? '生成 ' + (shots - reused.length) + ' 镜' : 'Generate ' + (shots - reused.length) + ' shots')
                                                : isCompleted
                                                    ? pickLocaleText(lang, { zh: '重新生成', en: 'Regenerate' })
                                                    : pickLocaleText(lang, { zh: '生成视频', en: 'Generate video', fr: 'Générer la vidéo', ru: 'Создать видео' }) })] })] })] })] }));
};
//# sourceMappingURL=canvas-capsule.js.map