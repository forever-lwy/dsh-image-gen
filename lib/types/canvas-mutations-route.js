import { CANVAS_MAX_MUTATION_OPS, CANVAS_MAX_NODE_ID_CHARS, } from './shared.js';
import { CANVAS_MUTATION_MAX_WAIT_MS } from './canvas-mutations.js';
const MAX_CLIENT_INSTANCE_CHARS = 64;
const MAX_MUTATION_ID_CHARS = 128;
const MAX_ERROR_CHARS = 400;
const MAX_SKIP_REASON_CHARS = 128;
const VALID_OP_NAMES = new Set([
    'add_node',
    'update_node',
    'connect',
    'disconnect',
    'remove_nodes',
    'auto_layout',
    'focus_nodes',
]);
/** Serve one mutation long-poll GET or ACK POST request. */
export async function serveCanvasMutations(req, res, deps) {
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (origin !== undefined && host !== undefined && origin !== `http://${host}` && origin !== `https://${host}`) {
        return jsonError(res, 403, 'origin-rejected');
    }
    if (req.method === 'GET') {
        const url = new URL(req.url ?? '/', `http://${host ?? 'localhost'}`);
        const clientInstance = url.searchParams.get('clientInstance') ?? '';
        if (clientInstance.length === 0 || clientInstance.length > MAX_CLIENT_INSTANCE_CHARS) {
            return jsonError(res, 400, 'invalid-client-instance');
        }
        const afterSeq = parseNonNegativeIntParam(url.searchParams.get('afterSeq'), 0, Number.MAX_SAFE_INTEGER);
        const waitMs = parseNonNegativeIntParam(url.searchParams.get('waitMs'), 0, CANVAS_MUTATION_MAX_WAIT_MS);
        if (afterSeq === undefined || waitMs === undefined) {
            return jsonError(res, 400, 'invalid-poll-params');
        }
        if (!deps.mirror.has(clientInstance)) {
            res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
            res.end(JSON.stringify({ known: false, mutations: [] }));
            return;
        }
        const abortController = new AbortController();
        const onClose = () => { abortController.abort(); };
        req.once('close', onClose);
        try {
            const mutations = await deps.queue.waitForMutations(clientInstance, afterSeq, waitMs, abortController.signal);
            if (res.writableEnded || res.destroyed)
                return;
            res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
            res.end(JSON.stringify({ known: true, mutations }));
        }
        finally {
            req.removeListener('close', onClose);
        }
        return;
    }
    if (req.method === 'POST') {
        if (!(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) {
            return jsonError(res, 415, 'json-required');
        }
        let body;
        try {
            body = JSON.parse(await readBody(req, deps.maxBodyBytes));
        }
        catch (error) {
            return jsonError(res, error instanceof Error && error.message === 'request-too-large' ? 413 : 400, 'invalid-request');
        }
        const ack = parseCanvasMutationAck(body);
        if (ack === undefined)
            return jsonError(res, 400, 'invalid-mutation-ack');
        deps.queue.acknowledge(ack);
        res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
        res.end(JSON.stringify({ ok: true }));
        return;
    }
    return jsonError(res, 405, 'method-not-allowed');
}
/** Validate one untrusted mutation ACK payload at the HTTP boundary. */
export function parseCanvasMutationAck(value) {
    const record = plainRecord(value);
    if (record === undefined)
        return undefined;
    const clientInstance = boundedString(record.clientInstance, 1, MAX_CLIENT_INSTANCE_CHARS);
    const mutationId = boundedString(record.mutationId, 1, MAX_MUTATION_ID_CHARS);
    if (clientInstance === undefined || mutationId === undefined)
        return undefined;
    if (typeof record.ok !== 'boolean')
        return undefined;
    const appliedNodeIds = parseIdArray(record.appliedNodeIds, CANVAS_MAX_MUTATION_OPS * 4);
    const appliedEdgeIds = parseIdArray(record.appliedEdgeIds, CANVAS_MAX_MUTATION_OPS * 6);
    if (appliedNodeIds === undefined || appliedEdgeIds === undefined)
        return undefined;
    let removedNodeIds;
    if (record.removedNodeIds !== undefined) {
        removedNodeIds = parseIdArray(record.removedNodeIds, CANVAS_MAX_MUTATION_OPS * 4);
        if (removedNodeIds === undefined)
            return undefined;
    }
    let skippedOps;
    if (record.skippedOps !== undefined) {
        if (!Array.isArray(record.skippedOps) || record.skippedOps.length > CANVAS_MAX_MUTATION_OPS * 4) {
            return undefined;
        }
        const parsed = [];
        for (const raw of record.skippedOps) {
            const item = plainRecord(raw);
            if (item === undefined)
                return undefined;
            if (typeof item.index !== 'number' || !Number.isInteger(item.index) || item.index < 0)
                return undefined;
            if (typeof item.op !== 'string' || !VALID_OP_NAMES.has(item.op))
                return undefined;
            const reason = boundedString(item.reason, 1, MAX_SKIP_REASON_CHARS);
            if (reason === undefined)
                return undefined;
            parsed.push({ index: item.index, op: item.op, reason });
        }
        skippedOps = parsed;
    }
    let error;
    if (record.error !== undefined) {
        error = boundedString(record.error, 0, MAX_ERROR_CHARS);
        if (error === undefined)
            return undefined;
    }
    return {
        clientInstance,
        mutationId,
        ok: record.ok,
        appliedNodeIds,
        appliedEdgeIds,
        ...(removedNodeIds === undefined ? {} : { removedNodeIds }),
        ...(skippedOps === undefined ? {} : { skippedOps }),
        ...(error === undefined ? {} : { error }),
    };
}
function parseNonNegativeIntParam(raw, fallback, max) {
    if (raw === null || raw.length === 0)
        return fallback;
    if (!/^\d+$/.test(raw))
        return undefined;
    const num = Number(raw);
    if (!Number.isSafeInteger(num) || num < 0 || num > max)
        return undefined;
    return num;
}
function parseIdArray(value, maxLen) {
    if (!Array.isArray(value) || value.length > maxLen)
        return undefined;
    const result = [];
    for (const item of value) {
        const id = boundedString(item, 1, CANVAS_MAX_NODE_ID_CHARS);
        if (id === undefined)
            return undefined;
        result.push(id);
    }
    return result;
}
function plainRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : undefined;
}
function boundedString(value, min, max) {
    if (typeof value !== 'string' || value.length < min || value.length > max)
        return undefined;
    return value;
}
async function readBody(req, maxBytes) {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        bytes += buffer.byteLength;
        if (bytes > maxBytes)
            throw new Error('request-too-large');
        chunks.push(buffer);
    }
    return Buffer.concat(chunks).toString('utf8');
}
function jsonError(res, status, code) {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ error: code }));
}
//# sourceMappingURL=canvas-mutations-route.js.map