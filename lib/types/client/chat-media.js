import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { ChevronsLeftRight, Images, TriangleAlert } from 'lucide-react';
import { imageUrlFor } from '../shared.js';
import { usePluginLanguage } from './plugin-i18n.js';
import { ChatGrid, pictureSlots } from './chat-picture-grid.js';
function requested(block) {
    if (!('argsRaw' in block) || !block.argsRaw)
        return 1;
    try {
        const args = JSON.parse(block.argsRaw);
        return Array.isArray(args?.prompts) ? Math.max(1, Math.min(args.prompts.length, 10)) : 1;
    }
    catch {
        return 1;
    }
}
/** Track time on screen, never infer completed work or a percentage. */
export function Elapsed({ since }) {
    const [start] = useState(() => since && since > 1e12 && since <= Date.now() ? since : Date.now());
    const [seconds, set] = useState(0);
    useEffect(() => {
        const timer = window.setInterval(() => set(Math.max(0, Math.floor((Date.now() - start) / 1000))), 1000);
        return () => window.clearInterval(timer);
    }, [start]);
    return _jsxs("span", { className: "ig-chat-clock", "aria-hidden": "true", children: [Math.floor(seconds / 60), ":", String(seconds % 60).padStart(2, '0')] });
}
export function ImagePending({ block, locale, error, failures }) {
    const zh = usePluginLanguage(locale) === 'zh';
    const count = requested(block);
    if (error || failures?.length || 'kind' in block)
        return _jsxs("div", { className: "ig-chat", children: [error ? _jsxs("details", { className: "ig-chat-error", children: [_jsxs("summary", { children: [_jsx(TriangleAlert, { size: 15 }), zh ? '图片生成失败' : 'Image generation failed'] }), error] })
                    : _jsx("span", { className: "ig-chat-error", children: zh ? '没有可展示的图片' : 'No images available' }), !!failures?.length && _jsx(ChatGrid, { slots: pictureSlots([], failures), current: -1, zh: zh, compact: false, select: () => { } })] });
    return _jsxs("div", { className: "ig-chat ig-chat-pending", role: "status", children: [_jsx(Images, { size: 16 }), zh ? '正在生成 ' + count + ' 张图片' : 'Generating ' + count + (count === 1 ? ' image' : ' images'), _jsx(Elapsed, { since: 'time' in block ? block.time : undefined })] });
}
export function VersionCompare({ original, url, version, zh }) {
    const [amount, move] = useState(50);
    const [missing, fail] = useState(false);
    if (missing)
        return _jsx("div", { role: "alert", children: zh ? '原图不可用' : 'Original unavailable' });
    return _jsxs("div", { className: "ig-compare", children: [_jsx("img", { src: url, alt: 'V' + version }), _jsx("img", { src: imageUrlFor(original), alt: zh ? '原图' : 'Original', onError: () => fail(true), style: { clipPath: 'inset(0 ' + (100 - amount) + '% 0 0)' } }), _jsx("span", { children: zh ? '原图' : 'Original' }), _jsxs("span", { children: ["V", version] }), _jsx("div", { style: { left: amount + '%' }, children: _jsx(ChevronsLeftRight, { size: 17 }) }), _jsx("input", { type: "range", min: "0", max: "100", value: amount, onChange: e => move(Number(e.target.value)), "aria-label": zh ? '拖动对比原图和新版' : 'Compare with original' })] });
}
//# sourceMappingURL=chat-media.js.map