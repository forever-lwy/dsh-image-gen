import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ChevronDown, Clapperboard, Copy, Download, Film, Frame, Layers, LoaderCircle, Play, RefreshCw, Sparkles, PanelsTopLeft, ArrowLeft, RotateCw } from 'lucide-react';
import { IMPORT_ROUTE, imageUrlFor, previewUrlFor, thumbUrlFor, VIDEO_RATIOS, videoUrl } from '../shared.js';
import { running, studioEntries, studioSelection, useStudioVideos, planRequest, usePlanStatus, videoInputFromAsset, videoRequest } from './video-studio-state.js';
import { VideoClipStrip, VideoThumbnail } from './video-view.js';
import { VIDEO_STUDIO_STYLE } from './video-studio-style.js';
import { FrameGrabFailure, grabVideoFrame } from './frame-grab.js';
import { durationRange, inputError, sameShot, splitDuration, totalSeconds } from '../video-plan.js';
import { videoCapability } from '../video-capabilities.js';
import { lintStoryboard } from '../video-lint.js';
import { DurationPicker, ShotBoard, repartition } from './video-board.js';
import { buildInitialFramesDraft } from './canvas/canvas-video-workflow.js';
function Elapsed({ task }) {
    const [now, setNow] = useState(Date.now);
    const start = useRef(now - task.elapsed_seconds * 1000);
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const seconds = Math.max(0, Math.floor((now - start.current) / 1000));
    return _jsxs("span", { children: [Math.floor(seconds / 60), ":", String(seconds % 60).padStart(2, '0')] });
}
function localDraft(key, fallback) {
    try {
        const input = JSON.parse(sessionStorage.getItem(key) ?? 'null');
        if (input && typeof input.prompt === 'string' && typeof input.size === 'string'
            && (!input.shots || Array.isArray(input.shots) && Array.isArray(input.shotSeconds) && input.shotSeconds.length === input.shots.length))
            return input;
    }
    catch { /* storage may be disabled */ }
    return fallback;
}
export function VideoStudio({ lang, initialImage, initialFrames, initialPrompt = '', initialSource, workspaceId, initialPlan, onReturn, onSendFrameToCanvas }) {
    const zh = lang === 'zh';
    const { items, tasks, channels, defaultSource, error, reload } = useStudioVideos(zh);
    const storageKey = 'dsh-ig-video-draft:' + (workspaceId ?? 'local');
    const destination = workspaceId ? { workspaceId } : {};
    const empty = { prompt: initialPrompt, size: '9:16', ...destination };
    const [previous, setPrevious] = useState(() => initialSource || initialImage || (initialFrames && initialFrames.length > 0) ? { draft: localDraft(storageKey, empty) } : undefined);
    const [draft, update] = useState(() => initialPlan?.input ?? (initialImage
        ? { ...empty, reference: initialImage, provider: 'google', size: initialImage.width >= initialImage.height ? '16:9' : '9:16' }
        : initialFrames && initialFrames.length > 0
            ? buildInitialFramesDraft(initialFrames, workspaceId)
            : initialSource
                ? { ...videoInputFromAsset(initialSource.asset), ...destination }
                : initialPrompt || onReturn ? empty : localDraft(storageKey, empty)));
    const [plan, setPlan] = useState(initialPlan);
    const [custom, setCustom] = useState();
    const [selected, setSelected] = useState(initialSource?.parentId ?? initialSource?.asset.id ?? '');
    const [partId, setPartId] = useState(initialSource?.parentId ? initialSource.asset.id : '');
    function select(id) {
        setSelected(id);
        setPartId('');
    }
    const [editing, edit] = useState(!!draft.shots);
    const [submitting, setSubmitting] = useState(false);
    const [failure, setFailure] = useState('');
    const [referenceBusy, setReferenceBusy] = useState(false);
    const [broken, setBroken] = useState('');
    const lock = useRef(false);
    const draftRef = useRef(draft);
    const editor = useRef(null);
    const referenceInput = useRef(null);
    const videoElRef = useRef(null);
    const preferred = draft.provider ? draft.provider === 'openai-compat' ? 'openai-compat:' + draft.channel : draft.provider : defaultSource;
    const current = preferred ? channels?.find(c => c.id === preferred) : channels?.length === 1 ? channels[0] : undefined;
    const range = durationRange(current?.provider, current?.model);
    const { prompt, size, shots, shotSeconds } = draft;
    const input = current
        ? (() => {
            const { channel: _channel, ...withoutChannel } = draftRef.current;
            return { ...withoutChannel, provider: current.provider, ...(current.provider === 'openai-compat' && current.channel ? { channel: current.channel } : {}) };
        })()
        : draft;
    const total = totalSeconds(input);
    const invalid = inputError(input, range);
    const reused = plan?.model === current?.model ? (plan?.reuse ?? []).filter(i => sameShot(plan.input, input, i)) : [];
    const requests = (shots?.length ?? 1) - reused.length;
    const tracked = usePlanStatus(plan?.task ? plan.id : undefined);
    const result = tracked.plan ?? plan;
    const latest = result?.task;
    const duplicate = tasks.some(t => running(t) && t.prompt === prompt.trim() && (t.provider ?? 'openai-compat') === current?.provider
        && t.reference?.attachmentId === draft.reference?.attachmentId
        && t.firstFrame?.attachmentId === draft.firstFrame?.attachmentId
        && t.lastFrame?.attachmentId === draft.lastFrame?.attachmentId
        && t.channel === current.channel && t.size === size && t.seconds === draft.seconds && JSON.stringify(t.shots) === JSON.stringify(shots)
        && JSON.stringify(t.shotSeconds) === JSON.stringify(shotSeconds));
    const pendingChange = custom !== undefined && Number(custom) !== total;
    const reference = draft.reference;
    const image = reference ?? draft.firstFrame ?? draft.lastFrame;
    const [unreadable, setUnreadable] = useState('');
    const [pick, setPick] = useState({ slot: 'reference' });
    const [continuations, setContinuations] = useState({});
    const [mode, setMode] = useState();
    const channelCapability = (channel) => {
        if (channel?.capabilities) {
            return {
                duration: { min: 1, max: 99, step: 1 },
                frames: channel.capabilities.frames,
                reference: channel.capabilities.reference,
                imageTypes: ['image/jpeg', 'image/png', 'image/webp'],
            };
        }
        return videoCapability(channel?.provider, channel?.model);
    };
    const slotSupported = (channel, slot) => {
        const support = channelCapability(channel);
        return slot === 'reference' ? support?.reference === true
            : slot === 'lastFrame' ? support?.frames === 'first-last'
                : support !== undefined && support.frames !== 'none';
    };
    const slotMode = reference ? 'reference' : draft.lastFrame ? 'first-last'
        : draft.firstFrame || draft.shotFrames?.some(Boolean) ? 'first' : 'text';
    // An explicit choice stays until the draft holds an image it cannot take.
    const modeKept = mode === undefined ? false
        : mode === 'text' ? slotMode === 'text'
            : mode === 'reference' ? slotMode === 'reference' || slotMode === 'text'
                : mode === 'first' ? slotMode === 'first' || slotMode === 'text'
                    : slotMode !== 'reference' && !draft.shotFrames?.some(Boolean);
    const frameMode = modeKept ? mode : slotMode;
    const modeMissing = frameMode === 'first-last' ? !draft.lastFrame
        : frameMode === 'first' ? !draft.firstFrame && !draft.shotFrames?.some(Boolean)
            : frameMode === 'reference' ? !reference : false;
    const slotLabel = (slot) => slot === 'reference' ? (zh ? '参考图' : 'reference images')
        : slot === 'firstFrame' ? (zh ? '首帧' : 'a first frame') : (zh ? '尾帧' : 'a last frame');
    function fallbackImage(img) {
        if (!image)
            return;
        const src = imageUrlFor(image);
        if (img.getAttribute('src') === src)
            setUnreadable(image.attachmentId);
        else
            img.src = src;
    }
    const slotIssue = (slot) => {
        const value = draft[slot];
        if (!value)
            return '';
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(value.mediaType))
            return zh ? '请使用 PNG、JPEG 或 WebP 图片。' : 'Use a PNG, JPEG or WebP image.';
        if (value.attachmentId === unreadable)
            return zh ? '图片加载失败，请移除后重新选择。' : 'Remove and reselect the unavailable image.';
        if (channels && !slotSupported(current, slot)) {
            const capable = channels.filter(channel => channel.configured && slotSupported(channel, slot)).map(channel => channel.label);
            const label = slotLabel(slot);
            return capable.length
                ? (zh ? '请切换到支持' + label + '的渠道：' : 'Choose a channel that supports ' + label + ': ') + capable.join(zh ? '、' : ', ') + (zh ? '，或移除该图片。' : ', or remove the image.')
                : (zh ? '当前渠道不支持' + label + '，请移除该图片。' : 'This channel does not support ' + label + '. Remove the image.');
        }
        return '';
    };
    const combinationIssue = reference && (draft.firstFrame || draft.lastFrame)
        ? (zh ? '首帧或尾帧不能和参考图同时使用。' : 'A first or last frame cannot be combined with a reference image.')
        : draft.lastFrame && !draft.firstFrame ? (zh ? '尾帧需要同时提供首帧。' : 'A last frame needs a first frame as well.')
            : draft.lastFrame && shots ? (zh ? '尾帧只适用于单段视频，请改用每镜首帧。' : 'A last frame needs a single clip. Give each shot its own first frame.') : '';
    const imageIssue = slotIssue('reference') || slotIssue('firstFrame') || slotIssue('lastFrame') || combinationIssue;
    const ready = !imageIssue && !modeMissing && current?.configured && !invalid && !pendingChange && !submitting && !referenceBusy && !duplicate && !error;
    const clips = useMemo(() => studioEntries(items, latest ? [latest, ...tasks] : tasks), [items, latest, tasks]);
    const { entry, partIndex } = studioSelection(clips, selected, partId);
    const showReference = !!image && !selected;
    const clip = entry ?? (onReturn || showReference ? undefined : clips[0]);
    const task = clip?.task;
    const parts = clip?.parts;
    const activeIndex = clip?.asset || task ? partIndex : Math.max(0, partIndex);
    const asset = parts?.[activeIndex] ?? clip?.asset;
    const previewPrompt = parts?.[activeIndex]?.prompt ?? clip?.asset?.storyboard?.prompt ?? asset?.prompt ?? clip?.prompt ?? '';
    const board = editing && !!shots;
    const states = zh
        ? { submitting: '正在提交', processing: '视频生成中', downloading: '正在保存', failed: '生成失败', timeout: '生成超时', completed: '已完成' }
        : { submitting: 'Submitting', processing: 'Generating', downloading: 'Saving', failed: 'Failed', timeout: 'Timed out', completed: 'Completed' };
    const example = zh ? '一列红色小火车沿海岸驶过，夕阳洒在海面，镜头从山坡缓缓拉远。'
        : 'A little red train travels along the coast. The camera pulls back from the hillside at sunset.';
    useEffect(() => {
        if (!onReturn) {
            try {
                sessionStorage.setItem(storageKey, JSON.stringify(draft));
            }
            catch { /* optional */ }
        }
    }, [storageKey, draft, onReturn]);
    useEffect(() => {
        if (latest && !running(latest))
            reload();
    }, [latest?.status]);
    function change(value) {
        draftRef.current = value;
        setPrevious(undefined);
        if (value.shots !== shots || value.shotSeconds !== shotSeconds || value.provider !== draft.provider)
            setCustom(undefined);
        update(value);
        setFailure('');
        if (value.shots !== shots)
            edit(!!value.shots);
    }
    function usePrompt(text) {
        change({ ...draft, prompt: text });
        editor.current?.focus();
    }
    async function uploadImage(file) {
        const form = new FormData();
        form.append('images', file, file.name || 'video-image.' + file.type.slice('image/'.length));
        const response = await fetch(IMPORT_ROUTE, { method: 'POST', credentials: 'same-origin', body: form });
        if (!response.ok)
            throw new Error('HTTP ' + String(response.status));
        const payload = await response.json();
        const attachment = payload.images?.[0]?.attachment;
        if (!attachment)
            throw new Error(zh ? '图片上传失败，请重试。' : 'The image could not be uploaded. Try again.');
        return attachment;
    }
    async function addReferenceFile(file, target = { slot: 'reference' }) {
        if (!file || referenceBusy || lock.current)
            return;
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
            setFailure(zh ? '请选择 PNG、JPEG 或 WebP 图片。' : 'Choose a PNG, JPEG, or WebP image.');
            return;
        }
        if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
            setFailure(zh ? '图片不能超过 10MB。' : 'The image must be 10 MB or smaller.');
            return;
        }
        lock.current = true;
        setReferenceBusy(true);
        setFailure('');
        const uploadStart = { provider: draft.provider, channel: draft.channel, size: draft.size };
        try {
            const attachment = await uploadImage(file);
            const ratio = attachment.width === attachment.height ? '16:9' : attachment.width > attachment.height ? '16:9' : '9:16';
            const now = draftRef.current;
            if ('shot' in target) {
                const frames = [...now.shotFrames ?? (now.shots ?? []).map(() => null)];
                frames[target.shot] = attachment;
                change({ ...now, shotFrames: frames });
                return;
            }
            const slot = target.slot;
            const next = { ...now };
            next[slot] = attachment;
            if (now.size === uploadStart.size)
                next.size = ratio;
            const refChannel = channels?.find(channel => channel.configured && slotSupported(channel, slot));
            const latestChannel = channels?.find(channel => channel.id === (now.provider === 'openai-compat' ? 'openai-compat:' + now.channel : now.provider));
            if (refChannel && uploadStart.provider === now.provider && uploadStart.channel === now.channel
                && !slotSupported(latestChannel, slot)) {
                delete next.channel;
                Object.assign(next, { provider: refChannel.provider, ...(refChannel.channel ? { channel: refChannel.channel } : {}) });
            }
            change(next);
            setSelected('');
        }
        catch (cause) {
            setFailure(cause.message || (zh ? '图片上传失败，请重试。' : 'Image upload failed.'));
        }
        finally {
            setReferenceBusy(false);
            lock.current = false;
        }
    }
    const previousClip = (index) => latest?.clips?.find(clip => clip.shotIndex === index);
    const staleFrame = (index) => continuations[index] !== undefined && previousClip(index)?.id !== continuations[index];
    function frameFailure(cause) {
        const code = cause instanceof FrameGrabFailure ? cause.code : '';
        if (code === 'cross-origin')
            return zh ? '视频不在当前站点，无法抽帧。' : 'The video is not on this origin, so its frames cannot be read.';
        if (code === 'size')
            return zh ? '抽出的画面超过 10MB，无法保存。' : 'The frame is larger than 10 MB.';
        if (code === 'load' || code === 'seek')
            return zh ? '视频加载或定位超时，请重试。' : 'The video did not load or seek in time. Try again.';
        return cause.message || (zh ? '抽帧失败。' : 'Could not read a frame.');
    }
    function setShotFrame(index, attachment) {
        const now = draftRef.current;
        const frames = [...now.shotFrames ?? (now.shots ?? []).map(() => null)];
        frames[index] = attachment;
        change({ ...now, shotFrames: frames });
    }
    // Manual continuation: read the last frame of the previous shot's finished clip.
    async function continueFromPrevious(index) {
        const source = previousClip(index);
        if (!source) {
            setFailure(zh ? '上一镜还没有生成完成。' : 'The previous shot is not finished yet.');
            return;
        }
        if (referenceBusy || lock.current)
            return;
        lock.current = true;
        setReferenceBusy(true);
        setFailure('');
        try {
            const { blob } = await grabVideoFrame(videoUrl(source.id));
            const attachment = await uploadImage(new File([blob], 'shot-' + (index + 1) + '-tail.jpg', { type: blob.type }));
            setShotFrame(index, attachment);
            setContinuations(current => ({ ...current, [index]: source.id }));
        }
        catch (cause) {
            setFailure(frameFailure(cause));
        }
        finally {
            setReferenceBusy(false);
            lock.current = false;
        }
    }
    useEffect(() => {
        const onPaste = (event) => {
            const target = event.target instanceof HTMLElement ? event.target : null;
            const plainText = event.clipboardData?.getData('text/plain') ?? '';
            if (target?.matches('textarea, input, [contenteditable="true"]') || target?.isContentEditable) {
                if (plainText.trim())
                    return;
            }
            const image = Array.from(event.clipboardData?.items ?? [])
                .filter(item => item.kind === 'file' && ['image/png', 'image/jpeg', 'image/webp'].includes(item.type))
                .map(item => item.getAsFile()).find((item) => item !== null);
            if (!image)
                return;
            event.preventDefault();
            void addReferenceFile(image, frameMode === 'first-last' ? { slot: draft.firstFrame ? 'lastFrame' : 'firstFrame' } : frameMode === 'first' ? { slot: 'firstFrame' } : { slot: 'reference' });
        };
        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    });
    function reuseSettings(source) {
        change({ ...videoInputFromAsset(source), ...destination });
        setPrevious({ draft, plan });
        setCustom(undefined);
        setPlan(undefined);
    }
    function setChannel(id) {
        const next = channels?.find(c => c.id === id);
        if (!next)
            return;
        const { channel: _channel, ...base } = draft;
        change({ ...base, provider: next.provider, ...(next.provider === 'openai-compat' && next.channel ? { channel: next.channel } : {}) });
    }
    async function submit(generate = true) {
        if (!current || !ready || lock.current)
            return;
        lock.current = true;
        setPrevious(undefined);
        setSubmitting(true);
        setFailure('');
        let saved;
        try {
            const prior = plan?.task ? undefined : plan;
            saved = await planRequest(prior?.id ?? crypto.randomUUID(), { action: 'save', input, model: current.model, revision: prior?.revision ?? 0 });
            setPlan(saved);
            if (generate) {
                const created = await planRequest(saved.id, { action: 'generate', revision: saved.revision });
                setPlan(created);
                select(created.task.task_id);
                edit(false);
                if (!onReturn) {
                    try {
                        sessionStorage.setItem(storageKey + ':last', created.id);
                    }
                    catch { /* optional */ }
                }
            }
            onReturn?.(saved);
        }
        catch (cause) {
            if (saved) {
                const recovered = await planRequest(saved.id, { action: 'read' }).catch(() => undefined);
                if (recovered?.task) {
                    setPlan(recovered);
                    select(recovered.task.task_id);
                    edit(false);
                    onReturn?.(recovered);
                    return;
                }
            }
            setFailure(cause.message + (zh ? '。请先检查任务，避免重复提交。' : '. Check recent tasks before resubmitting.'));
        }
        finally {
            reload();
            setSubmitting(false);
            lock.current = false;
        }
    }
    // Finishing accepted upstream work is free and never submits a request.
    async function resumeTask(target) {
        try {
            if (target.planId)
                await planRequest(target.planId, { action: 'resume' });
            else
                await videoRequest('?resume=' + encodeURIComponent(target.task_id), { method: 'POST' });
            setFailure('');
        }
        catch (cause) {
            setFailure(cause.message);
        }
        finally {
            reload();
            tracked.reload();
        }
    }
    async function fork(old, redo) {
        try {
            const next = await planRequest(old.id, { action: 'fork', revision: old.revision, ...(redo === undefined ? {} : { redo }) });
            setPlan(next);
            change(next.input);
            edit(!!next.input.shots);
        }
        catch (cause) {
            setFailure(cause.message);
        }
    }
    const support = channelCapability(current);
    const modeOptions = [
        { id: 'text', label: zh ? '文生' : 'Text', enabled: true, reason: '' },
        { id: 'first', label: zh ? '首帧' : 'First frame', enabled: support !== undefined && support.frames !== 'none',
            reason: zh ? '当前渠道不支持首帧图生视频。' : 'This channel does not support a first frame.' },
        { id: 'first-last', label: zh ? '首尾帧' : 'First + last', enabled: support?.frames === 'first-last' && !shots,
            reason: shots ? (zh ? '首尾帧只适用于单段视频。' : 'A last frame needs a single clip.')
                : (zh ? '当前渠道不支持尾帧。' : 'This channel does not support a last frame.') },
        { id: 'reference', label: zh ? '参考图' : 'Reference', enabled: support?.reference === true,
            reason: zh ? '当前渠道不支持参考图。' : 'This channel does not support reference images.' },
    ];
    const chosen = modeOptions.find(option => option.id === frameMode);
    const modeReason = chosen && !chosen.enabled ? chosen.reason : '';
    const slots = ['reference', 'firstFrame', 'lastFrame'].filter(slot => draft[slot]);
    const missingSlot = frameMode === 'first-last' ? (draft.lastFrame ? undefined : 'lastFrame')
        : frameMode === 'first' ? (draft.firstFrame ? undefined : 'firstFrame')
            : reference ? undefined : 'reference';
    const slotTitle = (slot) => slot === 'reference'
        ? (shots ? (zh ? '所有分镜共用参考图' : 'Reference for all shots') : (zh ? '视频参考图' : 'Video reference'))
        : slot === 'firstFrame' ? (shots ? (zh ? '未单独设置首帧的分镜共用' : 'Shared first frame') : (zh ? '首帧' : 'First frame'))
            : (zh ? '尾帧' : 'Last frame');
    const slotHint = (slot) => slot === 'reference' ? (zh ? '生成时随提示词发送，不锁定首帧' : 'Sent with your prompt. First frame may vary.')
        : slot === 'firstFrame' ? (zh ? '这一段从这张图开始。' : 'The clip starts on this image.')
            : (zh ? '这一段在这张图结束。' : 'The clip ends on this image.');
    function chooseMode(id) {
        setMode(id);
        const { reference: _reference, firstFrame: _firstFrame, lastFrame: _lastFrame, shotFrames, ...rest } = draftRef.current;
        const carried = draftRef.current.reference ?? draftRef.current.firstFrame;
        const next = { ...rest };
        if (id === 'first' && shotFrames)
            next.shotFrames = shotFrames;
        if (carried && id === 'reference')
            next.reference = carried;
        if (carried && (id === 'first' || id === 'first-last'))
            next.firstFrame = carried;
        change(next);
    }
    function removeSlot(slot) {
        const next = { ...draft };
        delete next[slot];
        change(next);
    }
    function clearShotFrame(index) {
        setShotFrame(index, null);
        setContinuations(current => {
            const { [index]: _dropped, ...rest } = current;
            return rest;
        });
    }
    const issues = useMemo(() => lintStoryboard(input, range), [input, range]);
    const shotFrames = {
        supported: support !== undefined && support.frames !== 'none',
        busy: referenceBusy,
        frameOf: index => draft.shotFrames?.[index] ?? draft.firstFrame,
        upload: index => { setPick({ shot: index }); referenceInput.current?.click(); },
        fromPrevious: index => { void continueFromPrevious(index); },
        canContinue: index => !!previousClip(index),
        clear: clearShotFrame,
        stale: staleFrame,
    };
    const multiTimes = splitDuration(range, total || Math.max(10, range.min * 2), 2) ?? [range.min, range.min];
    const props = { zh, input: draft, range, update: change };
    return _jsxs("section", { className: "dsh-ig-workbench ig-vs", children: [_jsx("style", { children: VIDEO_STUDIO_STYLE }), _jsxs("div", { className: "ig-vs-grid", children: [_jsxs("aside", { className: "ig-vs-history", children: [_jsxs("header", { children: [zh ? '最近' : 'Recent', _jsx("button", { type: "button", "aria-label": zh ? '刷新' : 'Refresh', onClick: reload, children: _jsx(RefreshCw, { size: 14 }) })] }), _jsxs("div", { className: "ig-vs-list", children: [!clips.length && _jsx("span", { className: "ig-vs-none", children: zh ? '暂无记录' : 'No clips' }), clips.map(({ id, asset, parts, task, prompt }) => {
                                        const cover = asset ?? (!task ? parts?.[0] : undefined);
                                        const count = parts?.length ? parts.length + (zh ? ' 段' : ' clips') : '';
                                        const label = count ? count + ' · ' + prompt : prompt;
                                        return _jsx("button", { type: "button", title: label, "aria-label": label, "aria-pressed": id === clip?.id, onClick: () => { select(id); edit(false); }, children: cover ? _jsxs(_Fragment, { children: [_jsx(VideoThumbnail, { asset: cover }), count && _jsxs("span", { className: "ig-vs-stack", children: [_jsx(Layers, { size: 11 }), count] }), asset && _jsxs("span", { children: [_jsx(Play, { size: 10, fill: "currentColor" }), Number(asset.seconds.toFixed(1)), "s"] })] }) : task && _jsxs(_Fragment, { children: [running(task) ? _jsx(LoaderCircle, { className: "ig-vs-spin", size: 18 }) : _jsx(AlertCircle, { size: 18 }), states[task.status]] }) }, id);
                                    })] })] }), _jsx("div", { className: "ig-vs-preview", children: board ? _jsxs(_Fragment, { children: [_jsxs("header", { children: [_jsxs("b", { children: [_jsx(PanelsTopLeft, { size: 16 }), zh ? '镜头设计' : 'Shots'] }), clip && _jsxs("button", { type: "button", onClick: () => edit(false), children: [_jsx(Play, { size: 14 }), zh ? '查看作品' : 'Preview'] })] }), _jsx(ShotBoard, { ...props, reused: reused, frames: shotFrames, issues: issues })] }) : _jsxs(_Fragment, { children: [_jsxs("header", { children: [_jsxs("b", { children: [_jsx(Film, { size: 16 }), showReference ? zh ? '参考图预览' : 'Reference' : zh ? '视频预览' : 'Preview'] }), shots && _jsxs("button", { type: "button", onClick: () => edit(true), children: [_jsx(PanelsTopLeft, { size: 14 }), zh ? '分镜' : 'Shots'] }), asset && !onReturn ? _jsxs("button", { type: "button", disabled: submitting, onClick: () => reuseSettings(asset), children: [_jsx(Copy, { size: 14 }), zh ? '复用设置' : 'Reuse settings'] })
                                            : clip && _jsxs("button", { type: "button", onClick: () => usePrompt(previewPrompt), children: [_jsx(Copy, { size: 14 }), zh ? '复用提示词' : 'Use prompt'] }), asset && onSendFrameToCanvas !== undefined && (_jsxs("button", { type: "button", disabled: referenceBusy, onClick: () => {
                                                if (referenceBusy || lock.current)
                                                    return;
                                                lock.current = true;
                                                setReferenceBusy(true);
                                                setFailure('');
                                                const atSeconds = videoElRef.current && Number.isFinite(videoElRef.current.currentTime) && videoElRef.current.currentTime > 0.05
                                                    ? videoElRef.current.currentTime
                                                    : undefined;
                                                void grabVideoFrame(videoUrl(asset.id), atSeconds)
                                                    .then(({ blob }) => uploadImage(new File([blob], `frame-${asset.id}.jpg`, { type: blob.type || 'image/jpeg' })))
                                                    .then(attachment => onSendFrameToCanvas(attachment, asset.prompt))
                                                    .catch(cause => setFailure(frameFailure(cause)))
                                                    .finally(() => { setReferenceBusy(false); lock.current = false; });
                                            }, children: [_jsx(Frame, { size: 14 }), zh ? '抽帧到画布' : 'Frame to canvas'] })), asset && _jsxs("a", { href: videoUrl(asset.id) + '&download=1', download: 'video-' + asset.id + '.mp4', children: [_jsx(Download, { size: 15 }), zh ? '下载' : 'Download'] })] }), _jsx("div", { className: "ig-vs-stage", children: showReference ? _jsx("img", { className: "ig-vs-still", src: previewUrlFor(image), onError: e => fallbackImage(e.currentTarget), alt: zh ? '视频参考图' : 'Video reference' }, image.attachmentId)
                                        : asset ? _jsx("video", { ref: videoElRef, src: videoUrl(asset.id), controls: true, playsInline: true, preload: "metadata", "aria-label": asset.prompt, onError: () => setBroken(asset.id) }, asset.id)
                                            : task ? _jsxs("div", { className: "ig-vs-message", role: "status", children: [running(task) ? _jsx(LoaderCircle, { className: "ig-vs-spin", size: 34 }) : _jsx(AlertCircle, { size: 34 }), _jsxs("strong", { children: [states[task.status], " ", task.progress !== undefined && task.progress + '%', " \u00B7 ", running(task) ? _jsx(Elapsed, { task: task }, task.task_id) : task.elapsed_seconds + 's'] }), task.shot_count && _jsxs("span", { children: [zh ? '分镜' : 'Shots', " ", task.finished_shots ?? 0, " / ", task.shot_count] }), _jsx("span", { children: task.error ?? (task.status === 'downloading'
                                                            ? (zh ? '正在保存到素材库' : 'Saving to your library') + (task.downloadedBytes ? ' · ' + (task.downloadedBytes / 1048576).toFixed(2) + ' MB' : '')
                                                            : (zh ? '可以离开此页面，DSH 会继续生成。' : 'DSH will keep working if you leave this page.')) }), task.resumable && !running(task) && _jsxs("button", { type: "button", onClick: () => void resumeTask(task), children: [_jsx(RotateCw, { size: 14 }), zh ? '继续完成（不重新生成）' : 'Finish without regenerating'] }), _jsxs("small", { children: [task.model, " \u00B7 ", task.size, task.seconds ? ' · ' + task.seconds + 's' : ''] })] }) : _jsxs("div", { className: "ig-vs-message", children: [_jsx("div", { className: "ig-coast", "aria-hidden": "true", children: _jsxs("svg", { viewBox: "0 0 320 160", fill: "none", children: [_jsx("circle", { cx: "215", cy: "67", r: "35", fill: "#ffe9b0" }), _jsx("path", { d: "M0 83L76 46 124 67 150 65 205 90 291 45 320 51V110H0", fill: "#af7982" }), _jsx("path", { d: "M0 83L46 68 104 91 149 78 191 96 269 73 320 79V105H0", fill: "#6c6481" }), _jsx("path", { d: "M0 96H320V160H0", fill: "#7591a0" }), _jsx("path", { d: "M177 100h59m-51 6h31m-11 10h27m-20 5h36M138 115h26", stroke: "#ffd6a0", strokeWidth: "2" }), _jsx("path", { d: "M0 90L31 95 60 124 130 156H0M320 87L277 106 253 135 190 160H320", fill: "#454562" }), _jsx("path", { d: "M-12 92H330M32 94V160M92 96V160M152 96V160M212 96V160M272 95V160", stroke: "#30364f", strokeWidth: "5" }), _jsx("path", { d: "M0 105L44 130 105 144 145 160H0M320 116L270 125 196 160H320", fill: "#2e344b" }), [73, 104, 135, 166].map(x => _jsxs("g", { children: [_jsx("rect", { x: x, y: "78", width: "30", height: "12", rx: "2", fill: "#b93b34" }), _jsx("path", { d: 'M' + (x + 3) + ' 83h22', stroke: "#ffe0a5", strokeWidth: "4", strokeDasharray: "5 3" })] }, x)), _jsx("path", { d: "M86 30l6 3 7-5m8 12 5 2 5-4", stroke: "#593844", strokeWidth: "1.8" })] }) }), _jsx("strong", { children: zh ? '从一段描述开始' : 'Start with a scene' }), _jsx("span", { children: zh ? '写下画面里的动作和镜头变化，生成后在这里播放。' : 'Describe the action and camera movement. Play the result here.' }), _jsxs("button", { type: "button", onClick: () => usePrompt(example), children: [_jsx(Sparkles, { size: 14 }), zh ? '试试「海边列车」' : 'Try “Coastal train”'] })] }) }), clip && parts && _jsx(VideoClipStrip, { assets: parts, index: activeIndex, zh: zh, select: id => { setSelected(clip.id); setPartId(id); }, overview: clip.asset || task ? {
                                        label: clip.asset ? (zh ? '成片' : 'Film') : (zh ? '任务' : 'Task'),
                                        show: () => select(clip.id),
                                    } : undefined }, clip.id), clip && _jsxs("div", { className: "ig-vs-info", children: [asset && _jsxs("span", { children: [asset.model, " \u00B7 ", asset.width, " \u00D7 ", asset.height, " \u00B7 ", asset.seconds, "s \u00B7 ", (asset.bytes / 1048576).toFixed(1), " MB"] }), asset && broken === asset.id && _jsx("div", { role: "alert", children: zh ? '视频加载失败，请检查源文件是否已移动、删除或修改。' : 'Check whether the video was moved, deleted or changed.' }), parts ? _jsxs("details", { className: "ig-vs-prompt", children: [_jsxs("summary", { children: [_jsx("span", { children: zh ? '提示词' : 'Prompt' }), _jsx("span", { children: previewPrompt }), _jsx(ChevronDown, { size: 14 })] }), _jsx("div", { children: previewPrompt })] }, asset?.id ?? clip.id) : _jsx("div", { children: previewPrompt }), (asset ?? task)?.warnings.map((warning, i) => _jsx("div", { role: "note", children: zh ? warning.replace(/^Requested (.+), received (.+)\.$/, '请求 $1，实际生成 $2。') : warning }, i))] }), result?.task && clip?.id === result.task.task_id && !running(result.task) && _jsxs("div", { className: "ig-takes", children: [result.task.clips?.map(c => _jsxs("button", { type: "button", onClick: () => void fork(result, c.shotIndex - 1), children: [_jsx(RotateCw, { size: 12 }), zh ? '重做第 ' + c.shotIndex + ' 段' : 'Redo shot ' + c.shotIndex] }, c.id)), result.task.error && !result.task.resumable && !!result.task.clips?.length && (result.task.finished_shots ?? 0) < (result.task.shot_count ?? 0) &&
                                            _jsx("button", { type: "button", onClick: () => void fork(result, -1), children: zh ? '只补未完成片段' : 'Retry missing shots' })] })] }) }), _jsxs("form", { onSubmit: event => { event.preventDefault(); void submit(); }, children: [_jsxs("header", { children: [_jsxs("b", { children: [_jsx(Clapperboard, { size: 16 }), zh ? '视频创作' : 'Create video'] }), onReturn && _jsxs("button", { type: "button", onClick: () => onReturn(), children: [_jsx(ArrowLeft, { size: 14 }), zh ? '返回对话' : 'Back to chat'] })] }), previous && _jsxs("div", { className: "ig-vs-handoff", role: "status", children: [_jsx("span", { children: reference && !shots ? zh ? '已带入参考图' : 'Reference loaded' : shots ? zh ? '已带入 ' + shots.length + ' 段分镜' : shots.length + ' shots loaded'
                                            : zh ? '已带入视频设置' : 'Video settings loaded' }), _jsxs("small", { children: [size, total ? ' · ' + total + 's' : ''] }), _jsx("button", { type: "button", onClick: () => {
                                            setPlan(previous.plan);
                                            setCustom(undefined);
                                            change(previous.draft);
                                        }, children: zh ? '撤销' : 'Undo' })] }), _jsxs("div", { className: "ig-vs-settings", children: [_jsx("input", { ref: referenceInput, type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true, onChange: event => { const file = event.target.files?.[0]; event.target.value = ''; void addReferenceFile(file, pick); } }), _jsxs("div", { className: "ig-modes", children: [_jsxs("button", { type: "button", "aria-pressed": !shots, onClick: () => change(repartition(draft, total ? [Math.min(total, range.max)] : [], zh)), children: [_jsx(Film, { size: 15 }), zh ? '单段' : 'Single'] }), _jsxs("button", { type: "button", "aria-pressed": !!shots, onClick: () => shots ? edit(true) : change(repartition(draft, multiTimes, zh)), children: [_jsx(PanelsTopLeft, { size: 15 }), zh ? '分镜' : 'Storyboard'] })] }), _jsxs("label", { children: [zh ? '生成渠道' : 'Channel', _jsxs("select", { disabled: !channels?.length, value: current?.id ?? '', onChange: event => setChannel(event.target.value), children: [!current && _jsx("option", { value: "", children: channels?.length ? (zh ? '请选择生成渠道' : 'Choose a channel') : channels ? (zh ? '未配置渠道' : 'No channels') : (zh ? '加载中…' : 'Loading…') }), channels?.map(c => _jsxs("option", { value: c.id, children: [c.label, " \u00B7 ", c.model] }, c.id))] })] }), channels && !current?.configured && _jsx("div", { role: "note", children: preferred && !current
                                            ? zh ? '原生成渠道已不可用，请重新选择。' : 'The original channel is unavailable. Choose another.'
                                            : !current && channels.length > 1
                                                ? zh ? '请为本次生成选择视频渠道，或在设置中指定默认渠道。' : 'Choose a video channel for this request or set a default in settings.'
                                                : zh ? '请在插件设置中为一个渠道或厂商填写视频模型、地址和 API Key。' : 'Set a video model, address and API key for a channel or provider in the plugin settings.' }), _jsx("div", { className: "ig-modes ig-frame-modes", children: modeOptions.map(option => _jsx("button", { type: "button", "aria-pressed": frameMode === option.id, disabled: !option.enabled && frameMode !== option.id, title: option.enabled ? undefined : option.reason, onClick: () => chooseMode(option.id), children: option.label }, option.id)) }), modeReason && _jsx("div", { role: "note", children: modeReason }), modeMissing && _jsx("div", { role: "note", children: zh ? '这个模式还需要添加图片，添加后才能生成。' : 'This mode still needs an image before you can generate.' }), slots.map(slot => _jsxs("div", { className: "ig-vs-reference", children: [_jsx("button", { type: "button", title: zh ? '预览图片' : 'Preview image', onClick: () => { select(''); edit(false); }, children: _jsx("img", { src: thumbUrlFor(draft[slot], 128), alt: slotLabel(slot), onLoad: () => setUnreadable(''), onError: e => fallbackImage(e.currentTarget) }, draft[slot].attachmentId) }), _jsxs("div", { children: [_jsx("strong", { children: slotTitle(slot) }), _jsx("small", { children: slotHint(slot) })] }), _jsx("button", { type: "button", onClick: () => removeSlot(slot), children: zh ? '移除' : 'Remove' })] }, slot)), imageIssue && _jsx("div", { role: "alert", children: imageIssue }), missingSlot && _jsxs("div", { className: "ig-vs-reference-add", children: [_jsxs("button", { type: "button", disabled: referenceBusy, onClick: () => { setPick({ slot: missingSlot }); referenceInput.current?.click(); }, children: [referenceBusy ? _jsx(LoaderCircle, { className: "ig-vs-spin", size: 14 }) : _jsx(Sparkles, { size: 14 }), missingSlot === 'lastFrame' ? (zh ? '添加尾帧' : 'Add last frame')
                                                        : missingSlot === 'firstFrame' ? (zh ? '添加首帧' : 'Add first frame')
                                                            : (zh ? '添加参考图' : 'Add reference image')] }), _jsx("small", { children: missingSlot === 'reference'
                                                    ? (zh ? '也可以直接 Ctrl+V 粘贴。当前图片会随提示词发送，暂不保证严格首帧。' : 'You can also paste with Ctrl+V. The image is sent with the prompt and is not guaranteed to be an exact first frame.')
                                                    : (zh ? '也可以直接 Ctrl+V 粘贴。这一段从这张图开始。' : 'You can also paste with Ctrl+V. The clip starts on this image.') })] }), _jsxs("label", { children: [shots ? zh ? '公共提示词' : 'Shared prompt' : zh ? '提示词' : 'Prompt', _jsx("textarea", { ref: editor, rows: 4, maxLength: 8000, value: prompt, onChange: e => change({ ...draft, prompt: e.target.value }), placeholder: zh ? '描述主体、动作、环境和镜头运动…' : 'Subject, action, setting and camera movement…', onKeyDown: e => {
                                                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                                        e.preventDefault();
                                                        void submit();
                                                    }
                                                } })] }), _jsxs("div", { className: "ig-vs-count", children: [asset && !board && !onReturn ? _jsx("button", { type: "button", onClick: () => usePrompt(previewPrompt), children: zh ? '仅复用提示词' : 'Use prompt only' })
                                                : _jsx("button", { type: "button", onClick: () => usePrompt(example), children: zh ? '填入示例' : 'Use example' }), prompt.length, " / 8000"] }), _jsxs("fieldset", { children: [_jsx("legend", { children: zh ? '画面比例' : 'Aspect ratio' }), _jsx("div", { children: VIDEO_RATIOS.filter(ratio => current?.provider !== 'google' || ratio === '16:9' || ratio === '9:16').map(ratio => _jsxs("button", { type: "button", "aria-pressed": size === ratio, onClick: () => change({ ...draft, size: ratio }), children: [_jsx("i", { style: { aspectRatio: ratio.replace(':', '/'), width: ratio === '9:16' ? 9 : 15 } }), ratio] }, ratio)) })] }), _jsx(DurationPicker, { ...props, custom: custom, setCustom: setCustom }, current?.id), shots && !board && _jsxs("button", { type: "button", className: "ig-edit-shots", onClick: () => edit(true), children: [_jsx(PanelsTopLeft, { size: 14 }), zh ? '编辑分镜' : 'Edit shots', " \u00B7 ", shotSeconds?.join(' + '), "s"] }), invalid === 'ratio' && current?.provider === 'google' && _jsx("div", { role: "alert", children: zh ? 'Gemini Omni 只支持 16:9 或 9:16，请重新选择画面比例。' : 'Gemini Omni supports only 16:9 or 9:16. Choose one of them.' }), invalid === 'time' && _jsx("div", { role: "alert", children: zh ? '时长超出当前模型范围，请调整秒数或分镜数。' : 'Adjust the duration or number of shots for this model.' }), invalid === 'shot' && _jsx("div", { role: "alert", children: zh ? '请为每段填写 1–2000 字的描述。' : 'Provide 1–2000 characters per shot.' }), tracked.error && _jsx("button", { type: "button", onClick: tracked.reload, children: zh ? '重新查询任务' : 'Check task again' }), (error || failure) && _jsx("div", { role: "alert", children: error || failure })] }), _jsxs("footer", { children: [_jsx("small", { children: pendingChange ? (zh ? '请应用自定义时长，或收起取消' : 'Apply or close custom duration first') : shots ? (shotFrames.supported
                                            ? (zh ? '各段独立生成后拼接；给每镜设首帧，衔接会更稳。' : 'Joined clips may differ in motion. A first frame per shot keeps them closer.')
                                            : (zh ? '各段独立生成后拼接，动作可能不连续。' : 'Joined clips may differ in motion.')) : (zh ? '实际时长以成片为准，按渠道计费' : 'Actual length and cost depend on the provider.') }), onReturn && initialPlan && _jsx("button", { className: "ig-save", type: "button", disabled: !ready, onClick: () => void submit(false), children: zh ? '保存并返回对话' : 'Save and return to chat' }), _jsxs("button", { disabled: !ready, type: "submit", children: [_jsx(Sparkles, { size: 16 }), duplicate ? (zh ? '此视频正在生成' : 'Already generating') : submitting ? (zh ? '正在提交…' : 'Submitting…')
                                                : shots ? (zh ? '生成 ' + requests + ' 段 · ' + requests + ' 次请求' : 'Generate · ' + requests + ' requests') : (zh ? '生成视频' : 'Generate video')] })] })] })] })] });
}
//# sourceMappingURL=video-studio.js.map