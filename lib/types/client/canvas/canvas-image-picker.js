import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Compact in-app reference image picker for Character / Style cards (`PromptNode`).
 * Lets users pick directly from the plugin Gallery (with Favorites filter),
 * images already on the canvas (generated images, grabbed video frames, baked
 * sketches), or optionally upload a local file.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, ImagePlus, Layers, Library, Upload, X } from 'lucide-react';
import { thumbUrlFor } from '../../shared.js';
import { ImageChoice } from '../image-choice.js';
import { getGalleryItems } from '../gallery-store.js';
import { pickLocaleText } from '../locale-language.js';
function canvasNodeThumb(node) {
    if (node.data.src.length > 0)
        return node.data.src;
    if (node.data.attachment !== undefined)
        return thumbUrlFor(node.data.attachment, 160);
    return '';
}
export const CanvasImagePicker = ({ lang, canvasImages, onPickAttachment, onPickCanvasImage, onUploadFile, onClose, }) => {
    const [galleryItems, setGalleryItems] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [tab, setTab] = useState('gallery');
    const [favOnly, setFavOnly] = useState(false);
    const fileInputRef = useRef(null);
    useEffect(() => {
        let active = true;
        void getGalleryItems().then(items => {
            if (!active)
                return;
            const usable = items.filter(item => item.attachment.mediaType !== 'image/gif');
            setGalleryItems(usable);
            setLoaded(true);
            if (usable.length === 0 && canvasImages.length > 0) {
                setTab('canvas');
            }
        }).catch(() => {
            if (!active)
                return;
            setLoaded(true);
            if (canvasImages.length > 0)
                setTab('canvas');
        });
        return () => { active = false; };
    }, [canvasImages.length]);
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);
    const visibleGallery = useMemo(() => favOnly ? galleryItems.filter(item => item.isFavorite === true) : galleryItems, [favOnly, galleryItems]);
    return (_jsx("div", { className: "dsh-ig-rf-picker-backdrop nodrag nopan", onPointerDown: e => {
            e.stopPropagation();
            if (e.target === e.currentTarget)
                onClose();
        }, children: _jsxs("div", { className: "dsh-ig-rf-picker-modal", role: "dialog", "aria-modal": "true", "aria-label": pickLocaleText(lang, { zh: '选择参考图', en: 'Choose reference image' }), children: [_jsxs("div", { className: "dsh-ig-rf-picker-header", children: [_jsxs("div", { className: "dsh-ig-rf-picker-tabs", role: "tablist", children: [_jsxs("button", { type: "button", role: "tab", "aria-selected": tab === 'gallery', className: tab === 'gallery' ? 'is-active' : '', onClick: () => setTab('gallery'), children: [_jsx(Library, { size: 13 }), _jsx("span", { children: pickLocaleText(lang, { zh: `素材库 (${galleryItems.length})`, en: `Gallery (${galleryItems.length})` }) })] }), _jsxs("button", { type: "button", role: "tab", "aria-selected": tab === 'canvas', className: tab === 'canvas' ? 'is-active' : '', onClick: () => setTab('canvas'), children: [_jsx(Layers, { size: 13 }), _jsx("span", { children: pickLocaleText(lang, { zh: `当前画布 (${canvasImages.length})`, en: `Canvas (${canvasImages.length})` }) })] })] }), _jsxs("div", { className: "dsh-ig-rf-picker-header-right", children: [tab === 'gallery' && (_jsxs("button", { type: "button", className: `dsh-ig-rf-picker-fav-toggle${favOnly ? ' is-active' : ''}`, onClick: () => setFavOnly(v => !v), children: [_jsx(Heart, { size: 12, fill: favOnly ? 'currentColor' : 'none' }), _jsx("span", { children: pickLocaleText(lang, { zh: '仅收藏', en: 'Favorites' }) })] })), _jsx("button", { type: "button", className: "dsh-ig-rf-picker-close", "aria-label": pickLocaleText(lang, { zh: '关闭', en: 'Close' }), onClick: onClose, children: _jsx(X, { size: 15 }) })] })] }), _jsx("div", { className: "dsh-ig-rf-picker-body", children: tab === 'gallery' ? (!loaded ? (_jsx("div", { className: "dsh-ig-rf-picker-empty", children: pickLocaleText(lang, { zh: '正在读取素材库…', en: 'Loading gallery…' }) })) : visibleGallery.length === 0 ? (_jsxs("div", { className: "dsh-ig-rf-picker-empty", children: [_jsx(ImagePlus, { size: 24 }), _jsx("span", { children: favOnly
                                    ? pickLocaleText(lang, { zh: '还没有收藏的图片', en: 'No favorite images yet' })
                                    : pickLocaleText(lang, { zh: '素材库暂无可用图片（支持 PNG / JPG / WebP）', en: 'No images in gallery yet' }) })] })) : (_jsx("div", { className: "dsh-ig-rf-picker-grid", children: visibleGallery.map(item => (_jsx(ImageChoice, { attachment: item.attachment, width: 160, zh: lang === 'zh', className: "dsh-ig-rf-picker-tile", title: item.prompt, choose: () => onPickAttachment(item.attachment), upload: () => fileInputRef.current?.click(), children: item.isFavorite && (_jsx("span", { className: "dsh-ig-rf-picker-tile-fav", children: _jsx(Heart, { size: 10, fill: "currentColor" }) })) }, item.id + item.attachment.attachmentId))) }))) : canvasImages.length === 0 ? (_jsxs("div", { className: "dsh-ig-rf-picker-empty", children: [_jsx(ImagePlus, { size: 24 }), _jsx("span", { children: pickLocaleText(lang, { zh: '当前画布还没有图片节点', en: 'No image nodes on canvas yet' }) })] })) : (_jsx("div", { className: "dsh-ig-rf-picker-grid", children: canvasImages.map(node => {
                            const thumb = canvasNodeThumb(node);
                            return (_jsxs("button", { type: "button", className: "dsh-ig-rf-picker-tile", title: node.data.title || node.data.name || node.data.prompt || '', onClick: () => onPickCanvasImage(node), children: [thumb.length > 0 ? _jsx("img", { src: thumb, alt: node.data.title || node.data.name || '' }) : null, _jsx("span", { className: "dsh-ig-rf-picker-tile-label", children: node.data.title || node.data.name || pickLocaleText(lang, { zh: '画布图片', en: 'Image' }) })] }, node.id));
                        }) })) }), _jsxs("div", { className: "dsh-ig-rf-picker-footer", children: [_jsx("input", { ref: fileInputRef, type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true, onChange: e => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file !== undefined)
                                    onUploadFile(file);
                            } }), _jsxs("button", { type: "button", className: "dsh-ig-rf-picker-upload-btn", onClick: () => fileInputRef.current?.click(), children: [_jsx(Upload, { size: 13 }), _jsx("span", { children: pickLocaleText(lang, { zh: '从电脑上传本地图片…', en: 'Upload local file…' }) })] }), _jsx("button", { type: "button", className: "dsh-ig-rf-picker-cancel-btn", onClick: onClose, children: pickLocaleText(lang, { zh: '取消', en: 'Cancel' }) })] })] }) }));
};
//# sourceMappingURL=canvas-image-picker.js.map