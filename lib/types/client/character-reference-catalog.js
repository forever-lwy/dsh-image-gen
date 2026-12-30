import { INSPIRATION_ROUTE } from '../shared.js';
let catalogRequest;
/** Load the character catalog from the local DSH route instead of bundling it in the browser. */
export function fetchCharacterReferenceCatalog() {
    catalogRequest ??= requestCharacterReferenceCatalog().catch(error => {
        catalogRequest = undefined;
        throw error;
    });
    return catalogRequest;
}
async function requestCharacterReferenceCatalog() {
    const response = await fetch(`${INSPIRATION_ROUTE}/character/catalog`, {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !isPublicCharacterReferenceCatalog(payload)) {
        const error = isRecord(payload) && typeof payload.error === 'string' ? payload.error : '角色参考库目录加载失败';
        throw new Error(error);
    }
    return payload;
}
function isPublicCharacterReferenceCatalog(value) {
    if (!isRecord(value) || value.schemaVersion !== 1 || value.sourceId !== 'character-reference' || typeof value.version !== 'string' || typeof value.repository !== 'string')
        return false;
    const counts = value.counts;
    return isRecord(counts)
        && Number.isInteger(counts.portrait)
        && Number.isInteger(counts.costume)
        && Number.isInteger(counts.pose)
        && Array.isArray(value.items)
        && value.items.every(isPublicCharacterReferenceItem);
}
function isPublicCharacterReferenceItem(value) {
    if (!isRecord(value))
        return false;
    return typeof value.id === 'string'
        && (value.kind === 'portrait' || value.kind === 'costume' || value.kind === 'pose')
        && typeof value.title === 'string'
        && typeof value.subtitle === 'string'
        && typeof value.category === 'string'
        && Array.isArray(value.tags)
        && value.tags.every(tag => typeof tag === 'string')
        && typeof value.searchText === 'string'
        && typeof value.prompt === 'string';
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
//# sourceMappingURL=character-reference-catalog.js.map