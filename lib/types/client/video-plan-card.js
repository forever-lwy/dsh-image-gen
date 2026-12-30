import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { CircleCheck, Clapperboard, PanelsTopLeft, RotateCw, Sparkles } from 'lucide-react';
import { thumbUrlFor } from '../shared.js';
import { durationRange, splitDuration, totalSeconds } from '../video-plan.js';
import { uiLanguage } from './locale-language.js';
import { VideoStudio } from './video-studio.js';
import { planRequest, running, usePlanStatus } from './video-studio-state.js';
import { ShotTimeline } from './video-board.js';
import { VideoResultNode } from './video-view.js';
function meta(event) {
    if (!['tool/result', 'tool/ptc-dispatch'].includes(event.type) || event.data.isError)
        return;
    const data = event.data;
    const info = data.meta;
    let id = info?.planId;
    let revision = info?.revision;
    if (info?.kind !== 'dsh-video-plan') {
        if (data.name !== 'plan_video' || !Array.isArray(data.content))
            return;
        try {
            const value = JSON.parse(data.content.find(b => b?.type === 'text')?.text);
            id = value.card_id ?? value.plan_id;
            revision = value.revision;
        }
        catch {
            return;
        }
    }
    if (typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id) && typeof revision === 'number')
        return { id, revision, seq: event.seq };
}
export const videoPlanDefinition = {
    kind: 'dsh-video-plan', target: 'chat',
    match(event) {
        const plan = meta(event);
        return plan ? { id: plan.id, role: 'start' } : null;
    },
    start(_, { event }) { return meta(event); },
    update({ state }, { event }) { return { ...state, revision: Math.max(state.revision, meta(event).revision) }; },
    buildViewNode({ key, id, state }) {
        return state ? { key, id, kind: 'dsh-video-plan', target: 'chat', location: { kind: 'session' },
            anchorSeq: state.seq, visibility: 'visible', data: state } : null;
    },
};
export function StudioDialog({ zh, initialPlan, initialPrompt, close }) {
    const dialog = useRef(null);
    useEffect(() => {
        const node = dialog.current;
        node.showModal();
        return () => node.close();
    }, []);
    return _jsx("dialog", { ref: dialog, className: "ig-film-dialog", "aria-label": zh ? '视频工作台' : 'Video Studio', onCancel: e => { e.preventDefault(); close(); }, onClick: e => e.stopPropagation(), children: _jsx(VideoStudio, { lang: zh ? 'zh' : 'en', ...(initialPlan ? { initialPlan } : {}), initialPrompt: initialPrompt ?? '', workspaceId: initialPlan?.input.workspaceId, onReturn: close }) });
}
export function VideoPlanCard({ node, locale, sessionId }) {
    const zh = uiLanguage(locale?.getSnapshot?.().active) === 'zh';
    const [editing, setEditing] = useState();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const { plan, reload, error: readError } = usePlanStatus(node.data.id, node.data.revision);
    const [choice, setChoice] = useState();
    useEffect(() => { setChoice(undefined); }, [plan?.revision, plan?.id]);
    if (!plan)
        return _jsx("button", { type: "button", onClick: reload, children: readError || (zh ? '正在读取方案…' : 'Loading draft…') });
    const { input, model, revision, id, task } = plan;
    const range = durationRange(input.provider, model);
    const total = totalSeconds(input);
    const times = choice ?? input.shotSeconds ?? (total ? [total] : []);
    const count = input.shots?.length ?? 1;
    const even = splitDuration(range, total, count);
    const alternate = even && even.length > 1 && even[0] + range.step <= range.max && even[1] - range.step >= range.min
        ? even.map((t, i) => i === 0 ? t + range.step : i === 1 ? t - range.step : t) : undefined;
    const version = choice ? { ...plan, input: { ...input, shotSeconds: choice } } : plan;
    const body = version.input;
    async function run(redo) {
        if (busy)
            return;
        setBusy(true);
        setError('');
        try {
            if (task) {
                const next = await planRequest(id, { action: 'fork', revision, ...(redo === undefined ? {} : { redo }) });
                setEditing(next);
            }
            else {
                const saved = choice ? await planRequest(id, { action: 'save', revision, input: body, model }) : version;
                await planRequest(id, { action: 'generate', revision: saved.revision });
            }
        }
        catch (cause) {
            setError(cause.message);
        }
        finally {
            setBusy(false);
            reload();
        }
    }
    // Finishing accepted upstream work is free, so it is offered before any paid retry.
    async function resume() {
        if (busy)
            return;
        setBusy(true);
        setError('');
        try {
            await planRequest(id, { action: 'resume' });
        }
        catch (cause) {
            setError(cause.message);
        }
        finally {
            setBusy(false);
            reload();
        }
    }
    const done = task?.asset;
    const active = task && running(task);
    const clips = task?.clips ?? [];
    const resumable = !!task?.resumable && !active;
    const missing = task?.error && !resumable && clips.length > 0 && clips.length < count;
    const details = _jsxs(_Fragment, { children: [_jsx("div", { className: "ig-plan-summary", children: input.prompt }), input.shots?.map((text, i) => _jsxs("div", { className: "ig-summary-shot", children: [_jsx("small", { children: String(i + 1).padStart(2, '0') }), _jsx("span", { children: text }), _jsxs("strong", { children: [times[i], "s"] })] }, i))] });
    return _jsxs("section", { className: "dsh-ig-workbench ig-plan-card", children: [_jsxs("div", { className: "ig-film-row", children: [_jsxs("b", { children: [_jsx(Clapperboard, { size: 17 }), zh ? '视频方案' : 'Video plan'] }), done && _jsxs("span", { role: "status", className: "ig-film-complete", children: [_jsx(CircleCheck, { size: 14 }), zh ? '成片已完成' : 'Film ready', " \u00B7 ", done.seconds, "s"] }), _jsxs("small", { children: [model, " \u00B7 ", input.size] })] }), input.reference && _jsxs("div", { className: "ig-film-row", children: [_jsx("img", { src: thumbUrlFor(input.reference, 128), alt: zh ? '参考图' : 'Reference', width: 44, height: 44, style: { objectFit: 'contain', borderRadius: 6 } }), _jsx("small", { children: zh ? '参考图随提示词发送至每一镜' : 'Image reference sent with every shot' })] }), times.length > 0 && _jsx(ShotTimeline, { times: times, zh: zh }), task ? _jsxs("details", { className: "ig-plan-details", children: [_jsx("summary", { children: zh ? '查看生成提示词' : 'View prompts' }), details] }) : details, !task && alternate && even && count <= 4 && !plan.reuse?.length && _jsx("div", { className: "ig-film-row ig-options", children: [even, alternate].map(values => _jsxs("button", { type: "button", disabled: busy, "aria-pressed": times.join() === values.join(), onClick: () => setChoice(values), children: [values.join(' + '), "s"] }, values.join())) }), !task && _jsxs("small", { children: [total ? total + 's · ' : '', count - (plan.reuse?.length ?? 0), " ", zh ? '次生成请求' : 'generation requests', count > 1 && (zh ? ' · 独立生成再拼接，动作可能不连续' : ' · Separate clips may differ in motion')] }), active && _jsxs("div", { role: "status", children: [zh ? '正在生成' : 'Generating', " \u00B7 ", task.finished_shots ?? 0, "/", count] }), missing && _jsxs("div", { role: "status", children: [zh ? '仅完成部分分镜' : 'Partial result', " \u00B7 ", clips.length, "/", count, zh ? '，下方为已完成的片段' : ' · Showing completed clips'] }), resumable && _jsx("div", { role: "status", children: zh ? '上游已受理的任务还可以继续完成，不会再次扣费。' : 'The provider accepted this work. It can be finished without paying again.' }), task && !active && (done || clips.length > 0) && _jsx(VideoResultNode, { input: input, ...(locale ? { locale } : {}), ...(sessionId ? { sessionId } : {}), node: { data: { assets: clips.length ? clips : [done], ...(done && clips.length ? { film: done } : {}), seq: node.data.seq } } }, task.task_id), (error || readError || task?.error) && _jsxs("div", { role: "alert", children: [error || readError || _jsxs("details", { children: [_jsx("summary", { children: zh ? '生成失败 · 查看原因' : 'Generation failed · Details' }), task?.error] }), _jsx("button", { type: "button", onClick: reload, children: zh ? '刷新' : 'Reload' })] }), !active && _jsx("div", { className: "ig-film-row ig-plan-actions", children: task ? _jsxs(_Fragment, { children: [clips.map(c => _jsxs("button", { type: "button", disabled: busy, onClick: () => void run(c.shotIndex - 1), children: [_jsx(RotateCw, { size: 13 }), zh ? '重做第 ' + c.shotIndex + ' 段' : 'Redo ' + c.shotIndex] }, c.id)), _jsx("button", { type: "button", disabled: busy, onClick: () => void run(), children: zh ? '另存为草稿' : 'New version' }), resumable && _jsx("button", { type: "button", className: "ig-primary", disabled: busy, onClick: () => void resume(), children: zh ? '继续完成（不重新生成）' : 'Finish without regenerating' }), missing && _jsx("button", { type: "button", className: "ig-primary", disabled: busy, onClick: () => void run(-1), children: zh ? '补齐缺失片段' : 'Fill gaps' })] }) : _jsxs(_Fragment, { children: [_jsxs("button", { type: "button", disabled: busy, onClick: () => setEditing(version), children: [_jsx(PanelsTopLeft, { size: 15 }), zh ? '去工作台微调' : 'Open in Studio'] }), _jsxs("button", { type: "button", className: "ig-primary", disabled: busy, onClick: () => void run(), children: [_jsx(Sparkles, { size: 15 }), busy ? '…' : zh ? '生成 ' + (count - (plan.reuse?.length ?? 0)) + ' 段' : 'Generate'] })] }) }), editing && _jsx(StudioDialog, { initialPlan: editing, zh: zh, close: () => {
                    setEditing(undefined);
                    setChoice(undefined);
                    reload();
                } })] });
}
//# sourceMappingURL=video-plan-card.js.map