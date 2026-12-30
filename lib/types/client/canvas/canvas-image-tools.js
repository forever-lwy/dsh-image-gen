import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Columns2, ImagePlus, SlidersHorizontal, X } from 'lucide-react';
import { STUDIO_MAX_REFERENCES, thumbUrlFor } from '../../shared.js';
import { studioProfileLabel } from '../studio-helpers.js';
import { WatermarkControl } from '../watermark-control.js';
import { readGalleryImageDrop } from '../tl/gallery-image-transfer.js';
import { CanvasDialog, PickImage } from './canvas-dialog.js';
import { compareOutput } from './canvas-output.js';
export function useReferenceInput(picker, key, current, total, update) {
    const zh = picker.lang === 'zh';
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const generation = useRef(0);
    useEffect(() => {
        setBusy(false);
        setError('');
        return () => { generation.current++; };
    }, [key]);
    async function add(sources) {
        if (busy || !sources.length)
            return;
        setError('');
        if (total + sources.length > STUDIO_MAX_REFERENCES) {
            setError(zh ? '最多添加 5 张参考图（含连线）' : 'Use up to five references including connected nodes');
            return;
        }
        const token = ++generation.current;
        setBusy(true);
        try {
            const refs = await Promise.all(sources.map(async (source) => {
                if (!(source instanceof File)) {
                    if (source.mediaType === 'image/gif')
                        throw new Error(zh ? '参考图不支持 GIF' : 'GIF references are unsupported');
                    return source;
                }
                if (!['image/png', 'image/jpeg', 'image/webp'].includes(source.type))
                    throw new Error(zh ? '请使用 PNG、JPEG 或 WebP 图片' : 'Use PNG, JPEG or WebP');
                return picker.resolveImage(source);
            }));
            if (generation.current === token)
                update([...current, ...refs]);
        }
        catch (e) {
            if (generation.current === token)
                setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            if (generation.current === token)
                setBusy(false);
        }
    }
    return {
        error, busy, add, clearError: () => setError(''),
        onDrop(e) {
            e.preventDefault();
            e.stopPropagation();
            const image = readGalleryImageDrop(e.dataTransfer);
            void add(image ? [image.attachment] : [...e.dataTransfer.files]);
        },
        onPaste(e) {
            const images = [...e.clipboardData.files].filter(file => file.type.startsWith('image/'));
            if (images.length) {
                e.preventDefault();
                e.stopPropagation();
                void add(images);
            }
        },
    };
}
export function ImageTools({ picker, choices, active, base, output, refs, seed, locked, promptReady, update, compare, add }) {
    const { lang } = picker;
    const zh = lang === 'zh';
    const [panel, setPanel] = useState();
    const [selection, choose] = useState([]);
    const [search, filter] = useState('');
    const close = () => setPanel(undefined);
    const settings = base?.imageSettings ?? {};
    const gif = settings.gif;
    const patch = (value) => update({ imageSettings: { ...settings, ...value } });
    const rows = panel === 'compare' && base ? choices.map(choice => {
        const name = studioProfileLabel(choice.profile, lang) + ' · ' + choice.label;
        return { id: JSON.stringify([choice.target, choice.model]), name, target: compareOutput(choice, base, refs, zh) };
    }) : [];
    const selected = rows.filter(row => selection.includes(row.id));
    const ready = promptReady && selected.length >= 2 && selected.every(row => row.target && !row.target.issue);
    const advanced = zh ? '高级参数' : 'Output settings';
    const compareLabel = zh ? '多模型对比' : 'Compare models';
    const reference = zh ? '添加参考图' : 'Add reference';
    return _jsxs(_Fragment, { children: [_jsxs("button", { type: "button", title: reference, "aria-label": reference, disabled: locked || refs >= STUDIO_MAX_REFERENCES, onClick: () => setPanel('images'), children: [_jsx(ImagePlus, { size: 15 }), _jsx("span", { children: zh ? '参考图' : 'Reference' })] }), _jsxs("button", { type: "button", title: advanced, "aria-label": advanced, disabled: locked || !active, onClick: () => setPanel('settings'), children: [_jsx(SlidersHorizontal, { size: 15 }), _jsx("span", { children: zh ? '参数' : 'Settings' })] }), choices.length > 1 && _jsxs("button", { type: "button", title: compareLabel, "aria-label": compareLabel, disabled: locked || output.single, onClick: () => {
                    choose([active, choices.find(c => c !== active)].filter(Boolean).map(c => JSON.stringify([c.target, c.model])));
                    filter('');
                    setPanel('compare');
                }, children: [_jsx(Columns2, { size: 15 }), _jsx("span", { children: zh ? '对比' : 'Compare' })] }), panel === 'images' && _jsx(PickImage, { picker: picker, close: close, onPick: img => { close(); void add([img]); } }), panel === 'settings' && active && _jsxs(CanvasDialog, { lang: lang, label: advanced, variant: "options", onClose: close, children: [_jsxs("div", { className: "ig-create-body", children: [_jsxs("div", { className: "ig-create-meta", children: [studioProfileLabel(active.profile, lang), " \u00B7 ", active.label, " \u00B7 ", base?.ratio] }), active.profile.provider === 'openai' && output.resolutions.length > 0 && _jsxs("label", { children: [zh ? '像素分辨率' : 'Resolution', _jsx("select", { value: output.resolution, onChange: e => patch({ resolution: e.target.value }), children: output.resolutions.map(opt => _jsx("option", { value: opt.value, children: opt.label }, opt.value)) })] }), !!active.profile.generationQualityOptions?.length && active.profile.provider === 'openai-compat' &&
                                _jsxs("label", { children: [zh ? '生成质量' : 'Generation quality', _jsx("select", { value: output.generationQuality, onChange: e => patch({ generationQuality: e.target.value }), children: active.profile.generationQualityOptions.map(opt => _jsx("option", { value: opt.value, children: opt.label }, opt.value)) })] }), _jsx(WatermarkControl, { capability: output.watermark, lang: lang, value: settings.watermark ?? 'default', onChange: watermark => patch({ watermark }) }), output.seedEnabled && _jsxs(_Fragment, { children: [_jsxs("label", { children: [zh ? '固定种子' : 'Seed', _jsx("input", { inputMode: "numeric", value: settings.seed ?? '', placeholder: zh ? '留空随机生成' : 'Random', onChange: e => patch({ seed: e.target.value }) })] }), seed !== undefined && _jsxs("button", { type: "button", onClick: () => patch({ seed: String(seed) }), children: [zh ? '复用上次种子 ' : 'Use previous seed ', seed] })] }), output.gifEnabled && _jsxs(_Fragment, { children: [_jsxs("label", { className: "ig-create-check", children: [_jsx("input", { type: "checkbox", checked: !!gif, onChange: e => patch({ gif: e.target.checked ? { frames: '8', duration: '100' } : undefined }) }), zh ? '输出 GIF 动图' : 'Generate GIF'] }), gif && _jsxs("div", { className: "ig-create-pair", children: [_jsxs("label", { children: [zh ? '帧数' : 'Frames', _jsx("input", { type: "number", min: 2, max: 16, value: gif.frames, onChange: e => patch({ gif: { ...gif, frames: e.target.value } }) })] }), _jsxs("label", { children: [zh ? '每帧毫秒数' : 'Frame duration (ms)', _jsx("input", { type: "number", min: 20, step: 10, max: 2000, value: gif.duration, onChange: e => patch({ gif: { ...gif, duration: e.target.value } }) })] })] })] }), output.issue && _jsx("div", { role: "alert", children: output.issue })] }), _jsxs("footer", { children: [_jsx("button", { type: "button", onClick: () => update({ imageSettings: undefined }), children: zh ? '恢复默认' : 'Reset' }), _jsx("button", { type: "button", className: "is-primary", onClick: close, children: zh ? '完成' : 'Done' })] })] }), panel === 'compare' && _jsxs(CanvasDialog, { lang: lang, label: compareLabel, variant: "options", onClose: close, children: [_jsxs("div", { className: "ig-create-body", children: [_jsx("input", { type: "search", placeholder: zh ? '搜索模型或渠道' : 'Search models and channels', value: search, onChange: e => filter(e.target.value) }), _jsx("div", { className: "ig-create-list", children: rows.filter(row => row.name.toLowerCase().includes(search.trim().toLowerCase())).map(({ id, name, target }) => _jsxs("label", { className: "ig-create-check", children: [_jsx("input", { type: "checkbox", checked: selection.includes(id), onChange: e => choose(e.target.checked ? [...selection, id] : selection.filter(v => v !== id)) }), _jsxs("span", { children: [name, _jsx("small", { children: target?.issue || [target?.options.ratio, target?.options.quality, target?.options.imageSettings?.resolution, target?.options.imageSettings?.generationQuality].filter(Boolean).join(' · ') })] })] }, id)) }), _jsx("small", { children: !promptReady ? (zh ? '请先填写提示词' : 'Enter a prompt first') : zh ? '同一提示词与参考图，每个模型生成一张，分别计费。' : 'One separately billed image per model with shared prompt and references.' })] }), _jsxs("footer", { children: [_jsxs("span", { children: [zh ? '已选 ' : 'Selected ', selected.length] }), _jsx("button", { type: "button", className: "is-primary", disabled: !ready || locked, onClick: () => { close(); compare(selected.map(row => row.target.options)); }, children: zh ? '对比生成 ' + selected.length + ' 张' : 'Generate ' + selected.length + ' images' })] })] })] });
}
export function InputImages({ images, update, zh, locked }) {
    return _jsx("div", { className: "ig-create-thumbs", children: images.map((image, i) => _jsxs("span", { children: [_jsx("img", { src: thumbUrlFor(image, 96), alt: (zh ? '参考图 ' : 'Reference ') + (i + 1) }), i > 0 && _jsx("button", { type: "button", disabled: locked, "aria-label": (zh ? '前移参考图 ' : 'Move left ') + (i + 1), onClick: () => {
                        const next = [...images];
                        next.splice(i - 1, 0, ...next.splice(i, 1));
                        update(next);
                    }, children: _jsx(ArrowLeft, { size: 11 }) }), _jsx("button", { type: "button", disabled: locked, "aria-label": (zh ? '移除参考图 ' : 'Remove reference ') + (i + 1), onClick: () => update(images.filter((_, index) => index !== i)), children: _jsx(X, { size: 11 }) })] }, i)) });
}
//# sourceMappingURL=canvas-image-tools.js.map