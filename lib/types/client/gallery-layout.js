import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig, LayoutGroup, useReducedMotion } from 'motion/react';
import { animate } from 'motion/mini';
import { ArrowUpRight, Grid2X2, Grid3X3, Heart, ImagePlus, SlidersHorizontal, Upload, Video, ChevronRight, FolderOpen, } from 'lucide-react';
import { thumbUrlFor } from '../shared.js';
import { toggleFavoriteGalleryItem, isVideo } from './gallery-store.js';
import { getItemRatio } from './gallery-format.js';
import { Pill } from './studio-motion.js';
const ease = [0.2, 0.78, 0.18, 1];
const spring = { type: 'spring', stiffness: 340, damping: 27 };
export function Shelf({ fav, empty, zh, compact, toggle, filters, search, advanced, actions, filterCount, reset, library, }) {
    const [open, setOpen] = useState(false), id = useId();
    const reduce = useReducedMotion();
    const label = (a, b) => (zh ? a : b);
    return (_jsx(MotionConfig, { reducedMotion: "user", children: _jsx(LayoutGroup, { id: id, children: _jsxs(motion.section, { className: "sa-shelf", initial: reduce ? false : { opacity: 0, y: -10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.38, ease }, children: [_jsxs("div", { className: "sa-top", children: [_jsxs("h2", { children: [fav ? (_jsx(Heart, { fill: "currentColor" })) : (_jsxs("span", { className: "sa-stamp", "aria-hidden": "true", children: [_jsx("i", {}), _jsx("i", {}), _jsx("i", {})] })), fav ? label('我的收藏', 'Favorites') : label('素材库', 'Library')] }), !empty && (_jsxs(_Fragment, { children: [search, _jsx("div", { className: "sa-density", children: [Grid2X2, Grid3X3].map((Icon, k) => {
                                            const active = compact === !!k, name = k ? label('紧凑网格', 'Compact grid') : label('大图网格', 'Large grid');
                                            return (_jsxs("button", { title: name, "aria-label": name, "aria-pressed": active, onClick: () => toggle(!!k), children: [active && _jsx(Pill, { id: "density" }), _jsx(Icon, { size: 16 })] }, k));
                                        }) })] })), fav && (_jsxs("button", { type: "button", className: "sa-link", onClick: library, children: [_jsx(FolderOpen, { size: 15 }), label('浏览素材库', 'Open library'), _jsx(ArrowUpRight, { size: 14 })] }))] }), !empty && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "sa-row", children: [filters, _jsxs("div", { className: "sa-tools", children: [_jsxs("button", { type: "button", className: "sa-filter", "aria-expanded": open, "aria-controls": id, onClick: () => setOpen(!open), children: [_jsx(SlidersHorizontal, { size: 15 }), label('筛选', 'Filters'), filterCount > 0 && _jsx("b", { children: filterCount })] }), actions] })] }), _jsx(AnimatePresence, { initial: false, children: open && (_jsx(motion.div, { className: "sa-drawer", id: id, initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: 'auto' }, exit: { opacity: 0, height: 0 }, transition: { duration: reduce ? 0 : 0.23, ease }, children: _jsxs("div", { children: [advanced, _jsx("button", { type: "button", disabled: !filterCount, onClick: reset, children: label('重置', 'Reset') })] }) })) })] }))] }) }) }));
}
function ratioFor(item) {
    const { width, height } = isVideo(item) ? item : item.attachment;
    const [x, y] = getItemRatio(item).split(':').map(Number);
    const ratio = width > 0 && height > 0 ? width / height : x && y ? x / y : 1;
    return Math.max(0.5, Math.min(2.2, ratio));
}
// Keep DOM order identical to the lightbox and Shift selection order.
export function usePrintRows(rows, fav, compact, limit) {
    const ref = useRef(null), [width, setWidth] = useState(0);
    const populated = !!rows.length;
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || compact)
            return;
        const measure = () => setWidth(el.clientWidth);
        const observer = new ResizeObserver(measure);
        measure();
        observer.observe(el);
        return () => observer.disconnect();
    }, [populated, compact, fav]);
    const sizes = [];
    if (compact || width < 540)
        return { ref, sizes };
    const target = Math.min(fav ? 365 : 280, width / (fav ? 2.25 : 2.9)), gap = 16;
    const ratios = rows.slice(0, limit).map((row) => ratioFor(row.item));
    for (let start = 0; start < ratios.length;) {
        let end = start, sum = 0;
        while (end < ratios.length) {
            const next = ratios[end];
            if (sum > 0 && sum * target + gap * (end - start - 1) + (next * target + gap) / 2 >= width)
                break;
            sum += next;
            end++;
        }
        const full = (width - 0.5 - gap * (end - start - 1)) / sum;
        const height = Math.floor(end === ratios.length ? Math.min(target * 1.1, full) : full);
        for (let k = start; k < end; k++)
            sizes.push({ width: ratios[k] * (end === ratios.length ? Math.min(target * 1.1, full) : full), height });
        start = end;
    }
    return { ref, sizes };
}
// Reuse surviving tiles in their final cells. Projecting their previous positions
// across rows makes unrelated cards intersect when a filter changes row breaks.
export function Tile({ children, index, size, }) {
    const reduce = useReducedMotion(), live = !reduce && index < 28;
    const style = size ? { width: size.width, '--sa-height': size.height + 'px' } : {};
    return (_jsx(motion.div, { className: "sa-tile", style: style, initial: live ? { opacity: 0, y: 8 } : false, animate: { opacity: 1, y: 0 }, transition: { duration: 0.26, delay: Math.min(8, index) * 0.016, ease }, whileHover: reduce ? {} : { y: -4, transition: { duration: 0.18, ease } }, children: children }));
}
export function FirstPicks({ items, zh, toast, library, }) {
    const [start, move] = useState(0), [saving, setSaving] = useState(false), reduce = useReducedMotion();
    const label = (a, b) => (zh ? a : b);
    const picks = items.slice(start, start + 5);
    if (start > 0 && picks.length < 5)
        picks.push(...items.slice(0, 5 - picks.length));
    return (_jsxs("section", { className: "sa-picks", children: [picks.length > 0 && (_jsx("div", { className: "sa-ribbon", children: picks.map((it, i) => {
                    const n = i - (picks.length - 1) / 2, tilt = n * 5;
                    return (_jsxs(motion.button, { type: "button", disabled: saving, "aria-label": label('收藏素材', 'Favorite item') + ' ' + (i + 1), initial: reduce ? false : { opacity: 0, x: -n * 68, y: 40, rotate: 0, scale: 0.78 }, animate: {
                            opacity: 1,
                            x: 0,
                            y: n * n * 7,
                            rotate: tilt,
                            scale: 1,
                            transition: { ...spring, delay: reduce ? 0 : Math.abs(n) * 0.075 },
                        }, whileHover: reduce ? {} : { y: -18, rotate: 0, scale: 1.09, zIndex: 10, transition: spring }, whileTap: reduce ? {} : { scale: 0.97 }, onClick: async () => {
                            if (saving)
                                return;
                            setSaving(true);
                            try {
                                const saved = await toggleFavoriteGalleryItem(it.id);
                                toast(saved ? label('已加入收藏', 'Added to favorites') : label('已取消收藏', 'Removed from favorites'));
                            }
                            catch {
                                toast(label('收藏失败，请重试', 'Could not save. Try again.'));
                            }
                            finally {
                                setSaving(false);
                            }
                        }, children: [_jsx("img", { src: thumbUrlFor(it.attachment), alt: "" }), _jsx("span", { children: _jsx(Heart, { size: 18 }) })] }, it.id));
                }) })), _jsxs(motion.div, { className: "sa-intro", initial: reduce ? false : { opacity: 0, y: 15 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.44, ease, delay: 0.12 }, children: [_jsx("h3", { children: label('收藏第一件作品', 'Start your collection') }), _jsx("p", { children: picks.length
                            ? label('点选上方喜欢的素材，或在素材库中点击爱心。', 'Select an image above or use the heart in your library.')
                            : label('在素材库中点击爱心，把喜欢的图片和视频放在这里。', 'Use the heart in your library to keep images and videos here.') }), items.length > 5 ? (_jsxs("button", { type: "button", onClick: () => move((start + 5) % items.length), children: [label('换一组', 'Show more'), _jsx(ChevronRight, { size: 15 })] })) : (_jsxs("button", { type: "button", onClick: library, children: [label('去素材库', 'Open library'), _jsx(ArrowUpRight, { size: 15 })] }))] })] }));
}
export const CanvasArt = createContext([]);
export function StartBoard({ zh, image, video, upload, }) {
    const items = useContext(CanvasArt), reduce = useReducedMotion();
    const label = (a, b) => (zh ? a : b);
    return (_jsxs(motion.div, { className: "sa-board", initial: reduce ? false : { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.22 }, children: [_jsxs("div", { className: "sa-sketch", "aria-hidden": "true", children: [_jsx("svg", { viewBox: "0 0 420 180", fill: "none", children: _jsx(motion.path, { d: "M14 123C60 43 102 169 36 151C-4 136 109 56 229 90S344 171 395 55l-19 9m19-9 5 21", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", strokeDasharray: "5 5", initial: reduce ? false : { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1, ease } }) }), [-1, 0, 1].map((n, i) => {
                        const item = items[i];
                        return (_jsx(motion.span, { initial: reduce ? false : { x: 0, rotate: 0, scale: 0.6, opacity: 0, y: 30 }, animate: { x: n * 77, rotate: n * 15 - 4, scale: 1, opacity: 1, y: n === 0 ? -6 : 14 }, transition: { ...spring, delay: reduce ? 0 : n === 0 ? 0.04 : 0.18 }, children: item ? _jsx("img", { src: thumbUrlFor(item.attachment), alt: "" }) : _jsx("b", { children: ['✳', '◒', '✦'][i] }) }, i));
                    }), _jsx("i", { children: "\u2726" })] }), _jsxs(motion.div, { className: "sa-intro", initial: reduce ? false : { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.46, ease, delay: 0.09 }, children: [_jsx("h3", { children: label('从一张空白画布开始', 'Start with a blank canvas') }), _jsx("p", { children: label('拖入素材，或双击空白处添加节点', 'Drop an image or double-click the canvas to add a node') }), _jsxs("div", { className: "sa-starters nodrag nopan", onDoubleClick: (e) => e.stopPropagation(), onPointerDown: (e) => e.stopPropagation(), children: [_jsxs("button", { type: "button", onClick: upload, children: [_jsx(Upload, { size: 15 }), label('导入图片', 'Import image')] }), _jsxs("button", { type: "button", onClick: image, children: [_jsx(ImagePlus, { size: 16 }), label('图片节点', 'Image node')] }), _jsxs("button", { type: "button", onClick: video, children: [_jsx(Video, { size: 16 }), label('视频节点', 'Video node')] })] })] })] }));
}
export function BoardMotion({ tool }) {
    const ref = useRef(null), reduce = useReducedMotion();
    useLayoutEffect(() => {
        const root = ref.current?.parentElement;
        if (!root || reduce)
            return;
        const controls = new Set();
        const reveal = (el) => {
            if (el.matches('.dsh-ig-rf-toolbar,.dsh-ig-rf-capsule,.dsh-ig-rf-stylebar,.sa-camera,.dsh-ig-rf-multi-pill')) {
                const c = animate(el, { opacity: [0, 1], translate: [el.matches('.dsh-ig-rf-toolbar') ? '-12px 0' : '0 12px', '0 0'] }, { duration: 0.32, ease });
                controls.add(c);
                void c.finished.then(() => controls.delete(c));
            }
        };
        root.querySelectorAll(':scope > div').forEach(reveal);
        const obs = new MutationObserver((entries) => {
            for (const row of entries)
                for (const el of row.addedNodes)
                    if (el instanceof HTMLElement)
                        reveal(el);
        });
        obs.observe(root, { childList: true });
        return () => {
            obs.disconnect();
            for (const c of controls)
                c.stop();
        };
    }, [reduce]);
    useLayoutEffect(() => {
        const el = ref.current?.parentElement?.querySelector('.dsh-ig-rf-toolbar .is-active svg');
        if (!el || reduce)
            return;
        const c = animate(el, { transform: ['scale(.76) rotate(-10deg)', 'scale(1.15) rotate(4deg)', 'scale(1) rotate(0deg)'] }, { duration: 0.32, ease });
        return () => c.stop();
    }, [tool, reduce]);
    return _jsx("span", { hidden: true, ref: ref });
}
//# sourceMappingURL=gallery-layout.js.map