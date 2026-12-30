import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { imageUrlFor, thumbUrlFor } from '../shared.js';
/** Try the original once when the thumbnail is missing. Never select an unreadable attachment. */
export function ImageChoice({ attachment, width, title, zh, disabled, className, choose, upload, children }) {
    const [state, setState] = useState('thumb');
    const missing = state === 'missing';
    const hint = zh ? '图片暂不可用，点击重新上传' : 'Image unavailable. Click to upload again.';
    return _jsx("button", { type: "button", className: className, disabled: disabled, title: missing ? hint : title, onClick: missing ? upload : choose, children: missing ? _jsxs("span", { className: "ig-image-missing", children: [_jsx(ImageOff, { size: 18 }), zh ? '图片暂不可用' : 'Image unavailable', _jsx("u", { children: zh ? '重新上传' : 'Upload again' })] }) : _jsxs(_Fragment, { children: [_jsx("img", { loading: "lazy", src: state === 'thumb' ? thumbUrlFor(attachment, width) : imageUrlFor(attachment), alt: title, onError: () => setState(state === 'thumb' ? 'original' : 'missing') }), children] }) });
}
//# sourceMappingURL=image-choice.js.map