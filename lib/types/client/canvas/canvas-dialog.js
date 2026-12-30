import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { CanvasImagePicker } from './canvas-image-picker.js';
export function CanvasDialog({ label, onClose, children, variant, lang }) {
    const ref = useRef(null);
    useEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        return () => { dialog.close(); };
    }, []);
    return _jsx("dialog", { ref: ref, "aria-label": label, className: 'ig-create-dialog ig-create-' + variant, onCancel: e => { e.preventDefault(); onClose(); }, onKeyDown: e => e.stopPropagation(), onPointerDown: e => { e.stopPropagation(); if (e.target === e.currentTarget)
            onClose(); }, children: _jsxs("div", { className: "ig-create-inner", children: [_jsxs("header", { className: "ig-create-title", children: [_jsx("strong", { children: label }), _jsx("button", { type: "button", className: "ig-create-icon", "aria-label": lang === 'zh' ? '关闭' : 'Close', onClick: onClose, children: _jsx(X, { size: 16 }) })] }), children] }) });
}
export function PickImage({ picker, onPick, close }) {
    const zh = picker.lang === 'zh';
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const ref = useRef(null);
    async function resolve(source) {
        if (busy)
            return;
        setBusy(true);
        try {
            const image = await picker.resolveImage(source);
            if (ref.current)
                onPick(image);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setBusy(false);
        }
    }
    return _jsxs(CanvasDialog, { lang: picker.lang, label: zh ? '选择图片' : 'Choose image', variant: "pick", onClose: close, children: [_jsx("div", { ref: ref, className: "ig-create-pick-content", children: busy ? _jsxs("div", { role: "status", children: [_jsx(ImagePlus, { size: 18 }), zh ? '正在读取图片…' : 'Loading image…'] }) :
                    _jsx(CanvasImagePicker, { lang: picker.lang, canvasImages: picker.canvasImages, onClose: close, onPickAttachment: attachment => onPick(attachment), onUploadFile: file => void resolve(file), onPickCanvasImage: node => void resolve(node) }) }), error && _jsx("p", { role: "alert", children: error })] });
}
//# sourceMappingURL=canvas-dialog.js.map