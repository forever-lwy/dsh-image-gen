import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ImagePlus, Lock, Minus, Plus, Trash2, Unlock } from 'lucide-react';
import { thumbUrlFor } from '../shared.js';
import { clipDurations, MAX_SHOTS, shiftDuration, splitDuration, totalSeconds } from '../video-plan.js';
export function repartition(input, times, zh) {
    const { shots, shotSeconds: _times, seconds: _seconds, shotFrames, lastFrame, ...base } = input;
    const prompt = input.prompt;
    if (times.length < 2)
        return {
            ...base, prompt: [prompt, ...shots ?? []].filter(Boolean).join('\n'),
            ...(times[0] ? { seconds: String(times[0]) } : {}), ...(lastFrame ? { lastFrame } : {}),
        };
    const next = times.map((_, i) => shots?.[i] ?? (zh
        ? i === 0 ? '全景交代环境，镜头缓慢推近。' : i === times.length - 1 ? '切入近景，动作自然收束。' : '中景跟随主体，动作逐渐展开。'
        : i === 0 ? 'Wide establishing shot, slowly push in.' : i === times.length - 1 ? 'Cut closer as the action settles.' : 'Medium shot tracking the subject.'));
    if (shots && shots.length > next.length)
        next[next.length - 1] = shots.slice(next.length - 1).join('\n');
    return {
        ...base, shots: next, shotSeconds: times,
        ...(shotFrames ? { shotFrames: times.map((_, i) => shotFrames[i] ?? null) } : {}),
    };
}
export function lintText(issue, zh) {
    if (issue.code === 'dialogue')
        return zh
            ? `台词约需 ${issue.spoken} 秒，超过这一镜的 ${issue.seconds} 秒。`
            : `Spoken lines need about ${issue.spoken}s, more than the ${issue.seconds}s of this shot.`;
    if (issue.code === 'short')
        return zh ? '分镜描述过短，画面容易跑偏。' : 'This shot is very short, so the result may drift.';
    if (issue.code === 'cut')
        return zh ? '这是硬切，而这一镜没有首帧，衔接可能跳。' : 'A hard cut without a first frame may jump.';
    return zh ? `时长贴着模型上限 ${issue.seconds} 秒。` : `Length sits at the model maximum of ${issue.seconds}s.`;
}
export function ShotTimeline({ times, active, select, zh }) {
    let cursor = 0;
    return _jsxs("div", { className: "ig-film-line", children: [times.map((seconds, index) => {
                const start = cursor;
                cursor += seconds;
                const content = _jsxs(_Fragment, { children: [_jsx("span", { children: String(index + 1).padStart(2, '0') }), _jsxs("strong", { children: [seconds, "s"] }), _jsxs("small", { children: [start, "s"] })] });
                const title = (zh ? '分镜 ' : 'Shot ') + (index + 1) + ' · ' + start + '–' + cursor + 's';
                return select ? _jsx("button", { type: "button", title: title, "aria-label": title, "aria-pressed": index === active, style: { flexGrow: seconds }, onClick: () => select(index), children: content }, index)
                    : _jsx("div", { title: title, style: { flexGrow: seconds }, children: content }, index);
            }), _jsxs("em", { children: [cursor, "s"] })] });
}
export function DurationPicker({ zh, range, input, update, custom, setCustom }) {
    const total = totalSeconds(input);
    const target = Number(custom);
    const split = target > 0 ? splitDuration(range, target, input.shots?.length) ?? splitDuration(range, target) : undefined;
    const valid = !!split && split.length >= (input.shots?.length ?? 1);
    const { presets, options } = clipDurations(range, total);
    const count = input.shots?.length;
    function change(times) {
        update(repartition(input, times, zh));
        setCustom(undefined);
    }
    return _jsxs("div", { className: "ig-duration", children: [_jsxs("div", { className: "ig-film-row", children: [_jsx("b", { children: zh ? '目标时长' : 'Target length' }), _jsx("span", { children: total ? total + (zh ? ' 秒' : 's') : zh ? '跟随模型' : 'Auto' })] }), !count && _jsxs("div", { className: "ig-times", children: [_jsx("button", { type: "button", "aria-pressed": !total, onClick: () => change([]), children: zh ? '自动' : 'Auto' }), presets.map(s => _jsxs("button", { type: "button", "aria-pressed": total === s, onClick: () => change([s]), children: [s, "s"] }, s))] }), _jsx("small", { children: range.known ? (zh ? '单段 ' : 'Per clip ') + (range.min === range.max ? range.max : range.step > 1 ? options.join(' / ') : range.min + '–' + range.max) + 's'
                    : zh ? '渠道未声明时长范围，实际以成片为准。' : 'Duration limits unknown. Results may vary.' }), _jsxs("button", { type: "button", className: "ig-extra-time", "aria-expanded": custom !== undefined, onClick: () => setCustom(custom === undefined ? String(total || '') : undefined), children: [zh ? '自定义总时长' : 'Custom duration', _jsx(ChevronDown, { size: 14 })] }), custom !== undefined && _jsxs("div", { className: "ig-target", children: [_jsx("input", { "aria-label": zh ? '总秒数' : 'Total seconds', type: "number", min: "1", max: range.max * MAX_SHOTS, value: custom, onChange: e => setCustom(e.target.value), onKeyDown: e => { if (e.key === 'Enter') {
                            e.preventDefault();
                            if (valid)
                                change(split);
                        } } }), _jsx("span", { children: zh ? '秒' : 's' }), _jsx("button", { type: "button", disabled: !valid, onClick: () => change(split), children: valid && split.length > 1
                            ? zh ? '拆成 ' + split.length + ' 段' : 'Split into ' + split.length : zh ? '应用' : 'Apply' }), custom && !valid && _jsx("small", { children: zh ? '当前分镜数或模型不支持这个总时长。' : 'Incompatible duration or shot count.' }), valid && split.length > 1 && _jsxs("small", { children: [split.join('s + '), "s"] })] })] });
}
export function ShotBoard({ zh, range, input, update, reused, frames, issues }) {
    const [locked, setLocked] = useState(true);
    const [selected, setSelected] = useState(0);
    const times = input.shotSeconds;
    const shots = input.shots;
    const current = Math.min(selected, shots.length - 1);
    const total = totalSeconds(input);
    const add = locked ? splitDuration(range, total, times.length + 1) : [...times, times.at(-1)];
    const remove = locked ? splitDuration(range, total, times.length - 1) : times.filter((_, i) => i !== current);
    const minus = shiftDuration(range, times, current, -range.step, locked);
    const plus = shiftDuration(range, times, current, range.step, locked);
    const frame = frames?.frameOf(current);
    const shotIssues = (issues ?? []).filter(issue => issue.shot === current);
    function move(to) {
        const reordered = [...shots], durations = [...times];
        reordered.splice(to, 0, ...reordered.splice(current, 1));
        durations.splice(to, 0, ...durations.splice(current, 1));
        const moved = input.shotFrames ? [...input.shotFrames] : undefined;
        if (moved)
            moved.splice(to, 0, ...moved.splice(current, 1));
        update({ ...input, shots: reordered, shotSeconds: durations, ...(moved ? { shotFrames: moved } : {}) });
        setSelected(to);
    }
    return _jsxs("div", { className: "ig-board", children: [_jsxs("div", { className: "ig-film-row", children: [_jsxs("b", { children: [zh ? '分镜编排' : 'Storyboard', " ", _jsxs("small", { children: [times.length, " \u00B7 ", total, "s"] })] }), _jsxs("button", { type: "button", "aria-pressed": locked, onClick: () => setLocked(!locked), children: [locked ? _jsx(Lock, { size: 13 }) : _jsx(Unlock, { size: 13 }), zh ? '锁定总长' : 'Lock total'] })] }), _jsx(ShotTimeline, { times: times, active: current, select: setSelected, zh: zh }), _jsxs("div", { className: "ig-film-row ig-shot-tools", children: [_jsxs("b", { children: [zh ? '分镜 ' : 'Shot ', String(current + 1).padStart(2, '0'), reused.includes(current) && _jsxs("small", { children: [_jsx(Check, { size: 12 }), zh ? '复用' : 'Reused'] })] }), _jsxs("div", { className: "ig-step", children: [_jsx("button", { type: "button", "aria-label": zh ? '缩短' : 'Shorten', disabled: !minus, onClick: () => update({ ...input, shotSeconds: minus }), children: _jsx(Minus, { size: 13 }) }), _jsxs("strong", { children: [times[current], "s"] }), _jsx("button", { type: "button", "aria-label": zh ? '延长' : 'Lengthen', disabled: !plus, onClick: () => update({ ...input, shotSeconds: plus }), children: _jsx(Plus, { size: 13 }) })] }), _jsx("button", { type: "button", "aria-label": zh ? '前移' : 'Earlier', disabled: !current, onClick: () => move(current - 1), children: _jsx(ArrowLeft, { size: 15 }) }), _jsx("button", { type: "button", "aria-label": zh ? '后移' : 'Later', disabled: current === times.length - 1, onClick: () => move(current + 1), children: _jsx(ArrowRight, { size: 15 }) }), _jsx("button", { type: "button", "aria-label": zh ? '移除此镜' : 'Remove shot', disabled: !remove, onClick: () => {
                            const remaining = shots.filter((_, i) => i !== current);
                            const remainingFrames = input.shotFrames?.filter((_, i) => i !== current);
                            update(repartition({ ...input, shots: remaining, ...(remainingFrames ? { shotFrames: remainingFrames } : {}) }, remove, zh));
                            setSelected(Math.max(current - 1, 0));
                        }, children: _jsx(Trash2, { size: 14 }) })] }), _jsx("textarea", { rows: 2, maxLength: 2000, "aria-label": zh ? '分镜描述' : 'Shot description', value: shots[current], onChange: e => update({ ...input, shots: shots.map((s, i) => current === i ? e.target.value : s) }) }, current), shotIssues.length > 0 && _jsx("ul", { className: "ig-lint", children: shotIssues.map((issue, index) => _jsx("li", { role: "note", children: lintText(issue, zh) }, index)) }), frames?.supported && _jsxs("div", { className: "ig-shot-frame", children: [frame && _jsx("img", { src: thumbUrlFor(frame, 96), alt: "" }), _jsxs("div", { children: [_jsx("strong", { children: frame ? (zh ? '本镜首帧' : 'First frame') : (zh ? '未设置首帧' : 'No first frame') }), _jsx("small", { children: frames.stale(current)
                                    ? (zh ? '上一镜已重做，这一帧可能对不上。' : 'The previous shot was redone, so this frame may not match.')
                                    : frame ? (zh ? '这一段从这张图开始。' : 'This clip starts on this image.')
                                        : (zh ? '可上传图片，或直接接上一镜的尾帧。' : 'Upload an image, or continue from the previous shot.') })] }), _jsxs("button", { type: "button", disabled: frames.busy, onClick: () => frames.upload(current), children: [_jsx(ImagePlus, { size: 13 }), zh ? '上传' : 'Upload'] }), current > 0 && _jsx("button", { type: "button", disabled: frames.busy || !frames.canContinue(current), onClick: () => frames.fromPrevious(current), children: zh ? '用上一镜尾帧' : 'Use previous tail' }), frame && _jsx("button", { type: "button", disabled: frames.busy, onClick: () => frames.clear(current), children: zh ? '移除' : 'Remove' })] }), _jsxs("div", { className: "ig-film-row", children: [_jsxs("button", { type: "button", className: "ig-add", disabled: !add || times.length >= MAX_SHOTS, onClick: () => { update(repartition(input, add, zh)); setSelected(times.length); }, children: [_jsx(Plus, { size: 14 }), zh ? '添加分镜' : 'Add shot'] }), _jsx("small", { children: locked ? zh ? '相邻段自动调整，增删时均分总长' : 'Lock on · neighbors adjust' : zh ? '各段独立计时' : 'Independent lengths' })] }), _jsxs("div", { className: "ig-overview", children: [_jsx("small", { children: zh ? '镜头清单' : 'Shot list' }), shots.map((shot, index) => {
                        const found = (issues ?? []).filter(issue => issue.shot === index);
                        const title = found.map(issue => lintText(issue, zh)).join('\n');
                        return _jsxs("button", { type: "button", "aria-pressed": current === index, title: title || undefined, onClick: () => setSelected(index), children: [_jsx("b", { children: String(index + 1).padStart(2, '0') }), _jsx("span", { children: shot || (zh ? '待填写' : 'Empty shot') }), _jsxs("small", { children: [times.slice(0, index).reduce((a, b) => a + b, 0), "\u2013", times.slice(0, index + 1).reduce((a, b) => a + b, 0), "s"] }), found.length > 0 && _jsx("i", { className: "ig-lint-dot", role: "img", "aria-label": title })] }, index);
                    })] })] });
}
//# sourceMappingURL=video-board.js.map