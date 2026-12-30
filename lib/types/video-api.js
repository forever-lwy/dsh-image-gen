import { guardedFetch, readResponseBody } from './fetch-diagnostics.js';
import { streamPublicFile } from './public-image-download.js';
import { assertStrictDownloadTransport } from './provider-transport.js';
import { redactSecrets } from './redact.js';
import { videoEndpointProblem } from './video-config.js';
import { parseImageDimensions } from './custom-image-protocol.js';
import { customVideoEndpoint, readSafeDotPath, renderCustomVideoBody, renderCustomVideoPollBody, } from './custom-video-protocol.js';
/**
 * The provider reported that the task itself failed or was cancelled. Polling
 * it again cannot succeed, unlike a transport error or a tracking timeout.
 */
export class VideoTaskFailed extends Error {
}
export const MAX_VIDEO_BYTES = 256 * 1024 * 1024;
/** Credential-bearing video requests may use HTTP only for an explicit local loopback service. */
export function assertSecureVideoEndpoint(value, credentialBearing = true) {
    const problem = videoEndpointProblem(value, credentialBearing);
    if (problem === 'invalid')
        throw new Error('Invalid video endpoint');
    if (problem === 'insecure')
        throw new Error('Video API credentials require an HTTPS endpoint. HTTP is allowed only for localhost.');
    return new URL(value.trim());
}
const STATUSES = {
    queued: 'queued', pending: 'queued', submitted: 'queued', inqueue: 'queued', in_queue: 'queued',
    in_progress: 'processing', inprogress: 'processing', processing: 'processing', running: 'processing',
    completed: 'completed', succeeded: 'completed', succeed: 'completed', success: 'completed', done: 'completed', finished: 'completed',
    failed: 'failed', cancelled: 'failed', canceled: 'failed', expired: 'failed',
};
export function videoStatus(value) {
    return typeof value === 'string' ? STATUSES[value.toLowerCase()] : undefined;
}
export function record(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
}
// Providers take a ratio. Reduce exact pixels so one tool argument fits every provider.
export function videoRatio(size) {
    const text = size?.trim();
    const parts = /^(\d+)\s*([:xX*\u00d7])\s*(\d+)$/.exec(text ?? '');
    if (!parts)
        return text || undefined;
    let a = Number(parts[1]), b = Number(parts[3]);
    if (parts[2] !== ':' && a && b)
        for (let x = a, y = b;;) {
            if (!y) {
                a /= x;
                b /= x;
                break;
            }
            [x, y] = [y, x % y];
        }
    return a + ':' + b;
}
const CONNECT_CODES = new Set(['UND_ERR_CONNECT_TIMEOUT', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'EHOSTUNREACH', 'ENETUNREACH']);
/** True only when no connection was made, so sending the request again cannot create a second paid task. */
export function connectFailure(error) {
    for (let value = error, depth = 0; value && typeof value === 'object' && depth < 5; depth++) {
        const { code, cause } = value;
        if (typeof code === 'string' && CONNECT_CODES.has(code))
            return true;
        value = cause;
    }
    return false;
}
/** A transport failure, rate limit or server error that a read-only request may retry. */
export function transientFailure(error) {
    const { status, cause } = error;
    return Boolean(cause) || status === 408 || status === 425 || status === 429 || (status !== undefined && status >= 500);
}
/** Inline an image for a provider that takes one in the request body. */
export function imageDataUrl(image) {
    return `data:${image.mediaType};base64,${image.data}`;
}
export function videoId(value) {
    if (!value || typeof value !== 'string' || ['.', '..'].includes(value))
        throw new Error('Video API did not return a usable id');
    return value;
}
async function* chunks(response, limit) {
    if (!response.body || Number(response.headers.get('content-length')) > limit) {
        await response.body?.cancel();
        throw new Error('Missing or oversized video API response');
    }
    let total = 0;
    const reader = response.body.getReader();
    try {
        for (;;) {
            const { value, done } = await readResponseBody(response, () => reader.read());
            if (done)
                break;
            total += value.byteLength;
            if (total > limit)
                throw new Error('Video API response exceeds the size limit');
            yield value;
        }
    }
    finally {
        await reader.cancel().catch(() => { });
    }
}
function detail(value) {
    const error = value.error;
    const text = typeof error === 'string' ? error : record(error)?.message;
    return (typeof text === 'string' && text) || (typeof value.message === 'string' && value.message) || 'No error details';
}
export function videoHttp({ base, key, transport, strictDownloads }) {
    const root = assertSecureVideoEndpoint(base, key.trim().length > 0);
    root.pathname = root.pathname.replace(/\/+$/, '');
    const clean = (text) => redactSecrets(String(text), key).slice(0, 600);
    async function read(response, limit = 1024 * 1024) {
        const parts = [];
        for await (const chunk of chunks(response, limit))
            parts.push(chunk);
        const text = Buffer.concat(parts).toString();
        try {
            const data = record(JSON.parse(text));
            if (data)
                return data;
        }
        catch { /* A relay can return a plain-text HTTP error. */ }
        if (!response.ok)
            return { error: clean(text) };
        throw new Error('Video API returned invalid JSON');
    }
    async function send(label, url, signal, init = {}) {
        const post = init.body !== undefined;
        const response = await guardedFetch(label, signal, () => (transport?.fetch ?? fetch)(url, {
            method: post ? 'POST' : 'GET',
            headers: { ...init.headers, ...(post ? { 'content-type': 'application/json' } : {}) },
            ...(post ? { body: JSON.stringify(init.body) } : {}),
            redirect: init.redirect ?? 'error', signal,
        }), key);
        if (!response.ok) {
            const text = await read(response).then(detail, () => response.statusText);
            throw Object.assign(new Error(`${label} HTTP ${response.status}: ${clean(text)}`), { status: response.status });
        }
        return response;
    }
    return {
        base: root.href.replace(/\/+$/, ''), clean, read, send, detail,
        stream: (response) => chunks(response, MAX_VIDEO_BYTES),
        async json(label, url, signal, init, limit) {
            return read(await send(label, url, signal, init), limit);
        },
        state(raw, error, url) {
            const status = videoStatus(raw);
            if (status === 'failed')
                throw new VideoTaskFailed('Video generation failed: ' + clean(typeof error === 'string' ? error : detail({ error })));
            if (!status)
                throw new Error('Unexpected video status: ' + clean(String(raw)));
            if (status !== 'completed')
                return { status, warnings: [] };
            if (typeof url !== 'string' || !url)
                throw new Error('Video API reported completion without a video URL');
            return { status, warnings: [], url };
        },
        // The key only travels to the API origin. Result links on a CDN are fetched without it.
        // A link on the configured API origin reaches the destination the user chose
        // and the API calls already use, with redirects refused. Strict downloads
        // pin only provider-chosen hosts to a public HTTPS address, so a local
        // ComfyUI server or a loopback relay keeps delivering its own results.
        async fetchUrl(value, signal, headers) {
            let url;
            try {
                url = new URL(value ?? '', root.href + '/');
            }
            catch { /* Reported below. */ }
            if (!value || !url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password)
                throw new Error('Video API returned an invalid video URL');
            if (url.origin === root.origin)
                return chunks(await send('Download video', url.href, signal, { headers }), MAX_VIDEO_BYTES);
            if (strictDownloads) {
                assertStrictDownloadTransport(transport);
                if (url.protocol !== 'https:' || (url.port && url.port !== '443')) {
                    throw new Error('Strict downloads require the video result link to use public HTTPS on port 443');
                }
                return streamPublicFile(url.href, { maxBytes: MAX_VIDEO_BYTES, signal, timeoutMs: 0, headers: { accept: 'video/mp4,*/*' } });
            }
            return chunks(await send('Download video', url.href, signal, { redirect: 'follow' }), MAX_VIDEO_BYTES);
        },
    };
}
function links(value) {
    return Array.isArray(value) ? value : [];
}
export function openaiVideoApi(options) {
    const http = videoHttp(options);
    const videos = http.base + '/videos';
    const headers = { authorization: 'Bearer ' + options.key };
    const check = (data) => {
        const status = videoStatus(data.status);
        if (status === 'failed' || data.error)
            throw new VideoTaskFailed('Video generation failed: ' + http.clean(http.detail(data)));
        if (!status)
            throw new Error('Unexpected video status: ' + http.clean(String(data.status)));
        const warnings = Array.isArray(data.warnings) ? data.warnings.slice(0, 10).map(http.clean) : [];
        // Relays report the finished file under different names. /content stays the first choice.
        const url = status === 'completed' ? [data.url, data.video_url, record(data.content)?.video_url, record(data.metadata)?.url,
            ...links(data.unsigned_urls), ...links(data.urls)].find((link) => typeof link === 'string' && link.length > 0) : undefined;
        return { status, id: data.id, warnings, ...(typeof data.progress === 'number' ? { progress: data.progress } : {}), ...(url ? { url } : {}) };
    };
    return {
        async submit({ extra, ...input }, signal) {
            const task = check(await http.json('Submit video', videos, signal, { headers, body: { ...input, ...extra } }));
            // Relay IDs may wrap an internal task_id. Only the public id is valid for /videos.
            return { ...task, id: videoId(task.id) };
        },
        async poll(id, signal) {
            const { id: _, ...state } = check(await http.json('Poll video', videos + '/' + encodeURIComponent(id), signal, { headers }));
            return state;
        },
        async download(id, signal, url) {
            try {
                const response = await http.send('Download video', videos + '/' + encodeURIComponent(id) + '/content', signal, { headers });
                if (response.headers.get('content-type')?.includes('json'))
                    throw new Error('Download video: ' + http.clean(http.detail(await http.read(response))));
                return http.stream(response);
            }
            catch (cause) {
                if (!url || signal.aborted)
                    throw cause;
                return http.fetchUrl(url, signal, headers);
            }
        },
    };
}
/** Async video adapter driven by a validated declarative {@link CustomVideoProtocol}. */
export function customVideoApi(options) {
    const { protocol } = options;
    const http = videoHttp(options);
    const headers = { authorization: 'Bearer ' + options.key };
    const extractUrl = (data) => {
        if (protocol.videoUrlPath) {
            const value = readSafeDotPath(data, protocol.videoUrlPath);
            if (typeof value === 'string' && value.length > 0)
                return value;
        }
        return [
            data.url,
            data.video_url,
            record(data.content)?.video_url,
            record(data.metadata)?.url,
            ...links(data.unsigned_urls),
            ...links(data.urls),
        ].find((link) => typeof link === 'string' && link.length > 0);
    };
    const extractError = (data) => {
        if (protocol.errorPath) {
            const value = readSafeDotPath(data, protocol.errorPath);
            if (typeof value === 'string' && value.length > 0)
                return value;
        }
        return http.detail(data);
    };
    const inspectState = (data, allowMissingStatus) => {
        const rawStatus = readSafeDotPath(data, protocol.statusPath ?? 'status');
        if (rawStatus === undefined && allowMissingStatus) {
            return { status: 'queued', warnings: [] };
        }
        const status = videoStatus(rawStatus);
        if (status === 'failed') {
            throw new VideoTaskFailed('Video generation failed: ' + http.clean(extractError(data)));
        }
        if (!status) {
            throw new Error('Unexpected video status: ' + http.clean(String(rawStatus)));
        }
        if (status === 'completed') {
            const url = extractUrl(data);
            return { status, warnings: [], ...(url ? { url } : {}) };
        }
        return { status, warnings: [] };
    };
    return {
        async submit(input, signal) {
            const endpoint = customVideoEndpoint(http.base, protocol.submitPath ?? 'videos');
            const ratio = videoRatio(input.size);
            const mappedSize = ratio !== undefined ? protocol.sizeMap?.[ratio] : undefined;
            const resolvedSize = mappedSize ?? input.size;
            const dims = parseImageDimensions(resolvedSize);
            const parsedSeconds = input.seconds ? Number(input.seconds) : undefined;
            const seconds = parsedSeconds !== undefined && Number.isFinite(parsedSeconds) && parsedSeconds > 0
                ? parsedSeconds
                : undefined;
            const firstFrame = input.firstFrame ? imageDataUrl(input.firstFrame) : undefined;
            const lastFrame = input.lastFrame ? imageDataUrl(input.lastFrame) : undefined;
            const reference = input.reference ? imageDataUrl(input.reference) : undefined;
            const images = [firstFrame ?? reference, lastFrame].filter((item) => item !== undefined);
            const body = protocol.submitBody !== undefined
                ? {
                    ...renderCustomVideoBody(protocol.submitBody, {
                        model: input.model,
                        prompt: input.prompt,
                        ...(resolvedSize !== undefined ? { size: resolvedSize } : {}),
                        ...(ratio !== undefined ? { ratio } : {}),
                        ...(dims.width !== undefined ? { width: dims.width } : {}),
                        ...(dims.height !== undefined ? { height: dims.height } : {}),
                        ...(seconds !== undefined ? { seconds } : {}),
                        ...(input.seconds !== undefined ? { secondsText: input.seconds } : {}),
                        ...(firstFrame !== undefined ? { firstFrame } : {}),
                        ...(lastFrame !== undefined ? { lastFrame } : {}),
                        ...(reference !== undefined ? { reference } : {}),
                        ...(images.length > 0 ? { images } : {}),
                    }),
                    ...(input.extra ?? {}),
                }
                : {
                    model: input.model,
                    prompt: input.prompt,
                    ...(input.size !== undefined ? { size: input.size } : {}),
                    ...(input.seconds !== undefined ? { seconds: input.seconds } : {}),
                    ...(input.extra ?? {}),
                };
            const data = await http.json('Submit video', endpoint, signal, { headers, body });
            const rawId = readSafeDotPath(data, protocol.taskIdPath ?? 'id');
            const id = videoId(rawId);
            const state = inspectState(data, true);
            return { ...state, id };
        },
        async poll(id, signal) {
            const method = protocol.pollMethod ?? 'GET';
            const endpoint = customVideoEndpoint(http.base, protocol.pollPath ?? 'videos/{{id}}', id);
            const data = method === 'POST'
                ? await http.json('Poll video', endpoint, signal, {
                    headers,
                    body: protocol.pollBody ? renderCustomVideoPollBody(protocol.pollBody, id) : { id },
                })
                : await http.json('Poll video', endpoint, signal, { headers });
            return inspectState(data, false);
        },
        async download(id, signal, url) {
            if (protocol.downloadPath) {
                try {
                    const response = await http.send('Download video', customVideoEndpoint(http.base, protocol.downloadPath, id), signal, { headers });
                    if (response.headers.get('content-type')?.includes('json')) {
                        throw new Error('Download video: ' + http.clean(http.detail(await http.read(response))));
                    }
                    return http.stream(response);
                }
                catch (cause) {
                    if (!url || signal.aborted)
                        throw cause;
                    return http.fetchUrl(url, signal, headers);
                }
            }
            return http.fetchUrl(url, signal, headers);
        },
    };
}
//# sourceMappingURL=video-api.js.map