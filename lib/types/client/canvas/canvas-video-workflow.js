import { pickLocaleText } from '../locale-language.js';
const ROW_TOLERANCE_PX = 120;
/**
 * Sort nodes in visual reading order: top-to-bottom in horizontal bands,
 * then left-to-right within each band, breaking ties by node ID.
 */
export function sortByReadingOrder(nodes) {
    return [...nodes].sort((a, b) => {
        const dy = a.position.y - b.position.y;
        if (Math.abs(dy) > ROW_TOLERANCE_PX)
            return dy;
        const dx = a.position.x - b.position.x;
        if (dx !== 0)
            return dx;
        return a.id.localeCompare(b.id);
    });
}
const RATIO_CANDIDATES = [
    { ratio: '16:9', value: 16 / 9 },
    { ratio: '4:3', value: 4 / 3 },
    { ratio: '1:1', value: 1 },
    { ratio: '3:4', value: 3 / 4 },
    { ratio: '9:16', value: 9 / 16 },
];
/** Map natural image dimensions to the closest supported video/image aspect ratio. */
export function inferVideoRatio(width, height) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        return '16:9';
    }
    const actual = width / height;
    let best = RATIO_CANDIDATES[0];
    let bestDist = Math.abs(Math.log(actual / best.value));
    for (let i = 1; i < RATIO_CANDIDATES.length; i++) {
        const candidate = RATIO_CANDIDATES[i];
        const dist = Math.abs(Math.log(actual / candidate.value));
        if (dist < bestDist) {
            best = candidate;
            bestDist = dist;
        }
    }
    return best.ratio;
}
/** Return balanced canvas card dimensions for a given aspect ratio string. */
export function videoNodeDisplaySize(size) {
    switch (size) {
        case '16:9': return { w: 340, h: 208 };
        case '9:16': return { w: 220, h: 360 };
        case '1:1': return { w: 264, h: 264 };
        case '4:3': return { w: 304, h: 236 };
        case '3:4': return { w: 240, h: 312 };
        default: return { w: 320, h: 200 };
    }
}
export function getEdgeRole(edge) {
    const data = edge.data;
    return data?.role;
}
/**
 * Validate a drag-to-connect gesture between two canvas nodes and determine the
 * semantic edge role. Rejects self-loops, duplicates, full video frame slots,
 * and direct video-to-video links (videos chain through an extracted tail frame).
 */
export function isValidWorkflowConnection(source, target, existingEdges) {
    if (source === undefined || target === undefined) {
        return { ok: false, reason: 'missing-node' };
    }
    if (source.id === target.id) {
        return { ok: false, reason: 'self-loop' };
    }
    if (existingEdges.some(e => e.source === source.id && e.target === target.id)) {
        return { ok: false, reason: 'duplicate-edge' };
    }
    if (source.type === 'prompt' && (target.type === 'image' || target.type === 'video')) {
        return { ok: true, role: 'style' };
    }
    if (source.type === 'image' && target.type === 'image') {
        return { ok: true, role: 'reference' };
    }
    if (source.type === 'image' && target.type === 'video') {
        const incoming = existingEdges.filter(e => e.target === target.id);
        const hasFirst = incoming.some(e => getEdgeRole(e) === 'first');
        const hasLast = incoming.some(e => getEdgeRole(e) === 'last');
        if (hasFirst && hasLast) {
            return { ok: false, reason: 'video-frames-full' };
        }
        return { ok: true, role: hasFirst ? 'last' : 'first' };
    }
    return { ok: false, reason: 'unsupported-pair' };
}
/** Resolve all semantic upstream bindings (style cards, frames, reference images) for a node. */
export function resolveUpstreamInputs(targetId, nodes, edges) {
    const byId = new Map();
    for (const node of nodes)
        byId.set(node.id, node);
    const styleRaw = [];
    const refsRaw = [];
    let firstFrame;
    let lastFrame;
    for (const edge of edges) {
        if (edge.target !== targetId)
            continue;
        const source = byId.get(edge.source);
        if (source === undefined)
            continue;
        const role = getEdgeRole(edge);
        if (source.type === 'prompt') {
            styleRaw.push({ edgeId: edge.id, node: source });
            continue;
        }
        if (source.type === 'image') {
            if (role === 'first' && firstFrame === undefined) {
                firstFrame = { edgeId: edge.id, node: source };
            }
            else if (role === 'last' && lastFrame === undefined) {
                lastFrame = { edgeId: edge.id, node: source };
            }
            else {
                refsRaw.push({ edgeId: edge.id, node: source });
            }
        }
    }
    // Fallback for legacy/untyped image->video edges: fill first/last slot if empty.
    const target = byId.get(targetId);
    if (target?.type === 'video' && refsRaw.length > 0) {
        const remaining = [];
        for (const ref of refsRaw) {
            if (firstFrame === undefined)
                firstFrame = ref;
            else if (lastFrame === undefined)
                lastFrame = ref;
            else
                remaining.push(ref);
        }
        refsRaw.length = 0;
        refsRaw.push(...remaining);
    }
    const orderedStyles = sortByReadingOrder(styleRaw.map(r => r.node));
    const styleById = new Map(styleRaw.map(r => [r.node.id, r]));
    const styleNodes = orderedStyles
        .map(n => styleById.get(n.id))
        .filter((r) => r !== undefined);
    const orderedRefs = sortByReadingOrder(refsRaw.map(r => r.node));
    const refById = new Map(refsRaw.map(r => [r.node.id, r]));
    const referenceImages = orderedRefs
        .map(n => refById.get(n.id))
        .filter((r) => r !== undefined);
    const styleReferenceImages = styleNodes.filter(entry => (entry.node.data.imageSrc !== undefined && entry.node.data.imageSrc.length > 0)
        || entry.node.data.attachment !== undefined);
    const combinedStylePrefix = styleNodes
        .map(entry => entry.node.data.prompt.trim())
        .filter(text => text.length > 0)
        .join(', ');
    return {
        styleNodes,
        styleReferenceImages,
        ...(firstFrame === undefined ? {} : { firstFrame }),
        ...(lastFrame === undefined ? {} : { lastFrame }),
        referenceImages,
        combinedStylePrefix,
    };
}
/** Combine an upstream style prefix and a node-local prompt without duplicating identical prefixes. */
export function composeEffectivePrompt(stylePrefix, localPrompt) {
    const prefix = stylePrefix.trim();
    const body = localPrompt.trim();
    if (prefix.length === 0)
        return body;
    if (body.length === 0)
        return prefix;
    if (body.includes(prefix))
        return body;
    return `${prefix}, ${body}`;
}
/**
 * BFS downstream from `sourceNodeId` to find completed VideoNodes affected by
 * an upstream edit. Used strictly to surface stale badges — never to auto-bill.
 */
export function findDownstreamVideoIds(sourceNodeId, nodes, edges) {
    const byId = new Map();
    for (const node of nodes)
        byId.set(node.id, node);
    const adjacency = new Map();
    for (const edge of edges) {
        const list = adjacency.get(edge.source);
        if (list !== undefined)
            list.push(edge.target);
        else
            adjacency.set(edge.source, [edge.target]);
    }
    const visited = new Set([sourceNodeId]);
    const queue = [sourceNodeId];
    const staleIds = [];
    while (queue.length > 0) {
        const current = queue.shift();
        const nextIds = adjacency.get(current);
        if (nextIds === undefined)
            continue;
        for (const nextId of nextIds) {
            if (visited.has(nextId))
                continue;
            visited.add(nextId);
            const node = byId.get(nextId);
            if (node === undefined)
                continue;
            if (node.type === 'video' && node.data.status === 'completed') {
                staleIds.push(node.id);
            }
            queue.push(nextId);
        }
    }
    return staleIds;
}
/** Pure transform marking downstream completed VideoNodes as stale without mutating inputs. */
export function markDownstreamVideosStale(sourceNodeId, nodes, edges) {
    const staleSet = new Set(findDownstreamVideoIds(sourceNodeId, nodes, edges));
    if (staleSet.size === 0)
        return [...nodes];
    return nodes.map(node => {
        if (node.type !== 'video' || !staleSet.has(node.id) || node.data.stale === true)
            return node;
        return { ...node, data: { ...node.data, stale: true } };
    });
}
/** Build a VideoStudio draft pre-populated from 1 or more canvas image frames. */
export function buildInitialFramesDraft(frames, workspaceId) {
    const destination = workspaceId ? { workspaceId } : {};
    const first = frames[0];
    if (first === undefined) {
        return { prompt: '', size: '16:9', ...destination };
    }
    const size = inferVideoRatio(first.width, first.height);
    if (frames.length === 1) {
        return { prompt: '', size, firstFrame: first, ...destination };
    }
    return {
        prompt: '',
        size,
        shots: frames.map((_, index) => `Shot ${index + 1}`),
        shotSeconds: frames.map(() => 5),
        shotFrames: [...frames],
        ...destination,
    };
}
/** Compact localized label for semantic workflow edges. */
export function edgeRoleLabel(role, lang) {
    switch (role) {
        case 'first': return pickLocaleText(lang, { zh: '首帧', en: 'First' });
        case 'last': return pickLocaleText(lang, { zh: '尾帧', en: 'Last' });
        case 'style': return pickLocaleText(lang, { zh: '风格', en: 'Style' });
        case 'reference': return pickLocaleText(lang, { zh: '参考', en: 'Ref' });
        case 'tail': return pickLocaleText(lang, { zh: '尾帧提取', en: 'Tail frame' });
        default: return undefined;
    }
}
//# sourceMappingURL=canvas-video-workflow.js.map