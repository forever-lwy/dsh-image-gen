import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Film, ImagePlus, X } from 'lucide-react';
import { thumbUrlFor, videoUrl } from '../../shared.js';
import { videoCapability } from '../../video-capabilities.js';
import { durationRange, splitDuration, totalSeconds } from '../../video-plan.js';
import { lintStoryboard } from '../../video-lint.js';
import { DurationPicker, ShotBoard, repartition } from '../video-board.js';
import { VIDEO_BOARD_STYLE } from '../video-board-style.js';
import { grabVideoFrame } from '../frame-grab.js';
import { planRequest } from '../video-studio-state.js';
import { draftFromInput, reusableShots, videoIssue } from './canvas-output.js';
import { CanvasDialog, PickImage } from './canvas-dialog.js';
export function CanvasStoryboard({ picker, input, channel, planId, reuse, initialBoard, linked, apply, close }) {
    const zh = picker.lang === 'zh';
    const range = durationRange(channel.provider, channel.model);
    const cap = channel.capabilities ?? videoCapability(channel.provider, channel.model);
    const supports = !!cap && cap.frames !== 'none';
    const startBoard = (value) => {
        const seconds = Number(value.seconds) || 5;
        const times = splitDuration(range, 2 * seconds, 2) ?? [range.min, range.min];
        return repartition(value, times, zh);
    };
    const [draft, setDraft] = useState(() => initialBoard && !input.shots && !input.lastFrame && !linked.lastFrame ? startBoard(input) : input);
    const [custom, setCustom] = useState();
    const [target, pick] = useState();
    const [clips, setClips] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [origins, setOrigins] = useState({});
    const total = totalSeconds(draft);
    const issue = videoIssue({ ...draft, prompt: draft.prompt.trim() || '-' }, channel, zh, linked);
    const pending = custom !== undefined && Number(custom) !== total;
    const reused = reusableShots(reuse, draft, channel.model);
    const previous = (i) => clips.find(clip => clip.shotIndex === i);
    useEffect(() => {
        if (!planId)
            return;
        let active = true;
        void planRequest(planId, { action: 'read' }).then(plan => {
            if (active)
                setClips(plan.task?.clips ?? []);
        }).catch(() => { });
        return () => { active = false; };
    }, [planId]);
    const frame = (slot, image) => {
        setDraft(prev => {
            const next = { ...prev };
            if (typeof slot === 'number') {
                if (prev.shots?.[slot] === undefined)
                    return prev;
                const frames = prev.shots.map((_, i) => i === slot ? image ?? null : prev.shotFrames?.[i] ?? null);
                if (frames.some(Boolean))
                    next.shotFrames = frames;
                else
                    delete next.shotFrames;
            }
            else if (image)
                next[slot] = image;
            else
                delete next[slot];
            return next;
        });
    };
    async function continueShot(index) {
        const clip = previous(index);
        if (!clip)
            return;
        setBusy(true);
        setError('');
        try {
            const { blob } = await grabVideoFrame(videoUrl(clip.id));
            const image = await picker.resolveImage(new File([blob], 'tail.jpg', { type: blob.type }));
            setOrigins(prev => ({ ...prev, [image.attachmentId]: clip.id }));
            frame(index, image);
        }
        catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause));
        }
        finally {
            setBusy(false);
        }
    }
    const frames = {
        supported: !draft.reference && (supports || !!draft.shotFrames?.some(Boolean)),
        busy, upload: pick, frameOf: i => draft.shotFrames?.[i] ?? undefined, clear: i => frame(i),
        canContinue: i => !!previous(i), fromPrevious: i => { void continueShot(i); },
        stale: i => {
            const ref = draft.shotFrames?.[i];
            return !!ref && !!origins[ref.attachmentId] && origins[ref.attachmentId] !== previous(i)?.id;
        },
    };
    const slot = (id, label, enabled) => {
        const image = draft[id];
        if (id !== 'reference' && linked[id] && !image)
            return _jsx("div", { className: "ig-create-slot", children: _jsxs("button", { type: "button", disabled: true, children: [label, zh ? '已连接' : ' connected'] }) });
        if (!image && !enabled)
            return null;
        return _jsxs("div", { className: "ig-create-slot", children: [_jsxs("button", { type: "button", disabled: busy, onClick: () => pick(id), children: [image ? _jsx("img", { src: thumbUrlFor(image, 100), alt: "" }) : _jsx(ImagePlus, { size: 16 }), label] }), image && _jsx("button", { type: "button", "aria-label": (zh ? '移除' : 'Remove ') + label, onClick: () => frame(id), children: _jsx(X, { size: 14 }) })] });
    };
    const update = (next) => { setDraft(next); setCustom(undefined); };
    const props = { zh, input: draft, range, update };
    return _jsxs(CanvasDialog, { lang: picker.lang, variant: "story", label: zh ? '镜头与分镜' : 'Shots and timing', onClose: close, children: [_jsx("style", { children: VIDEO_BOARD_STYLE }), _jsx("div", { className: "ig-vs ig-create-board", children: _jsxs("div", { className: "ig-create-board-grid", "data-multi": !!draft.shots, children: [_jsxs("div", { className: "ig-create-body", children: [_jsxs("div", { className: "ig-create-meta", children: [channel.label, " \u00B7 ", channel.model, " \u00B7 ", input.size] }), _jsxs("div", { className: "ig-create-pair", children: [_jsx("button", { type: "button", "aria-pressed": !draft.shots, disabled: busy || !draft.shots, onClick: () => update({ prompt: draft.prompt, size: draft.size, provider: channel.provider,
                                                ...(draft.channel && { channel: draft.channel }), ...(draft.firstFrame && { firstFrame: draft.firstFrame }),
                                                ...(draft.reference && { reference: draft.reference }), seconds: String(draft.shotSeconds?.[0] ?? range.min) }), children: zh ? '单镜头' : 'Single clip' }), _jsx("button", { type: "button", "aria-pressed": !!draft.shots, disabled: busy || !!draft.lastFrame || linked.lastFrame, onClick: () => { if (!draft.shots)
                                                update(startBoard(draft)); }, children: zh ? '多镜头' : 'Storyboard' })] }), _jsxs("label", { children: [zh ? '全局提示词' : 'Global prompt', _jsx("textarea", { rows: 3, maxLength: 8000, placeholder: zh ? '写下主体、场景和整体风格…' : 'Subject, setting and style…', value: draft.prompt, onChange: e => setDraft({ ...draft, prompt: e.target.value }) })] }), (linked.firstFrame || linked.lastFrame) && _jsx("small", { children: zh ? '更换已连接的图片前，请先在画布上解除对应连线。' : 'Detach a linked frame on the canvas to replace it.' }), _jsxs("div", { className: "ig-create-slots", children: [slot('firstFrame', zh ? '首帧' : 'First', supports && !draft.reference), slot('lastFrame', zh ? '尾帧' : 'Last', cap?.frames === 'first-last' && !draft.reference && !draft.shots), slot('reference', zh ? '参考图' : 'Reference', !linked.firstFrame && !linked.lastFrame && !!cap?.reference && !draft.firstFrame && !draft.lastFrame && !draft.shotFrames?.some(Boolean))] }), draft.lastFrame && _jsx("small", { children: zh ? '移除尾帧后可编排多镜头' : 'Remove the last frame to add shots' }), _jsx(DurationPicker, { ...props, custom: custom, setCustom: setCustom }), (error || issue) && _jsx("div", { role: "alert", children: error || issue })] }), draft.shots && draft.shotSeconds && _jsx("fieldset", { className: "ig-create-timeline", disabled: busy, children: _jsx(ShotBoard, { ...props, reused: reused, frames: frames, issues: lintStoryboard(draft, range) }) })] }) }), _jsxs("footer", { children: [_jsxs("span", { children: [_jsx(Film, { size: 14 }), draft.shots?.length ?? 1, " ", zh ? '镜' : 'clips', " \u00B7 ", total || 'Auto', total ? 's' : ''] }), _jsx("button", { type: "button", onClick: close, children: zh ? '取消' : 'Cancel' }), _jsx("button", { type: "button", className: "is-primary", disabled: !!issue || pending || busy, onClick: () => apply(draftFromInput(draft, channel.model)), children: zh ? '应用到画布' : 'Apply to canvas' })] }), target !== undefined && _jsx(PickImage, { picker: picker, close: () => pick(undefined), onPick: image => { frame(target, image); pick(undefined); } })] });
}
//# sourceMappingURL=canvas-storyboard.js.map