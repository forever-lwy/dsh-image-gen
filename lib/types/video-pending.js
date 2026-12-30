/**
 * Durable records of paid video work that the provider accepted and the plugin
 * has not stored yet. A clip record is written as soon as a submission returns
 * its upstream task ID, so a restart, a tracking timeout or a failed download
 * can poll and download that task again instead of paying for a new one.
 */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { resolveDshHome } from './dsh-home.js';
/** Providers keep finished tasks for days at most, so older records cannot be tracked any more. */
export const PENDING_VIDEO_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ID = /^[a-f0-9-]{36}$/;
function dir() {
    return join(resolveDshHome(), 'image-gen', 'video-pending');
}
function file(id) {
    if (!ID.test(id))
        throw new Error('Invalid video id');
    return join(dir(), id + '.json');
}
/** Write or replace one record. */
export async function savePending(record) {
    const path = file(record.id);
    await mkdir(dir(), { recursive: true });
    const staging = path + '.' + randomUUID() + '.tmp';
    try {
        await writeFile(staging, JSON.stringify(record), { mode: 0o600 });
        await rename(staging, path);
    }
    finally {
        await unlink(staging).catch(() => { });
    }
}
/** Forget one record. A missing record is not an error. */
export async function removePending(id) {
    await unlink(file(id)).catch((error) => {
        if (error.code !== 'ENOENT')
            throw error;
    });
}
function valid(value, id) {
    const record = value;
    if (!record || typeof record !== 'object' || record.id !== id || typeof record.owner !== 'string'
        || typeof record.endpoint !== 'string' || typeof record.model !== 'string' || typeof record.createdAt !== 'number')
        return false;
    if (record.kind === 'clip')
        return typeof record.remoteId === 'string' && record.remoteId.length > 0;
    return record.kind === 'film' && Array.isArray(record.shots) && typeof record.done === 'object' && record.done !== null;
}
/** Read one record. Expired and malformed records read as absent. */
export async function readPending(id) {
    if (!ID.test(id))
        return undefined;
    let value;
    try {
        value = JSON.parse(await readFile(file(id), 'utf8'));
    }
    catch (error) {
        if (error.code === 'ENOENT' || error instanceof SyntaxError)
            return undefined;
        throw error;
    }
    if (!valid(value, id))
        return undefined;
    if (Date.now() - value.createdAt > PENDING_VIDEO_TTL_MS) {
        await removePending(id).catch(() => { });
        return undefined;
    }
    return value;
}
/** Every live record. */
export async function listPending() {
    const names = await readdir(dir()).catch((error) => {
        if (error.code === 'ENOENT')
            return [];
        throw error;
    });
    const records = [];
    for (const name of names) {
        if (!name.endsWith('.json'))
            continue;
        const record = await readPending(name.slice(0, -5)).catch(() => undefined);
        if (record)
            records.push(record);
    }
    return records;
}
/**
 * What can still be finished for one task without a new paid request: a
 * single clip whose upstream task is known, or a film that has upstream tasks
 * to track or only needs its finished clips joined.
 * @returns undefined when nothing can be finished or the task belongs to another owner.
 */
export async function pendingWork(owner, id) {
    const record = await readPending(id);
    if (!record || record.owner !== owner)
        return undefined;
    if (record.kind === 'clip')
        return record.shot ? undefined : { clips: [record] };
    const clips = (await listPending()).filter((clip) => clip.kind === 'clip' && clip.owner === owner && clip.shot?.filmId === id);
    if (!clips.length && Object.keys(record.done).length < record.shots.length)
        return undefined;
    return { film: record, clips };
}
//# sourceMappingURL=video-pending.js.map