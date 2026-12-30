import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { stageCreation } from './creation-draft.js';
import { motion, AnimatePresence, Pill, Overlay } from './studio-motion.js';
import { useState, useRef, useEffect, useContext, createContext } from 'react';
import { Plus, Library, ArrowUpRight, ArrowUp, Image, Video, ShoppingBag, MessagesSquare, X, Shirt, MessageCircle, Sparkles, } from 'lucide-react';
import { IMPORT_ROUTE, VIDEO_STUDIO_ROUTE } from '../shared.js';
import { activeVideoChannel, videoParameters } from './canvas/canvas-composer.js';
import { ImageChoice } from './image-choice.js';
import { fetchAttachmentBlob } from './image-cache.js';
import { jacketSvg } from './creation-sample.js';
const modes = {
    ai: ['AI 助手', MessagesSquare],
    image: ['生成图片', Image],
    video: ['生成视频', Video],
    product: ['商品营销', ShoppingBag],
};
export const StudioDraft = createContext(null);
export const CanvasDraftContext = createContext(null);
export function useCanvasDraft(ready, place) {
    const job = useContext(CanvasDraftContext);
    useEffect(() => {
        if (!ready || !job || job.taken)
            return;
        job.taken = true;
        place(job);
        job.complete();
    }, [ready, job]);
}
export function Transfer({ inputActions, value, phase, }) {
    const job = useContext(StudioDraft);
    const [error, setError] = useState('');
    function accept() {
        if (!job || job.taken || !job.current() || phase !== 'plain')
            return;
        job.taken = true;
        const merged = value === job.prompt ? value : [value, job.prompt].filter(Boolean).join('\n\n');
        job
            .deliver(job.session, job.files, merged, inputActions)
            .then(() => job.done())
            .catch(() => {
            job.taken = false;
            setError('暂时无法添加参考图，需求仍保存在灵感中。');
        });
    }
    useEffect(() => {
        if (job && !value && !error)
            accept();
    }, [job, value, phase]);
    if (!job || (!value && !error && phase === 'plain'))
        return null;
    return (_jsxs("div", { className: "ig-home-conflict", children: [error || (phase !== 'plain' ? '正在等待会话输入框就绪。' : '当前会话已有草稿。要把创作需求追加在后面吗？'), _jsxs("div", { children: [_jsx("button", { onClick: () => {
                            job.done();
                        }, children: "\u4FDD\u7559\u539F\u7A3F" }), _jsx("button", { disabled: phase !== 'plain', onClick: accept, children: error ? '重试' : '追加到草稿' })] })] }));
}
const sample = '保留酒红领口，背景换成巴黎街道';
const source = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(jacketSvg);
function load(url) {
    return new Promise((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
    });
}
function toFile(c, name) {
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(new File([b], name, { type: 'image/png' })) : reject()), 'image/png'));
}
async function sampleFile() {
    const c = document.createElement('canvas');
    c.width = 600;
    c.height = 620;
    c.getContext('2d').drawImage(await load(source), 0, 0, 600, 620);
    return toFile(c, '米白夹克.png');
}
function Chip({ file, remove, style }) {
    const [url, setUrl] = useState('');
    useEffect(() => {
        const u = URL.createObjectURL(file);
        setUrl(u);
        return () => URL.revokeObjectURL(u);
    }, [file]);
    return (_jsxs(motion.div, { initial: { scale: 0.58, opacity: 0, y: 5 }, animate: { scale: 1, opacity: 1, y: 0 }, exit: { scale: 0.66, opacity: 0 }, transition: { type: 'spring', stiffness: 390, damping: 23, delay: style ? 0.16 : 0 }, className: "ig-home-thumb", title: style || file.name, children: [url && _jsx("img", { src: url }), style && _jsx("small", { children: "\u98CE\u683C" }), _jsx("button", { onClick: remove, title: style ? '移除风格参考' : '移除图片', children: _jsx(X, { size: 11 }) })] }));
}
async function upload(files) {
    if (!files.length)
        return [];
    const form = new FormData();
    for (const f of files)
        form.append('images', f, f.name);
    const r = await fetch(IMPORT_ROUTE, { method: 'POST', body: form, credentials: 'same-origin' });
    if (!r.ok)
        throw Error('上传失败');
    const data = (await r.json());
    if (data.images?.length !== files.length)
        throw Error('图片格式不兼容，请换一张图片');
    return data.images.map((item) => item.attachment);
}
async function previewImage(d) {
    const [a = 1, b = 1] = d.ir.split(':').map(Number);
    const c = document.createElement('canvas');
    c.width = Math.round((1050 * a) / Math.max(a, b));
    c.height = Math.round((1050 * b) / Math.max(a, b));
    const g = c.getContext('2d'), w = c.width, h = c.height;
    const paint = async (file, cover) => {
        const url = URL.createObjectURL(file);
        try {
            const i = await load(url), k = cover ? Math.max(w / i.width, h / i.height) * 1.08 : Math.min((0.82 * w) / i.width, (0.72 * h) / i.height);
            g.save();
            if (cover && d.files.length) {
                g.filter = d.files[0]?.name === '米白夹克.png' ? 'blur(1px)' : 'blur(10px)';
                g.globalAlpha = 0.86;
            }
            if (!cover) {
                g.shadowColor = '#131c3c52';
                g.shadowBlur = 24;
                g.shadowOffsetY = 15;
            }
            g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2 + (!cover && d.style && file.name === '米白夹克.png' ? h * 0.09 : 0), i.width * k, i.height * k);
            g.restore();
        }
        finally {
            URL.revokeObjectURL(url);
        }
    };
    g.fillStyle = '#e2e4dc';
    g.fillRect(0, 0, w, h);
    if (d.style)
        await paint(d.style.file, true);
    else if (d.files[0]?.name === '米白夹克.png') {
        const grad = g.createLinearGradient(0, 0, w * 0.45, h);
        grad.addColorStop(0, '#eae4d8');
        grad.addColorStop(1, '#a9b8bd');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#592a36';
        g.textAlign = 'center';
        g.font = 'italic ' + Math.floor(w * 0.073) + 'px Georgia';
        g.fillText('Paris, au printemps', w / 2, h * 0.13);
        g.font = '500 ' + Math.floor(w * 0.02) + 'px sans-serif';
        g.fillText('R I V E     /     S P R I N G     C O L L E C T I O N', w / 2, h * 0.913);
    }
    if (d.files.length)
        await paint(d.files[0], false);
    else if (!d.style) {
        g.textAlign = 'center';
        g.fillStyle = '#293949';
        g.font = '600 ' + Math.floor(w / 22) + 'px "Microsoft YaHei"';
        const lines = Array.from(d.text.trim())
            .slice(0, 56)
            .join('')
            .match(/.{1,14}/gu) || [];
        lines.forEach((str, i) => g.fillText(str, w / 2, h * 0.5 + (i - (lines.length - 1) / 2) * w * 0.068));
    }
    g.fillStyle = '#162538c0';
    g.fillRect(16, h - 47, 110, 31);
    g.fillStyle = 'white';
    g.font = '16px sans-serif';
    g.textAlign = 'center';
    g.fillText('本地预览', 71, h - 25);
    return toFile(c, '构图预览.png');
}
export function Creation({ home, intent, paris, pending, }) {
    const { draft: d, setDraft, items, session, title } = home;
    const [panel, setPanel] = useState(''), [q, setQ] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const [proof, setProof] = useState('');
    useEffect(() => () => {
        if (proof)
            URL.revokeObjectURL(proof);
    }, [proof]);
    const picker = useRef(null), box = useRef(null);
    const update = (patch) => {
        setError('');
        setDraft((old) => ({ ...old, ...patch }));
    };
    const ai = d.mode === 'ai' || d.mode === 'product', video = d.mode === 'video', shop = d.mode === 'product';
    const [videoConfig, setVideoConfig] = useState();
    useEffect(() => {
        if (!video)
            return;
        let active = true;
        void fetch(VIDEO_STUDIO_ROUTE + '?channels=1', { credentials: 'same-origin' })
            .then(res => res.ok ? res.json() : undefined)
            .then(config => { if (active)
            setVideoConfig(config); })
            .catch(() => { if (active)
            setVideoConfig(undefined); });
        return () => { active = false; };
    }, [video]);
    const channel = activeVideoChannel(videoConfig?.channels, videoConfig?.defaultSource, {});
    const timing = videoParameters(channel, { size: d.vr, seconds: d.seconds ? String(d.seconds) : '' });
    const add = (files) => {
        if (files.some((f) => !['image/webp', 'image/png', 'image/jpeg', 'image/gif'].includes(f.type) || f.size > 20 * 1024 * 1024))
            return setError('请选择小于 20 MB 的 PNG、JPG、WebP 或 GIF 图片。');
        if (files.length + d.files.length > 4)
            return setError('最多添加四张图片，原图已保留。');
        update({ files: [...d.files, ...files] });
        setPanel('');
        box.current?.focus();
    };
    const pick = async (item) => {
        setBusy(true);
        try {
            const b = await fetchAttachmentBlob(item.attachment);
            add([new File([b], item.attachment.name || '素材库图片.png', { type: b.type })]);
        }
        catch {
            setError('无法读取这张图片，请重新选择。');
        }
        finally {
            setBusy(false);
        }
    };
    const viewProof = async () => {
        if (!d.text.trim() && !d.style && !d.files.length)
            return setError('先写下想法，或添加一张参考图。');
        setBusy(true);
        setError('');
        try {
            const file = await previewImage({ ...d, ir: video ? d.vr : d.ir });
            setProof(URL.createObjectURL(file));
        }
        catch {
            setError('图片暂时无法预览，请更换素材。');
        }
        finally {
            setBusy(false);
        }
    };
    const run = async () => {
        if (busy)
            return;
        setBusy(true);
        setError('');
        setPanel('');
        try {
            await stageCreation(video ? { ...d, seconds: Number(timing.seconds) } : d, intent, home, upload);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : '未能交接，原稿已保留。');
        }
        finally {
            setBusy(false);
        }
    };
    const list = items.filter((x) => (x.prompt + ' ' + x.model + ' ' + (x.attachment.name || '')).toLowerCase().includes(q.toLowerCase()));
    useEffect(() => {
        const end = (e) => {
            if (e.key === 'Escape') {
                setPanel('');
                setProof('');
            }
        };
        document.addEventListener('keydown', end);
        return () => document.removeEventListener('keydown', end);
    }, []);
    return (_jsxs(_Fragment, { children: [_jsx(AnimatePresence, { children: proof && (_jsx(Overlay, { close: () => setProof(''), children: _jsxs("div", { className: "ig-idea-proof", role: "dialog", "aria-label": "\u672C\u5730\u6392\u7248\u9884\u89C8", onClick: (e) => e.stopPropagation(), children: [_jsx("button", { className: "ig-home-x", "aria-label": "\u5173\u95ED\u9884\u89C8", onClick: () => setProof(''), children: _jsx(X, { size: 18 }) }), _jsx("img", { src: proof, alt: "\u672C\u5730\u6784\u56FE\u793A\u610F" }), _jsxs("div", { children: [_jsxs("h3", { children: [video ? '首帧与镜头' : '构图预览', " \u00B7 ", video ? d.vr + ' / ' + (timing.seconds ? timing.seconds + ' 秒' : '自动') : d.ir] }), _jsx("p", { children: d.text || intent?.brief || '使用所选图片' }), d.style && _jsxs("p", { children: ["\u98CE\u683C\u53C2\u8003 \u00B7 ", d.style.title] }), _jsx("small", { children: "\u672C\u5730\u6392\u7248\u793A\u610F\uFF0C\u672A\u8C03\u7528\u6A21\u578B\u3002\u521B\u5EFA\u8349\u7A3F\u540E\uFF0C\u5728\u5F53\u524D\u5DE5\u4F5C\u533A\u7684\u753B\u5E03\u4E0A\u786E\u8BA4\u6A21\u578B\u548C\u53C2\u6570\uFF0C\u518D\u70B9\u51FB\u751F\u6210\u3002" }), _jsxs("button", { className: "ig-home-remix", onClick: () => {
                                            setProof('');
                                            void run();
                                        }, children: ["\u521B\u5EFA", video ? '视频' : '图片', "\u8349\u7A3F ", _jsx(ArrowUpRight, { size: 16 })] }), _jsx("button", { className: "ig-idea-back", onClick: () => setProof(''), children: "\u8FD4\u56DE\u4FEE\u6539" })] })] }) }, "proof")) }), _jsxs("div", { className: "ig-home-editor nokey", onDragOver: (e) => e.preventDefault(), onDrop: (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    add(Array.from(e.dataTransfer.files));
                }, onPaste: (e) => {
                    if (e.clipboardData.files.length) {
                        e.preventDefault();
                        e.stopPropagation();
                        add(Array.from(e.clipboardData.files));
                    }
                }, children: [_jsx("input", { ref: picker, hidden: true, type: "file", multiple: true, accept: "image/png,image/jpeg,image/webp,image/gif", onChange: (e) => {
                            add(Array.from(e.target.files || []));
                            e.target.value = '';
                        } }), _jsxs("div", { className: "ig-home-row", children: [_jsxs("div", { className: "ig-home-files", children: [_jsxs(AnimatePresence, { initial: false, children: [d.files.map((f, index) => (_jsx(Chip, { file: f, remove: () => update({ files: d.files.filter((_, i) => i !== index) }) }, f.name + ':' + f.lastModified + ':' + index))), d.style && (_jsx(Chip, { file: d.style.file, style: d.style.title, remove: () => update({ style: null }) }, 'style:' + d.style.title))] }), _jsx("button", { className: "ig-home-drop", onClick: () => picker.current?.click(), title: "\u4E0A\u4F20\u56FE\u7247", children: _jsx(Plus, { size: 21 }) })] }), _jsx("textarea", { rows: 2, "aria-label": "\u521B\u4F5C\u9700\u6C42", ref: box, placeholder: intent?.hint ||
                                    (shop
                                        ? '选择商品图，再告诉我你要做什么…'
                                        : video
                                            ? '描述画面、动作和镜头，或拖入首帧图…'
                                            : ai
                                                ? '说说你的想法，或从素材库选一张图开始…'
                                                : '描述要生成的画面，或添加参考图…'), value: d.text, onChange: (e) => update({ text: e.target.value }), onKeyDown: (e) => {
                                    e.stopPropagation();
                                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.repeat && !e.nativeEvent.isComposing)
                                        void run();
                                } }), _jsxs("div", { className: "ig-home-pick", children: [_jsxs("button", { onClick: () => {
                                            setPanel('library');
                                            setQ('');
                                        }, children: [_jsx(Library, { size: 15 }), "\u4ECE\u7D20\u6750\u5E93\u9009\u56FE"] }), !d.files.length && !d.text && (_jsxs("button", { className: "ig-home-example", onClick: async () => {
                                            const f = await sampleFile();
                                            update({ text: sample, files: [f], mode: d.mode === 'ai' && !intent ? 'image' : d.mode });
                                        }, children: [_jsx(Shirt, { size: 14 }), "\u8BD5\u8BD5\u5939\u514B\u793A\u4F8B"] }))] })] }), _jsx(AnimatePresence, { initial: false, children: shop && (_jsxs(motion.div, { initial: { height: 0, opacity: 0 }, animate: { height: 'auto', opacity: 1 }, exit: { height: 0, opacity: 0 }, className: "ig-home-extra", children: [_jsx("input", { placeholder: "\u7528\u9014\uFF08\u9009\u586B\uFF09", value: d.use, onChange: (e) => update({ use: e.target.value }) }), _jsx("input", { placeholder: "\u5356\u70B9\uFF08\u9009\u586B\uFF09", value: d.point, onChange: (e) => update({ point: e.target.value }) })] })) }), (error || (shop && !d.files.length) || (video && d.files.length > 1)) && (_jsx("div", { className: "ig-home-error", children: error || (shop ? '请先添加一张商品图。' : '请保留一张首帧图，多余的图片不会自动删除。') })), d.files[0]?.name === '米白夹克.png' && (_jsx("div", { className: "ig-idea-guide", children: !d.style && paris ? (_jsxs(_Fragment, { children: [_jsx("span", { children: "\u8BD5\u7740\u7ED9\u5939\u514B\u6362\u4E2A\u80CC\u666F" }), _jsxs("button", { onClick: paris, disabled: pending, children: [_jsx(Sparkles, { size: 14 }), pending ? '正在添加…' : '搭配巴黎街景', " ", _jsx(ArrowUpRight, { size: 14 })] })] })) : (_jsxs(_Fragment, { children: [_jsx("span", { children: "\u5DF2\u9009\u539F\u56FE\u548C\u98CE\u683C\u53C2\u8003" }), _jsx("span", { children: ai
                                        ? '带到对话后，由你确认发送。'
                                        : video
                                            ? '预览首帧，或在画布上调整镜头。'
                                            : '先预览构图，满意后再带到画布。' })] })) })), _jsxs("div", { className: "ig-home-foot", children: [_jsx("div", { className: "ig-home-modes", children: Object.entries(modes).map(([k, [label, Icon]]) => (_jsxs("button", { "aria-pressed": d.mode === k, onClick: () => update({
                                        mode: k,
                                        ...(k !== 'ai' && intent && intent.mode !== k ? { scene: '' } : {}),
                                    }), children: [d.mode === k && _jsx(Pill, { id: "mode" }), _jsx(Icon, { size: 15 }), label] }, k))) }), _jsxs(motion.div, { initial: { opacity: 0, x: -7 }, animate: { opacity: 1, x: 0 }, className: "ig-home-right", children: [ai ? (_jsxs("span", { title: title, children: [_jsx(MessageCircle, { size: 13 }), session ? '当前对话' : '未选择会话'] })) : (_jsxs(_Fragment, { children: [_jsx("select", { "aria-label": "\u753B\u9762\u6BD4\u4F8B", value: video ? d.vr : d.ir, onChange: (e) => update({ [video ? 'vr' : 'ir']: e.target.value }), children: (video ? ['16:9', '9:16', '1:1'] : ['3:4', '1:1', '4:3', '9:16', '16:9']).map((r) => (_jsx("option", { children: r }, r))) }), video && (_jsxs("select", { "aria-label": "\u65F6\u957F", value: timing.seconds, onChange: (e) => update({ seconds: +e.target.value }), children: [_jsx("option", { value: "", children: "\u81EA\u52A8" }), timing.durations.map(n => _jsxs("option", { value: n, children: [n, " \u79D2"] }, n)), timing.custom.length > 0 && _jsx("optgroup", { label: "\u81EA\u5B9A\u4E49\u79D2\u6570\uFF08\u6E20\u9053\u672A\u58F0\u660E\u8303\u56F4\uFF09", children: timing.custom.map(n => _jsxs("option", { value: n, children: [n, " \u79D2"] }, n)) })] }))] })), !ai && (_jsx("button", { className: "ig-idea-preview", disabled: busy, onClick: () => void viewProof(), children: video ? '预览分镜' : '预览构图' })), _jsxs(motion.button, { whileHover: { y: -2 }, whileTap: { scale: 0.95 }, disabled: busy, className: "ig-home-primary", onClick: run, children: [busy ? '正在准备…' : ai ? '带到对话' : video ? '创建视频草稿' : '创建图片草稿', ai ? _jsx(ArrowUpRight, { size: 16 }) : _jsx(ArrowUp, { size: 16 })] })] }, d.mode)] })] }), _jsx(AnimatePresence, { children: panel === 'library' && (_jsx(Overlay, { close: () => setPanel(''), children: _jsxs("section", { className: "ig-home-library", role: "dialog", "aria-label": "\u4ECE\u7D20\u6750\u5E93\u9009\u56FE", onClick: (e) => e.stopPropagation(), children: [_jsxs("header", { children: [_jsx("b", { children: "\u4ECE\u7D20\u6750\u5E93\u9009\u56FE" }), _jsxs("span", { children: [list.length, " \u5F20"] }), _jsx("input", { placeholder: "\u641C\u7D22\u63D0\u793A\u8BCD\u3001\u6A21\u578B\u3001\u6587\u4EF6\u540D", value: q, onChange: (e) => setQ(e.target.value) }), _jsx("button", { "aria-label": "\u5173\u95ED\u7D20\u6750\u5E93", onClick: () => setPanel(''), children: _jsx(X, { size: 18 }) })] }), error && _jsx("div", { className: "ig-home-error", children: error }), _jsx("div", { children: list.map((item) => (_jsx(ImageChoice, { attachment: item.attachment, width: 320, zh: true, disabled: busy, title: item.prompt || item.model || '素材图片', choose: () => pick(item), upload: () => picker.current?.click() }, item.id + item.attachment.attachmentId))) }), !list.length && _jsx("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u7D20\u6750" })] }) }, "library")) })] }));
}
//# sourceMappingURL=creation-home.js.map