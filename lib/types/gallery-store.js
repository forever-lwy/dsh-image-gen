import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { resolveDshHome } from './dsh-home.js';
function galleryDir() {
    return join(resolveDshHome(), 'image-gen', 'gallery');
}
function tombstoneDir() {
    return join(resolveDshHome(), 'image-gen', 'gallery-tombstones');
}
function keyFor(id) {
    return createHash('sha256').update(id).digest('hex');
}
function recordPath(id) {
    return join(galleryDir(), keyFor(id) + '.json');
}
function tombstonePath(id) {
    return join(tombstoneDir(), keyFor(id) + '.json');
}
async function exists(path) {
    try {
        await readFile(path);
        return true;
    }
    catch (error) {
        if (error.code === 'ENOENT')
            return false;
        throw error;
    }
}
async function atomicWrite(path, value) {
    await mkdir(dirname(path), { recursive: true });
    const staging = path + '.' + randomUUID() + '.tmp';
    try {
        await writeFile(staging, JSON.stringify(value), { mode: 0o600, flag: 'wx' });
        await rename(staging, path);
    }
    finally {
        await unlink(staging).catch(() => { });
    }
}
/** Store image metadata only. Attachments and vault bytes remain host-managed. */
export async function storeGalleryRecords(records) {
    for (const record of records) {
        if (await exists(tombstonePath(record.id)))
            continue;
        await atomicWrite(recordPath(record.id), record);
    }
}
export async function readGalleryRecords() {
    const names = await readdir(galleryDir()).catch((error) => {
        if (error.code === 'ENOENT')
            return [];
        throw error;
    });
    const records = [];
    for (const name of names) {
        if (!name.endsWith('.json'))
            continue;
        try {
            const record = JSON.parse(await readFile(join(galleryDir(), name), 'utf8'));
            if (typeof record.id !== 'string' || !record.attachment || typeof record.createdAt !== 'number')
                continue;
            if (await exists(tombstonePath(record.id)))
                continue;
            records.push(record);
        }
        catch {
            // A partial or manually edited record must not hide the rest of the gallery.
        }
    }
    return records.sort((a, b) => b.createdAt - a.createdAt);
}
/** Read deleted IDs so another browser can apply the same gallery tombstones. */
export async function readGalleryTombstones() {
    const names = await readdir(tombstoneDir()).catch((error) => {
        if (error.code === 'ENOENT')
            return [];
        throw error;
    });
    const ids = [];
    for (const name of names) {
        if (!name.endsWith('.json'))
            continue;
        try {
            const value = JSON.parse(await readFile(join(tombstoneDir(), name), 'utf8'));
            if (typeof value.id === 'string' && value.id.length > 0)
                ids.push(value.id);
        }
        catch {
            // Ignore a partial tombstone and keep the remaining deletion history readable.
        }
    }
    return ids;
}
export async function deleteGalleryRecords(ids) {
    for (const id of ids) {
        if (typeof id !== 'string' || id.length === 0)
            continue;
        await atomicWrite(tombstonePath(id), { id, deletedAt: Date.now() });
        await unlink(recordPath(id)).catch(() => { });
    }
}
//# sourceMappingURL=gallery-store.js.map