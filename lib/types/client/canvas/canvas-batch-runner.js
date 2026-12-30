import { composeEffectivePrompt, getEdgeRole, resolveUpstreamInputs, sortByReadingOrder, } from './canvas-video-workflow.js';
function imageHasMedia(node) {
    return node.data.src.length > 0 || node.data.attachment !== undefined;
}
function isRunnableDraftImage(node) {
    if (node.type !== 'image')
        return false;
    if (imageHasMedia(node))
        return false;
    if (node.data.pending !== undefined)
        return false;
    if (node.data.generating !== undefined && node.data.generating.error === undefined)
        return false;
    return true;
}
function isRunnableVideoNode(node) {
    if (node.type !== 'video')
        return false;
    if (node.data.isFilm === true)
        return false;
    // Retrying a submitted clip requires a separate, explicit action.
    return node.data.status === 'idle';
}
/**
 * 将待生成的图片草稿按 `reference` 边做 Kahn 拓扑分层（Wave）。
 * 原因：Agent 铺设的分镜常存在 `首帧1 --reference--> 首帧2 --reference--> 首帧3` 的视觉连贯链，
 * 若全量并发会让下游拿不到刚生成的上游参考图；按波次推进既提速又能锁住画面一致性。
 */
export function planDraftImageWaves(nodes, edges, selectedIds) {
    const candidates = [];
    const skippedMissingPrompt = [];
    for (const node of nodes) {
        if (selectedIds !== undefined && !selectedIds.has(node.id))
            continue;
        if (!isRunnableDraftImage(node))
            continue;
        const upstream = resolveUpstreamInputs(node.id, nodes, edges);
        const effectivePrompt = composeEffectivePrompt(upstream.combinedStylePrefix, node.data.prompt ?? '');
        if (effectivePrompt.length === 0) {
            skippedMissingPrompt.push(node);
        }
        else {
            candidates.push(node);
        }
    }
    if (candidates.length === 0) {
        return { waves: [], ordered: [], skippedMissingPrompt };
    }
    const candidateById = new Map();
    for (const node of candidates)
        candidateById.set(node.id, node);
    const inDegree = new Map();
    const outgoing = new Map();
    for (const node of candidates) {
        inDegree.set(node.id, 0);
        outgoing.set(node.id, []);
    }
    // Track unique dependency pairs inside the candidate set so duplicate edges don't inflate inDegree.
    const seenPairs = new Set();
    for (const edge of edges) {
        if (edge.source === edge.target)
            continue;
        const role = getEdgeRole(edge);
        if (role !== undefined && role !== 'reference' && role !== 'derive')
            continue;
        if (!candidateById.has(edge.source) || !candidateById.has(edge.target))
            continue;
        const pairKey = `${edge.source}->${edge.target}`;
        if (seenPairs.has(pairKey))
            continue;
        seenPairs.add(pairKey);
        inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
        outgoing.get(edge.source)?.push(edge.target);
    }
    const waves = [];
    const placed = new Set();
    while (placed.size < candidates.length) {
        const frontier = [];
        for (const node of candidates) {
            if (placed.has(node.id))
                continue;
            if ((inDegree.get(node.id) ?? 0) === 0)
                frontier.push(node);
        }
        // Cycle safety valve: drain remaining nodes in reading order so scheduling never loops forever.
        if (frontier.length === 0) {
            const remaining = sortByReadingOrder(candidates.filter(n => !placed.has(n.id)));
            waves.push(remaining);
            for (const node of remaining)
                placed.add(node.id);
            break;
        }
        const sortedWave = sortByReadingOrder(frontier);
        waves.push(sortedWave);
        for (const node of sortedWave) {
            placed.add(node.id);
            for (const nextId of outgoing.get(node.id) ?? []) {
                inDegree.set(nextId, Math.max(0, (inDegree.get(nextId) ?? 0) - 1));
            }
        }
    }
    return {
        waves,
        ordered: waves.flat(),
        skippedMissingPrompt,
    };
}
/**
 * 筛选并排序可批量执行的视频草稿节点。
 * 原因：若视频绑定了尚未生成的首帧/尾帧草稿，直接提交会产生无参考图或失败请求，
 * 因此自动归入 `waitingOnDraftFrames` 并在确认弹窗里明确提示先生成首帧。
 */
export function planDraftVideoQueue(nodes, edges, selectedIds) {
    const readyRaw = [];
    const waitingOnDraftFrames = [];
    const skippedMissingPrompt = [];
    for (const node of nodes) {
        if (selectedIds !== undefined && !selectedIds.has(node.id))
            continue;
        if (!isRunnableVideoNode(node))
            continue;
        const upstream = resolveUpstreamInputs(node.id, nodes, edges);
        const effectivePrompt = composeEffectivePrompt(upstream.combinedStylePrefix, node.data.prompt);
        if (effectivePrompt.length === 0) {
            skippedMissingPrompt.push(node);
            continue;
        }
        const missingFirst = upstream.firstFrame !== undefined && !imageHasMedia(upstream.firstFrame.node);
        const missingLast = upstream.lastFrame !== undefined && !imageHasMedia(upstream.lastFrame.node);
        if (missingFirst || missingLast) {
            waitingOnDraftFrames.push(node);
            continue;
        }
        readyRaw.push(node);
    }
    const ready = sortByReadingOrder(readyRaw);
    const totalSeconds = ready.reduce((sum, node) => {
        const parsed = Number(node.data.seconds);
        const secs = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 5;
        return sum + secs;
    }, 0);
    return {
        ready,
        waitingOnDraftFrames: sortByReadingOrder(waitingOnDraftFrames),
        skippedMissingPrompt,
        totalSeconds,
    };
}
function isRunnableImageForRework(node) {
    if (node.type !== 'image')
        return false;
    if (node.data.pending !== undefined)
        return false;
    if (node.data.generating !== undefined && node.data.generating.error === undefined)
        return false;
    return true;
}
function isRunnableVideoForRework(node) {
    if (node.type !== 'video')
        return false;
    const { status } = node.data;
    return status !== 'submitting' && status !== 'processing' && status !== 'downloading';
}
function buildImageWaves(candidates, edges) {
    if (candidates.length === 0)
        return [];
    const candidateById = new Map();
    for (const node of candidates)
        candidateById.set(node.id, node);
    const inDegree = new Map();
    const outgoing = new Map();
    for (const node of candidates) {
        inDegree.set(node.id, 0);
        outgoing.set(node.id, []);
    }
    const seenPairs = new Set();
    for (const edge of edges) {
        if (edge.source === edge.target)
            continue;
        const role = getEdgeRole(edge);
        if (role !== undefined && role !== 'reference' && role !== 'derive')
            continue;
        if (!candidateById.has(edge.source) || !candidateById.has(edge.target))
            continue;
        const pairKey = `${edge.source}->${edge.target}`;
        if (seenPairs.has(pairKey))
            continue;
        seenPairs.add(pairKey);
        inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
        outgoing.get(edge.source)?.push(edge.target);
    }
    const waves = [];
    const placed = new Set();
    while (placed.size < candidates.length) {
        const frontier = [];
        for (const node of candidates) {
            if (placed.has(node.id))
                continue;
            if ((inDegree.get(node.id) ?? 0) === 0)
                frontier.push(node);
        }
        if (frontier.length === 0) {
            const remaining = sortByReadingOrder(candidates.filter(n => !placed.has(n.id)));
            waves.push(remaining);
            for (const node of remaining)
                placed.add(node.id);
            break;
        }
        const sortedWave = sortByReadingOrder(frontier);
        waves.push(sortedWave);
        for (const node of sortedWave) {
            placed.add(node.id);
            for (const nextId of outgoing.get(node.id) ?? []) {
                inDegree.set(nextId, Math.max(0, (inDegree.get(nextId) ?? 0) - 1));
            }
        }
    }
    return waves;
}
/**
 * 为 Agent 审片改写的目标节点集合制定定向返工计划：
 * 1. 允许重跑已生成过的图片节点（保留原版本栈 `versions[]`），仍按 `reference` 边做波次分层；
 * 2. 若改写的视频依赖同批次将要重跑的首/尾帧图片，视为本轮就绪（执行顺序严格先图后视频）。
 */
export function planTargetedRework(nodes, edges, targetIds) {
    const imageCandidates = [];
    const skippedImages = [];
    for (const node of nodes) {
        if (!targetIds.has(node.id))
            continue;
        if (!isRunnableImageForRework(node))
            continue;
        const upstream = resolveUpstreamInputs(node.id, nodes, edges);
        const effectivePrompt = composeEffectivePrompt(upstream.combinedStylePrefix, node.data.prompt ?? '');
        if (effectivePrompt.length === 0)
            skippedImages.push(node);
        else
            imageCandidates.push(node);
    }
    const imageWaves = buildImageWaves(imageCandidates, edges);
    const orderedImages = imageWaves.flat();
    const scheduledImageIds = new Set(orderedImages.map(n => n.id));
    const readyVideosRaw = [];
    const waitingVideosRaw = [];
    const skippedVideos = [];
    for (const node of nodes) {
        if (!targetIds.has(node.id))
            continue;
        if (!isRunnableVideoForRework(node))
            continue;
        const upstream = resolveUpstreamInputs(node.id, nodes, edges);
        const effectivePrompt = composeEffectivePrompt(upstream.combinedStylePrefix, node.data.prompt);
        if (effectivePrompt.length === 0) {
            skippedVideos.push(node);
            continue;
        }
        const missingFirst = upstream.firstFrame !== undefined
            && !imageHasMedia(upstream.firstFrame.node)
            && !scheduledImageIds.has(upstream.firstFrame.node.id);
        const missingLast = upstream.lastFrame !== undefined
            && !imageHasMedia(upstream.lastFrame.node)
            && !scheduledImageIds.has(upstream.lastFrame.node.id);
        if (missingFirst || missingLast) {
            waitingVideosRaw.push(node);
        }
        else {
            readyVideosRaw.push(node);
        }
    }
    const readyVideos = sortByReadingOrder(readyVideosRaw);
    const totalSeconds = readyVideos.reduce((sum, node) => {
        const parsed = Number(node.data.seconds);
        const secs = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 5;
        return sum + secs;
    }, 0);
    return {
        images: {
            waves: imageWaves,
            ordered: orderedImages,
            skippedMissingPrompt: skippedImages,
        },
        videos: {
            ready: readyVideos,
            waitingOnDraftFrames: sortByReadingOrder(waitingVideosRaw),
            skippedMissingPrompt: skippedVideos,
            totalSeconds,
        },
        totalCount: orderedImages.length + readyVideos.length,
    };
}
/**
 * 按波次执行受控并发队列：波次间严格屏障等待，波次内最多 `concurrency` 路并发。
 * 中止信号（`signal.abort()`）不会强杀已发出的付费任务，而是阻止所有未开始的节点继续扣费。
 */
export async function runWavesWithConcurrency(waves, concurrency, worker, options = {}) {
    const signal = options.signal ?? new AbortController().signal;
    const limit = Math.max(1, Math.floor(concurrency));
    const total = waves.reduce((sum, wave) => sum + wave.length, 0);
    const completedIds = [];
    const failedIds = [];
    const cancelledIds = [];
    const activeLabels = [];
    let running = 0;
    const emitProgress = () => {
        const activeLabel = activeLabels[0];
        options.onProgress?.({
            total,
            completed: completedIds.length,
            failed: failedIds.length,
            cancelled: cancelledIds.length,
            running,
            ...(activeLabel === undefined ? {} : { activeLabel }),
        });
    };
    emitProgress();
    for (let waveIndex = 0; waveIndex < waves.length; waveIndex++) {
        const wave = waves[waveIndex];
        if (signal.aborted) {
            for (const item of wave)
                cancelledIds.push(item.id);
            emitProgress();
            continue;
        }
        let cursor = 0;
        const runNext = async () => {
            while (cursor < wave.length) {
                const myIdx = cursor;
                cursor += 1;
                const item = wave[myIdx];
                if (signal.aborted) {
                    cancelledIds.push(item.id);
                    emitProgress();
                    continue;
                }
                const label = options.labelOf?.(item);
                running += 1;
                if (label !== undefined)
                    activeLabels.push(label);
                emitProgress();
                try {
                    const ok = await worker(item, signal);
                    if (ok)
                        completedIds.push(item.id);
                    else if (signal.aborted)
                        cancelledIds.push(item.id);
                    else
                        failedIds.push(item.id);
                }
                catch {
                    if (signal.aborted)
                        cancelledIds.push(item.id);
                    else
                        failedIds.push(item.id);
                }
                finally {
                    running -= 1;
                    if (label !== undefined) {
                        const idx = activeLabels.indexOf(label);
                        if (idx >= 0)
                            activeLabels.splice(idx, 1);
                    }
                    emitProgress();
                }
            }
        };
        const slots = Math.min(limit, wave.length);
        await Promise.all(Array.from({ length: slots }, () => runNext()));
    }
    return {
        total,
        completedIds,
        failedIds,
        cancelledIds,
        aborted: signal.aborted,
    };
}
//# sourceMappingURL=canvas-batch-runner.js.map