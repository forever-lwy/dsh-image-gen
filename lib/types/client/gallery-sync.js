import { GALLERY_ROUTE } from '../shared.js';
/** Best-effort process-side mirror for browser gallery metadata. */
export async function pushGalleryMirror(records, deletedIds = []) {
    if (records.length === 0 && deletedIds.length === 0)
        return;
    const response = await fetch(GALLERY_ROUTE, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ records, deletedIds }),
    });
    if (!response.ok)
        throw new Error('Gallery mirror unavailable (HTTP ' + String(response.status) + ')');
}
export async function readGalleryMirror() {
    const response = await fetch(GALLERY_ROUTE, { credentials: 'same-origin' });
    if (!response.ok)
        throw new Error('Gallery mirror unavailable (HTTP ' + String(response.status) + ')');
    const payload = await response.json();
    return {
        records: Array.isArray(payload.records) ? payload.records : [],
        deletedIds: Array.isArray(payload.deletedIds) ? payload.deletedIds.filter((id) => typeof id === 'string') : [],
    };
}
//# sourceMappingURL=gallery-sync.js.map