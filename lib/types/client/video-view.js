import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Elapsed } from './chat-media.js';
import { ChevronLeft, ChevronRight, Copy, Download, Film, Play, Captions, Check } from 'lucide-react';
import { videoQuotaExhausted, videoUrl } from '../shared.js';
import { syncGalleryVideos } from './gallery-store.js';
import { uiLanguage } from './locale-language.js';
function validAsset(asset) {
    return !!asset && typeof asset.id === 'string' && /^[a-f0-9-]{36}$/.test(asset.id)
        && typeof asset.model === 'string' && typeof asset.prompt === 'string' && Array.isArray(asset.warnings)
        && asset.warnings.every(w => typeof w === 'string') && [asset.createdAt, asset.width, asset.height, asset.seconds, asset.bytes].every(Number.isFinite)
        && (asset.filmId === undefined || (/^[a-f0-9-]{36}$/.test(asset.filmId) && Number.isInteger(asset.shotIndex)));
}
function validClips(clips) {
    return Array.isArray(clips) && clips.length > 0 && clips.every(validAsset);
}
function videoFrom(event) {
    const data = event.data;
    let meta = data.meta;
    if (event.type === 'tool/ptc-dispatch') {
        if (data.isError || (data.name !== 'video_result' && data.name !== 'merge_videos'))
            return;
        if (meta?.kind === 'dsh-video' || meta?.kind === 'dsh-video-film') {
            return videoFrom({ type: 'tool/result', data });
        }
        if (!Array.isArray(data.content))
            return;
        const text = data.content.find(block => block?.type === 'text')?.text;
        try {
            const value = JSON.parse(text);
            if (data.name === 'merge_videos')
                meta = { ...value, kind: 'dsh-video-film' };
            else if (value.videos)
                meta = { kind: 'dsh-video', assets: value.videos.flatMap(video => video.asset ? [video.asset] : []) };
            else
                meta = { ...value, kind: 'dsh-video' };
        }
        catch {
            return undefined;
        }
    }
    else if (event.type !== 'tool/result')
        return undefined;
    if (meta?.kind === 'dsh-video-film')
        return validAsset(meta.film) && validClips(meta.clips) ? { assets: meta.clips, film: meta.film } : undefined;
    if (meta?.kind !== 'dsh-video')
        return;
    if (meta.assets !== undefined)
        return validClips(meta.assets) ? { assets: meta.assets } : undefined;
    const asset = meta.asset;
    if (!validAsset(asset))
        return;
    // Sessions recorded before merge_videos carry the film on its last shot.
    if (validAsset(meta.film) && meta.film.id === asset.filmId && validClips(meta.clips) && meta.clips.every(item => item.filmId === asset.filmId)) {
        return { assets: meta.clips, film: meta.film };
    }
    return { assets: [asset] };
}
// DSH replays later starts with the same identity through update, even when
// assistant text or other tools appear between results. Keep the first anchor.
export const videoDefinition = {
    kind: 'dsh-video-result',
    target: 'chat',
    match(event) {
        const video = videoFrom(event);
        const asset = video?.assets[0];
        if (!asset)
            return null;
        if (video.film)
            return { id: 'film:' + video.film.id, role: 'start' };
        if (asset.filmId)
            return { id: 'film:' + asset.filmId, role: 'start' };
        const { turn, rootCallId } = event.data;
        if (typeof turn === 'number' && Number.isSafeInteger(turn) && turn >= 0)
            return { id: 'turn:' + turn, role: 'start' };
        // PTC sub-calls can lack turn metadata. Only group proven siblings.
        if (event.type === 'tool/ptc-dispatch' && typeof rootCallId === 'string' && rootCallId) {
            return { id: 'ptc:' + rootCallId, role: 'start' };
        }
        return { id: asset.id, role: 'start' };
    },
    start(_context, match) { return { ...videoFrom(match.event), seq: match.event.seq }; },
    update({ state }, match) {
        const next = videoFrom(match.event);
        if (!next || state.film)
            return state;
        if (next.film)
            return { ...state, ...next };
        const added = next.assets.filter(asset => !state.assets.some(item => item.id === asset.id));
        if (!added.length)
            return state;
        const assets = [...state.assets, ...added];
        if (assets[0].filmId)
            assets.sort((a, b) => a.shotIndex - b.shotIndex);
        return { ...state, assets };
    },
    buildViewNode({ key, id, state }) {
        return state ? { key, id, kind: 'dsh-video-result', target: 'chat', location: { kind: 'session' },
            anchorSeq: state.seq, visibility: 'visible', data: state } : null;
    },
};
// Share DSH's session roster with its activity panel. No extra model turns or provider polls.
export function watchVideoJob(service, sessionId) {
    const jobs = service;
    if (!sessionId || typeof jobs?.watchRows !== 'function' || !jobs.state)
        return;
    return (id, update) => {
        const stop = jobs.watchRows(sessionId);
        const refresh = () => {
            const job = jobs.state.getSnapshot().rows[sessionId]?.find(row => row.id === id && row.kind === 'video');
            update(job?.status === 'running' ? job.progress ?? '' : '');
        };
        const unsubscribe = jobs.state.subscribe(refresh);
        refresh();
        return () => { unsubscribe(); stop(); };
    };
}
export function videoProgressText(line, zh) {
    const clips = /Video clips: (\d+\/\d+)/.exec(line)?.[1];
    if (clips) {
        const count = zh ? `已完成 ${clips}` : `${clips} completed`;
        return videoQuotaExhausted(line) ? (zh ? '额度不足，已停止提交' : 'Quota exhausted, submissions stopped') + ' · ' + count : count;
    }
    if (line === 'Joining video clips')
        return zh ? '正在合并成片' : line;
    if (line.startsWith('Downloading MP4'))
        return zh ? line.replace('Downloading MP4', '正在保存') : line;
    return zh ? line.replace(/^processing/, '生成中').replace(/^queued/, '排队中') : line;
}
function LiveVideoProgress({ watch, id, zh }) {
    const [line, setLine] = useState('');
    useEffect(() => watch(id, setLine), [watch, id]);
    return line ? _jsxs("span", { role: "status", children: [" \u00B7 ", videoProgressText(line, zh)] }) : null;
}
/** Tool rows stay compact. Full prompts and diagnostic output remain inspectable. */
export function VideoToolRow(props) {
    const zh = uiLanguage(props.locale?.getSnapshot?.().active) === 'zh';
    if (props.toolName === 'plan_video') {
        const failed = props.phase === 'result' && props.block.isError;
        return _jsx("button", { type: "button", onClick: props.inspect, style: { font: 'inherit', color: 'inherit', opacity: .8 }, children: failed ? zh ? '视频方案失败，查看详情' : 'Video plan failed · Details' : zh ? '视频方案' : 'Video plan' });
    }
    const submit = props.toolName === 'generate_video';
    const merge = props.toolName === 'merge_videos';
    const action = submit ? (zh ? '提交视频' : 'Submit video') : merge ? (zh ? '合并视频' : 'Join clips') : (zh ? '等待视频' : 'Wait for video');
    if (props.phase !== 'result')
        return _jsxs("span", { className: "ig-chat ig-chat-pending", role: "status", children: [_jsx(Film, { size: 15 }), action, "\u2026", _jsx(Elapsed, {})] });
    const { block } = props;
    const jobId = block.meta?.jobId;
    const content = block.content ?? [];
    const text = content.filter(item => item.type === 'text').map(item => item.text).join('\n');
    let label = submit ? (zh ? '视频已提交' : 'Video submitted') : merge ? (zh ? '成片已合并' : 'Film assembled') : (zh ? '视频已交付' : 'Video delivered');
    let error = block.isError;
    let detail = '';
    let quota = false;
    try {
        const data = JSON.parse(text);
        const videos = Array.isArray(data.videos) ? data.videos : [data];
        quota = videos.some(item => typeof item.error === 'string' && videoQuotaExhausted(item.error));
        const only = videos.length === 1 ? videos[0] : undefined;
        if (typeof only?.model === 'string')
            detail = ' · ' + only.model;
        if (!submit && only?.shot_count && typeof only.finished_shots === 'number')
            detail += ` · ${only.finished_shots}/${only.shot_count}`;
        if (videos.some(item => item.error || item.status === 'failed' || item.status === 'timeout'))
            error = true;
        else if (submit && data.shot_count)
            label = zh ? `已提交短片 · ${data.shot_count} 个分镜` : `Film submitted · ${data.shot_count} shots`;
        else if (!submit && videos.some(item => ['processing', 'downloading', 'submitting'].includes(item.status ?? '')))
            label = zh ? '视频生成中' : 'Video in progress';
        else if (videos[0]?.shot_count && videos[0].asset)
            label = zh ? '成片已交付' : 'Film delivered';
    }
    catch {
        label = action;
    }
    if (error)
        label = quota ? (zh ? '视频额度不足，已停止提交' : 'Video quota exhausted') : (zh ? '视频任务失败，查看详情' : 'Video task failed · Details');
    return _jsxs("details", { className: 'ig-chat-event' + (error ? ' is-error' : ''), children: [_jsxs("summary", { style: { cursor: 'pointer', opacity: 0.85, overflowWrap: 'anywhere' }, children: [label, detail, submit && props.watch && typeof jobId === 'string' && _jsx(LiveVideoProgress, { watch: props.watch, id: jobId, zh: zh })] }), _jsxs("pre", { style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 240, overflow: 'auto' }, children: [block.call?.argsRaw, '\n', text] }), props.inspect && _jsx("button", { type: "button", onClick: props.inspect, children: zh ? '查看轨迹' : 'Inspect' })] });
}
function VideoCard({ asset, lang, children }) {
    const zh = lang === 'zh';
    const [error, setError] = useState('');
    const url = videoUrl(asset.id);
    const player = useRef(null);
    const [started, start] = useState(false);
    const [details, show] = useState(false);
    const [copy, copied] = useState();
    useEffect(() => {
        if (!copy)
            return;
        const timer = window.setTimeout(() => copied(undefined), 2000);
        return () => window.clearTimeout(timer);
    }, [copy]);
    const label = zh ? '播放视频' : 'Play video';
    const thumb = asset.width > 0 && asset.height > 0 ? asset.width / asset.height : 16 / 9;
    return _jsxs("article", { className: "dsh-ig-video ig-chat", children: [_jsxs("div", { className: "ig-chat-movie", style: { aspectRatio: String(thumb), width: 'min(100%, ' + (thumb * 52) + 'vh)' }, children: [_jsx("video", { ref: player, controls: started, playsInline: true, preload: "metadata", src: url + '#t=0.01', "aria-label": asset.prompt, onPlay: () => start(true), onError: () => setError(zh ? '视频无法播放，请检查源文件是否已移动、删除或修改。' : 'Cannot play video. Check the source file.') }), !started && !error && _jsxs("button", { type: "button", className: "ig-chat-play", "aria-label": label, onClick: () => {
                            const video = player.current;
                            if (!video)
                                return;
                            if (video.ended)
                                video.currentTime = 0;
                            void video.play().catch(() => start(true));
                        }, children: [_jsx("span", { children: _jsx(Play, { size: 20, fill: "currentColor" }) }), asset.seconds > 0 && _jsxs("small", { children: [Math.floor(asset.seconds / 60), ":", String(Math.floor(asset.seconds % 60)).padStart(2, '0')] })] })] }), children, _jsxs("div", { className: "ig-chat-row ig-chat-actions", children: [_jsx("span", { className: "ig-chat-caption", title: asset.model, children: asset.model }), _jsxs("span", { children: [asset.width, " \u00D7 ", asset.height, " \u00B7 ", asset.seconds || '—', "s"] }), _jsx("button", { type: "button", className: "ig-chat-end", "aria-expanded": details, title: zh ? '提示词' : 'Prompt', "aria-label": zh ? '提示词' : 'Prompt', onClick: () => show(!details), children: _jsx(Captions, { size: 17 }) }), _jsxs("a", { href: url + '&download=1', download: 'video-' + asset.id + '.mp4', children: [_jsx(Download, { size: 15 }), zh ? '下载' : 'Download'] })] }), details && _jsxs("div", { className: "ig-chat-details", children: [_jsx("p", { children: asset.prompt }), _jsx("div", { className: "ig-chat-row", children: _jsxs("button", { type: "button", onClick: async () => {
                                try {
                                    await navigator.clipboard.writeText(asset.prompt);
                                    copied('ok');
                                }
                                catch {
                                    copied('failed');
                                }
                            }, children: [copy === 'ok' ? _jsx(Check, { size: 14 }) : _jsx(Copy, { size: 14 }), copy === 'failed' ? zh ? '复制失败' : 'Copy failed' : zh ? '复制提示词' : 'Copy prompt'] }) })] }), asset.warnings.map((warning, i) => _jsx("div", { role: "note", children: warning }, i)), error && _jsx("div", { role: "alert", children: error })] });
}
/** Decode a single frame only for visible thumbnails, then release the decoder. */
export function VideoThumbnail({ asset, pixels = 180 }) {
    const canvas = useRef(null);
    useEffect(() => {
        const target = canvas.current;
        if (!target)
            return;
        const source = document.createElement('video');
        function release() {
            source.onloadeddata = source.onerror = null;
            source.removeAttribute('src');
            source.load();
        }
        const load = () => {
            source.muted = true;
            source.playsInline = true;
            source.onloadeddata = () => {
                target.getContext('2d')?.drawImage(source, 0, 0, target.width, target.height);
                release();
            };
            source.onerror = release;
            source.src = videoUrl(asset.id) + '#t=0.1';
        };
        if (typeof IntersectionObserver === 'undefined') {
            load();
            return release;
        }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                observer.disconnect();
                load();
            }
        });
        observer.observe(target);
        return () => { observer.disconnect(); release(); };
    }, [asset.id, pixels]);
    const scale = pixels / Math.max(asset.width, asset.height, 1);
    return _jsx("canvas", { ref: canvas, width: Math.max(1, Math.round(asset.width * scale)), height: Math.max(1, Math.round(asset.height * scale)) });
}
/** The film owns its edit order. A reused shot keeps its original task and turn. */
export function videoGalleryRecords(assets, film, sessionId, input) {
    const session = sessionId ? { sessionId } : {};
    // Replaying a saved plan also upgrades older cards. Only carry editable settings,
    // never the plan ID, workspace destination or the list of previously paid shots.
    const settings = input ? { size: input.size, ...(input.reference ? { reference: input.reference } : {}), ...(input.provider ? { provider: input.provider } : {}),
        ...(input.channel ? { channel: input.channel } : {}) } : {};
    const clipGroup = !film && assets.length > 1 ? assets[0].filmId ?? assets[0].id : undefined;
    const records = assets.map((asset, clipIndex) => {
        const index = asset.shotIndex ? asset.shotIndex - 1 : clipIndex;
        const seconds = input?.shotSeconds?.[index] ?? input?.seconds;
        return {
            ...asset, ...session, ...settings,
            ...(seconds ? { requestedSeconds: String(seconds) } : {}),
            ...(clipGroup ? { clipGroup, clipIndex: index } : {}),
        };
    });
    if (film)
        records.push({ ...film, ...session, ...settings, clipIds: assets.map(a => a.id),
            ...(input?.shots && input.shotSeconds ? { storyboard: {
                    prompt: input.prompt, shots: input.shots, shotSeconds: input.shotSeconds,
                } } : {}) });
    return records;
}
export function VideoResultNode({ node, locale, sessionId, input }) {
    const { assets, film } = node.data;
    const [showClips, setShowClips] = useState(false);
    const zh = uiLanguage(locale?.getSnapshot?.().active) === 'zh';
    const [selected, select] = useState(assets[0]?.id);
    const [failed, setFailed] = useState(false);
    const index = Math.max(0, assets.findIndex(item => item.id === selected));
    const asset = assets[index];
    const multiple = assets.length > 1;
    // Save every result, including clips the user never selects.
    useEffect(() => {
        let current = true;
        void syncGalleryVideos(videoGalleryRecords(assets, film, sessionId, input))
            .then(() => { if (current)
            setFailed(false); }, () => { if (current)
            setFailed(true); });
        return () => { current = false; };
    }, [assets, film, sessionId, input]);
    return _jsxs(_Fragment, { children: [_jsxs(VideoCard, { asset: film && !showClips ? { ...film, shotCount: assets.length } : asset, lang: zh ? 'zh' : 'en', children: [film && _jsxs("div", { className: "ig-chat-row", children: [_jsx("strong", { style: { marginRight: 'auto', overflowWrap: 'anywhere' }, children: film.prompt }), _jsx("button", { type: "button", "aria-expanded": showClips, onClick: () => setShowClips(!showClips), children: showClips ? (zh ? '返回成片' : 'Back to film') : (zh ? '查看原片 · ' + assets.length + ' 段' : 'View ' + assets.length + ' original clips') })] }), multiple && (!film || showClips) && _jsx(VideoClipStrip, { assets: assets, index: index, select: select, zh: zh })] }, film && !showClips ? film.id : asset.id), failed && _jsx("div", { role: "alert", children: zh ? '未能写入素材库' : 'Could not save to Gallery' })] });
}
export function VideoClipStrip({ assets, index, select, zh, overview }) {
    const strip = useRef(null);
    useEffect(() => {
        const list = strip.current;
        const button = list?.children[index];
        if (!list || !button)
            return;
        const outer = list.getBoundingClientRect();
        const inner = button.getBoundingClientRect();
        if (inner.left < outer.left)
            list.scrollLeft += inner.left - outer.left;
        else if (inner.right > outer.right)
            list.scrollLeft += inner.right - outer.right;
    }, [index]);
    function move(next) {
        const item = assets[next];
        if (item)
            select(item.id);
    }
    return _jsxs("div", { className: "dsh-ig-clips", role: "group", "aria-label": zh ? '本轮视频' : 'Videos in this turn', children: [_jsxs("div", { className: "dsh-ig-clip-nav", children: [overview ? _jsxs("button", { className: "dsh-ig-clip-overview", type: "button", "aria-pressed": index < 0, onClick: overview.show, children: [_jsx(Film, { size: 14 }), overview.label] }) : _jsx(Film, { size: 15 }), _jsx("span", { children: overview ? (zh ? '原片' : 'Originals') : (zh ? '视频片段' : 'Clips') }), _jsx("button", { type: "button", disabled: index <= 0, onClick: () => move(index - 1), "aria-label": zh ? '上一段' : 'Previous clip', children: _jsx(ChevronLeft, { size: 16 }) }), _jsx("span", { "aria-live": "polite", children: index < 0 ? assets.length + (zh ? ' 段' : ' clips') : (index + 1) + ' / ' + assets.length }), _jsx("button", { type: "button", disabled: index === assets.length - 1, onClick: () => move(index + 1), "aria-label": zh ? '下一段' : 'Next clip', children: _jsx(ChevronRight, { size: 16 }) })] }), _jsx("div", { ref: strip, className: "dsh-ig-clip-strip", onKeyDown: event => {
                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
                        return;
                    event.preventDefault();
                    event.stopPropagation();
                    const next = Math.max(0, index) + (event.key === 'ArrowLeft' ? -1 : 1);
                    move(next);
                    strip.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
                }, children: assets.map((item, i) => _jsxs("button", { type: "button", "aria-pressed": i === index, "aria-label": zh ? '第 ' + (i + 1) + ' 段，' + item.seconds + ' 秒' : 'Clip ' + (i + 1) + ', ' + item.seconds + 's', title: item.prompt, tabIndex: i === Math.max(0, index) ? 0 : -1, onClick: () => select(item.id), children: [_jsx(VideoThumbnail, { asset: item }), _jsx("span", { children: String(i + 1).padStart(2, '0') }), _jsxs("span", { children: [item.seconds, "s"] })] }, item.id)) })] });
}
//# sourceMappingURL=video-view.js.map