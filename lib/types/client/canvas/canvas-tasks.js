import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Clapperboard, Crosshair, Image as ImageIcon, RefreshCw } from 'lucide-react';
import { thumbUrlFor } from '../../shared.js';
import { getGalleryItems, subscribeGallery } from '../gallery-store.js';
import { planRequest, running, studioEntries, useStudioVideos, videoInputFromAsset, videoRequest } from '../video-studio-state.js';
import { draftFromInput } from './canvas-output.js';
import { taskMessage, taskStatusCode } from './task-message.js';
import { CanvasDialog } from './canvas-dialog.js';
export function canvasTasks(nodes, tasks) {
    const rows = [];
    const plans = new Map(tasks.filter(t => t.planId).map(t => [t.planId, t]));
    for (const node of nodes) {
        if (node.type === 'image') {
            const d = node.data;
            if (!d.generating && !d.pending && !d.versions?.length && !d.galleryId)
                continue;
            const error = d.generating?.error ?? d.pending?.error;
            rows.push({
                id: node.id, nodeId: node.id, title: d.prompt || d.title || d.name || node.id,
                state: error ? 'failed' : d.generating || d.pending ? 'running' : 'completed', error,
                detail: [d.generationModel ?? d.model, d.ratio, d.quality].filter(Boolean).join(' · '),
                time: d.generating?.startedAt ?? d.pending?.startedAt ?? d.versions?.at(-1)?.createdAt ?? 0,
                thumb: d.src || (d.attachment && thumbUrlFor(d.attachment, 96)),
                image: { prompt: d.prompt, ratio: d.ratio, quality: d.quality, batchCount: d.batchCount, generationTarget: d.generationTarget ?? d.provider,
                    generationModel: d.generationModel ?? d.model, imageSettings: d.imageSettings, inputImages: d.inputImages },
            });
        }
        if (node.type === 'video' && node.data.status !== 'idle') {
            const d = node.data;
            const task = d.planId ? plans.get(d.planId) : undefined;
            const status = task?.status ?? d.status;
            rows.push({
                id: node.id, nodeId: node.id, task, title: d.prompt || d.title,
                state: status === 'completed' ? 'completed' : status === 'failed' || status === 'timeout' ? 'failed' : 'running',
                progress: task?.progress ?? d.progress, error: task ? task.error : d.error, resume: task?.resumable ?? d.resumable,
                time: task?.createdAt ?? d.startedAt ?? d.asset?.createdAt ?? 0,
                detail: [d.model, d.size, d.seconds && d.seconds + 's'].filter(Boolean).join(' · '),
                video: task ? draftFromInput(task, task.model) : { prompt: d.prompt, provider: d.provider, channel: d.channel, model: d.model, size: d.size, seconds: d.seconds,
                    story: d.story, frames: d.frames },
            });
        }
    }
    return rows;
}
export function CanvasTasks({ lang, workspaceId, nodes, locate, resume, image, video, close }) {
    const zh = lang === 'zh';
    const library = useStudioVideos(zh);
    const [images, setImages] = useState([]);
    const [filter, setFilter] = useState('all');
    const [limit, setLimit] = useState(40);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const live = useRef(false);
    useEffect(() => {
        live.current = true;
        const load = () => {
            void getGalleryItems().then(items => {
                if (live.current)
                    setImages(items.filter(item => item.workspaceId === workspaceId && item.provider !== 'import'));
            }).catch(() => { if (live.current)
                setError(zh ? '无法读取图片记录' : 'Image history unavailable'); });
        };
        load();
        const stop = subscribeGallery(load);
        return () => { live.current = false; stop(); };
    }, [workspaceId, zh]);
    const tasks = library.tasks.filter(t => t.workspaceId === workspaceId);
    const all = canvasTasks(nodes, tasks);
    const seenImages = new Set(nodes.flatMap(n => n.type === 'image' ? [n.data.galleryId] : []));
    const seenPlans = new Set(nodes.flatMap(n => n.type === 'video' ? [n.data.planId] : []));
    const seenVideos = new Set(nodes.flatMap(n => n.type === 'video' ? [n.data.asset?.id] : []));
    for (const item of images) {
        if (seenImages.has(item.id))
            continue;
        all.push({
            id: 'image:' + item.id, state: 'completed', title: item.prompt, detail: item.model, time: item.createdAt,
            thumb: thumbUrlFor(item.attachment, 96),
            image: { prompt: item.prompt, generationModel: item.model, ratio: item.aspectRatio, quality: item.imageSize,
                generationTarget: item.channel ? item.provider + ':' + item.channel : item.provider,
                imageSettings: { resolution: item.resolution, generationQuality: item.generationQuality, watermark: item.watermark, seed: item.seed?.toString() } },
        });
    }
    for (const entry of studioEntries(library.items.filter(v => v.workspaceId === workspaceId), tasks)) {
        const { asset, task } = entry;
        if ((!asset && !task) || (task?.planId && seenPlans.has(task.planId)) || (asset && seenVideos.has(asset.id)))
            continue;
        const model = task?.model ?? asset.model;
        all.push({
            id: 'video:' + entry.id, task, state: task && running(task) ? 'running' : task?.error || !asset ? 'failed' : 'completed',
            title: entry.prompt, detail: model, error: task?.error, resume: task?.resumable,
            time: entry.createdAt, progress: task?.progress,
            video: draftFromInput(task ?? videoInputFromAsset(asset), model),
        });
    }
    const shown = all.filter(r => filter === 'all' || r.state === filter)
        .sort((a, b) => Number(b.state === 'running') - Number(a.state === 'running') || b.time - a.time);
    const labels = zh ? { all: '全部', running: '进行中', failed: '失败', completed: '已完成' }
        : { all: 'All', running: 'Running', failed: 'Failed', completed: 'Done' };
    async function action(row, redo) {
        if (busy)
            return;
        setBusy(true);
        setError('');
        try {
            const task = row.task;
            if (redo !== undefined && task?.planId) {
                const source = await planRequest(task.planId, { action: 'read' });
                if (source.task?.task_id !== task.task_id)
                    throw new Error(zh ? '任务已更新，请刷新' : 'Task changed. Refresh first.');
                const next = await planRequest(source.id, { action: 'fork', revision: source.revision, redo });
                if (!live.current)
                    return;
                video({ ...draftFromInput(next.input, next.model), reuseDraft: {
                        id: next.id, revision: next.revision, model: next.model, input: next.input, indices: next.reuse ?? [],
                    } });
                close();
            }
            else if (row.nodeId) {
                resume(row.nodeId);
                close();
            }
            else if (task) {
                if (task.planId)
                    await planRequest(task.planId, { action: 'resume' });
                else
                    await videoRequest('?resume=' + encodeURIComponent(task.task_id), { method: 'POST' });
                library.reload();
            }
        }
        catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause));
        }
        finally {
            setBusy(false);
        }
    }
    return _jsxs(CanvasDialog, { lang: lang, label: zh ? '任务中心' : 'Tasks', variant: "tasks", onClose: close, children: [_jsxs("nav", { children: [['all', 'running', 'failed', 'completed'].map(key => _jsxs("button", { type: "button", "aria-pressed": filter === key, onClick: () => { setFilter(key); setLimit(40); }, children: [labels[key], " ", key === 'all' ? all.length : all.filter(r => r.state === key).length] }, key)), _jsx("button", { type: "button", "aria-label": zh ? '刷新任务' : 'Refresh', onClick: () => { setError(''); library.reload(); }, children: _jsx(RefreshCw, { size: 14 }) })] }), (error || library.error) && _jsx("p", { role: "alert", children: taskMessage(error || library.error || '', zh) }), _jsxs("div", { className: "ig-create-body", children: [!shown.length && _jsx("p", { children: zh ? '当前工作区暂无这类任务' : 'No matching tasks in this workspace' }), shown.slice(0, limit).map(row => _jsxs("article", { className: "ig-create-task", "data-state": row.state, children: [_jsx("div", { className: "ig-create-thumb", children: row.thumb ? _jsx("img", { loading: "lazy", src: row.thumb, alt: "" }) : row.image ? _jsx(ImageIcon, { size: 18 }) : _jsx(Clapperboard, { size: 18 }) }), _jsxs("div", { children: [_jsx("strong", { title: row.title, children: row.title }), _jsxs("small", { children: [row.detail, " ", row.time > 0 && ' · ' + new Date(row.time).toLocaleString()] }), row.error && _jsxs("div", { role: "alert", children: [taskMessage(row.error, zh), taskStatusCode(row.error) && _jsxs("details", { children: [_jsx("summary", { children: zh ? '错误详情' : 'Error details' }), "HTTP ", taskStatusCode(row.error)] })] }), _jsxs("div", { className: "ig-create-actions", children: [row.nodeId && _jsxs("button", { type: "button", onClick: () => { locate(row.nodeId); close(); }, children: [_jsx(Crosshair, { size: 13 }), zh ? '定位' : 'Locate'] }), row.state !== 'running' && _jsx("button", { type: "button", disabled: busy, onClick: () => {
                                                    if (row.image)
                                                        image(row.image);
                                                    if (row.video)
                                                        video(row.video);
                                                    close();
                                                }, children: zh ? '复用参数' : 'Reuse settings' }), row.resume && row.state !== 'running' && _jsx("button", { type: "button", disabled: busy, onClick: () => void action(row), children: zh ? '继续完成' : 'Resume' }), row.task?.planId && row.state !== 'running' && row.task.clips?.map(clip => clip.shotIndex && _jsx("button", { type: "button", disabled: busy, onClick: () => void action(row, clip.shotIndex - 1), children: zh ? '重做第 ' + clip.shotIndex + ' 镜' : 'Redo shot ' + clip.shotIndex }, clip.id)), row.task?.planId && row.state === 'failed' && !row.resume && !!row.task.clips?.length && row.task.clips.length < (row.task.shot_count ?? 0) &&
                                                _jsx("button", { type: "button", disabled: busy, onClick: () => void action(row, -1), children: zh ? '只补未完成片段' : 'Retry missing shots' })] })] }), _jsxs("span", { children: [labels[row.state], row.state === 'running' && (row.task?.shot_count ? ' ' + (row.task.finished_shots ?? 0) + '/' + row.task.shot_count : row.progress !== undefined ? ' ' + row.progress + '%' : '')] })] }, row.id)), shown.length > limit && _jsx("button", { type: "button", onClick: () => setLimit(limit + 40), children: zh ? '加载更多' : 'Load more' })] })] });
}
//# sourceMappingURL=canvas-tasks.js.map