import { STUDIO_WATERMARK_VALUES, studioModelOptionsForMode, studioProfileConfigured, studioTargetKey, studioWatermarkCapability } from '../shared.js';
/**
 * The selection after the gallery reloaded: the fresh record of a saved item,
 * null for a saved item that was deleted, and an unsaved result unchanged.
 */
export function keepSelection(current, next, previousIds) {
    const fresh = next.find(item => item.id === current.id);
    if (fresh !== undefined)
        return fresh;
    return previousIds?.has(current.id) === true ? null : current;
}
function canvasToolbarGroupWidths(groups) {
    return groups.map(group => group.childWidths.reduce((sum, width) => sum + width, 0) + Math.max(0, group.childWidths.length - 1) * group.gap);
}
/** Width occupied by the canvas toolbar's currently visible full-mode controls. */
export function canvasToolbarNaturalWidth(options) {
    return options.paddingX
        + canvasToolbarGroupWidths(options.groups).reduce((sum, width) => sum + width, 0)
        + Math.max(0, options.groups.length - 1) * options.gridGap;
}
export function canvasToolbarCenteredGridFitWidth(options) {
    const groupWidths = canvasToolbarGroupWidths(options.groups);
    const centerWidth = groupWidths[1] ?? 0;
    const outerWidth = Math.max(groupWidths[0] ?? 0, groupWidths[2] ?? 0);
    return Math.max(canvasToolbarNaturalWidth(options), options.paddingX + centerWidth + outerWidth * 2 + options.gridGap * 2);
}
export function studioProviderOutputParamsEqual(left, right) {
    return left !== undefined
        && left.ratio === right.ratio
        && left.quality === right.quality
        && left.resolution === right.resolution
        && left.generationQuality === right.generationQuality
        && left.watermark === right.watermark;
}
export const STUDIO_PROVIDER_PARAMS_STORAGE_KEY = 'dsh-ig-studio-provider-params';
function browserStorage() {
    try {
        return typeof localStorage === 'undefined' ? undefined : localStorage;
    }
    catch {
        return undefined;
    }
}
function plainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function parseParamsEntry(value) {
    if (!plainObject(value))
        return undefined;
    const { ratio, quality, resolution, generationQuality, watermark } = value;
    if (typeof ratio !== 'string' || typeof quality !== 'string' || typeof resolution !== 'string' || typeof generationQuality !== 'string')
        return undefined;
    if (typeof watermark !== 'string' || !STUDIO_WATERMARK_VALUES.includes(watermark))
        return undefined;
    return { ratio, quality, resolution, generationQuality, watermark: watermark };
}
/** Parse the durable provider-parameter map, dropping malformed entries rather than failing the form. */
export function parseStudioProviderParamsJson(raw) {
    if (raw === null)
        return {};
    try {
        const parsed = JSON.parse(raw);
        if (!plainObject(parsed))
            return {};
        const result = {};
        for (const [key, value] of Object.entries(parsed)) {
            const entry = parseParamsEntry(value);
            if (entry !== undefined)
                result[key] = entry;
        }
        return result;
    }
    catch {
        return {};
    }
}
export function readStudioProviderParams(storage = browserStorage()) {
    try {
        return parseStudioProviderParamsJson(storage?.getItem(STUDIO_PROVIDER_PARAMS_STORAGE_KEY) ?? null);
    }
    catch {
        return {};
    }
}
export function writeStudioProviderParams(map, storage = browserStorage()) {
    try {
        storage?.setItem(STUDIO_PROVIDER_PARAMS_STORAGE_KEY, JSON.stringify(map));
    }
    catch { /* best effort */ }
}
/** Remember one target's current output parameters without mutating the persisted map. */
export function rememberStudioProviderParams(map, key, params) {
    return { ...map, [key]: { ...params } };
}
function validOption(value, options) {
    return options.some(option => option.value === value);
}
function optionFallback(options, preferred) {
    return validOption(preferred, options) ? preferred : options[0]?.value ?? preferred;
}
/** Default output values for a profile, matching the reset `applyProvider` used before per-provider memory. */
export function studioProviderDefaultParams(profile) {
    return {
        ratio: profile.defaultRatio,
        quality: profile.defaultQuality,
        resolution: profile.defaultResolution ?? profile.defaultQuality,
        generationQuality: profile.defaultGenerationQuality ?? profile.defaultQuality,
        watermark: 'default',
    };
}
/**
 * Restore a remembered entry for a profile, reconciling every field against the
 * profile's current options. A watermark is meaningful only for a confirmed capability.
 */
export function restoreStudioProviderParams(profile, remembered) {
    const defaults = studioProviderDefaultParams(profile);
    if (remembered === undefined)
        return defaults;
    const ratio = validOption(remembered.ratio, profile.ratioOptions) ? remembered.ratio : defaults.ratio;
    const qualityOptions = profile.provider === 'openai-compat'
        ? profile.resolutionOptions?.[ratio] ?? profile.qualityOptions
        : profile.qualityOptions;
    const qualityFallback = optionFallback(qualityOptions, defaults.quality);
    const quality = validOption(remembered.quality, qualityOptions) ? remembered.quality : qualityFallback;
    const resolutionOptions = profile.resolutionOptions?.[ratio] ?? [];
    const resolutionFallback = optionFallback(resolutionOptions, defaults.resolution);
    const resolution = resolutionOptions.length > 0 && validOption(remembered.resolution, resolutionOptions) ? remembered.resolution : resolutionFallback;
    const generationQualityOptions = profile.generationQualityOptions ?? [];
    const generationQualityFallback = optionFallback(generationQualityOptions, defaults.generationQuality);
    const generationQuality = generationQualityOptions.length > 0 && validOption(remembered.generationQuality, generationQualityOptions) ? remembered.generationQuality : generationQualityFallback;
    return {
        ratio,
        quality,
        resolution,
        generationQuality,
        watermark: studioWatermarkCapability(profile, 'generate').status === 'supported' || studioWatermarkCapability(profile, 'edit').status === 'supported' ? remembered.watermark : 'default',
    };
}
/** Provider rows visible in the single-model picker and whether the show-all control is meaningful. */
export function resolveStudioProviderPicker(profiles, selectedKey, showAll, mode = 'generate') {
    const eligible = mode === 'edit' ? profiles.filter(item => item.supportsEditing) : profiles;
    const showFilter = eligible.some(item => studioProfileConfigured(item, mode));
    const includeAll = showAll || !showFilter;
    return {
        options: eligible.filter(item => includeAll || studioProfileConfigured(item, mode) || studioTargetKey(item.provider, item.channel) === selectedKey),
        showFilter,
    };
}
const sessions = new Map();
/** The session of one workbench surface, created on first use. */
export function studioSession(key) {
    const existing = sessions.get(key);
    if (existing !== undefined)
        return existing;
    const created = createStudioSession();
    sessions.set(key, created);
    return created;
}
/** A fresh session, exported for tests. */
export function createStudioSession() {
    const listeners = new Set();
    let snapshot = { generating: false, outcome: undefined };
    let controller;
    let view;
    let form;
    const saveTokens = new Map();
    const storedSaves = new Set();
    const droppedTokens = new Set();
    let nextSaveToken = 0;
    let deletePrepared;
    let seq = 0;
    let deliveredSeq = 0;
    const publish = (next) => {
        snapshot = next;
        for (const listener of [...listeners])
            listener();
    };
    return {
        subscribe: listener => {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        getSnapshot: () => snapshot,
        view: () => view,
        keepView: next => { view = next; },
        form: () => form,
        keepForm: next => { form = next; },
        start: next => {
            if (controller !== undefined)
                return false;
            controller = next;
            publish({ ...snapshot, generating: true });
            return true;
        },
        settle: (owner, outcome) => {
            if (controller !== owner)
                return false;
            controller = undefined;
            if (outcome?.view !== undefined)
                view = outcome.view;
            publish({
                generating: false,
                outcome: outcome === undefined ? snapshot.outcome : { ...outcome, seq: ++seq },
            });
            return true;
        },
        beginSave: id => {
            const token = ++nextSaveToken;
            const tokens = saveTokens.get(id) ?? new Set();
            tokens.add(token);
            saveTokens.set(id, tokens);
            return token;
        },
        endSave: (id, token, saved) => {
            const tokens = saveTokens.get(id);
            tokens?.delete(token);
            if (tokens !== undefined && tokens.size === 0)
                saveTokens.delete(id);
            if (saved && !droppedTokens.has(token))
                storedSaves.add(id);
            droppedTokens.delete(token);
        },
        savePending: id => (saveTokens.get(id)?.size ?? 0) > 0,
        saveStored: id => storedSaves.has(id),
        dropResult: id => { for (const token of saveTokens.get(id) ?? [])
            droppedTokens.add(token); },
        restoreResult: id => { for (const token of saveTokens.get(id) ?? [])
            droppedTokens.delete(token); },
        resultDropped: token => droppedTokens.has(token),
        prepareDelete: next => { deletePrepared = next; view = next; },
        finishDelete: () => { deletePrepared = undefined; },
        pendingDelete: () => deletePrepared,
        revise: (resultId, update) => {
            if (controller !== undefined)
                return false;
            if (view?.selected?.id !== resultId)
                return false;
            if (update.view !== undefined) {
                if (update.view.selected?.id !== resultId)
                    return false;
                view = update.view;
            }
            publish({ generating: false, outcome: { ...update, seq: ++seq } });
            return true;
        },
        cancel: () => {
            const running = controller;
            if (running === undefined)
                return;
            controller = undefined;
            running.abort();
            publish({ ...snapshot, generating: false });
        },
        delivered: outcomeSeq => outcomeSeq <= deliveredSeq,
        markDelivered: outcomeSeq => { deliveredSeq = Math.max(deliveredSeq, outcomeSeq); },
    };
}
/** Drop the preview URL. The session keeps the file bytes or the attachment. */
export function studioFormReference(item) {
    return {
        id: item.id,
        ...(item.attachment === undefined ? {} : { attachment: item.attachment }),
        ...(item.file === undefined ? {} : { file: item.file }),
    };
}
/**
 * A new preview URL for a kept reference. File bytes are local. An attachment
 * preview needs the blob the caller just read; without it the URL stays empty
 * until that read finishes. The previous mount's blob URL is never reused.
 */
export function recreateStudioReferencePreview(reference, createObjectURL, attachmentBlob) {
    if (reference.file !== undefined)
        return createObjectURL(reference.file);
    if (attachmentBlob !== undefined)
        return createObjectURL(attachmentBlob);
    return '';
}
/**
 * Revoke blob URLs this mount created. URLs in `stillNeeded` stay valid:
 * they belong to a preview that is still on screen.
 */
export function revokeStudioReferencePreviews(urls, stillNeeded, revoke = url => { URL.revokeObjectURL(url); }) {
    const revoked = [];
    for (const url of urls) {
        if (!url.startsWith('blob:') || stillNeeded.has(url))
            continue;
        revoke(url);
        revoked.push(url);
    }
    return revoked;
}
function sameProviderSelection(left, right) {
    return left.provider === right.provider && left.channel === right.channel && left.model === right.model;
}
function profileForSelection(providers, selection) {
    return providers.find(item => item.provider === selection.provider && item.channel === selection.channel);
}
function initialStudioProfile(payload) {
    return payload.providers.find(item => item.provider === payload.activeProvider && item.channel === payload.activeChannel)
        ?? payload.providers.find(item => item.provider === payload.activeProvider)
        ?? payload.providers[0];
}
function modelAction(profile, model, mode) {
    if (studioModelOptionsForMode(profile, mode).some(option => option.value === model))
        return { kind: 'keep' };
    return { kind: 'retarget-model', model: profile.model };
}
/**
 * What a config load may change (#190). The first visit applies the active
 * provider. A silent refresh, and a remount whose provider is still offered,
 * leave that provider's parameters in place. A model the host removed is
 * retargeted without applying the provider defaults. A provider that
 * disappeared falls back to the active one.
 */
export function studioFormActionAfterConfigLoad(options) {
    const mode = options.mode ?? 'generate';
    if (!options.silent && options.restored === undefined) {
        const initial = initialStudioProfile(options.payload);
        return initial === undefined ? { kind: 'keep' } : { kind: 'apply', profile: initial };
    }
    const subject = options.restored !== undefined && !sameProviderSelection(options.restored, options.current)
        ? options.current
        : (options.restored ?? options.current);
    const profile = profileForSelection(options.payload.providers, subject);
    if (profile === undefined) {
        const fallback = initialStudioProfile(options.payload);
        return fallback === undefined ? { kind: 'keep' } : { kind: 'apply', profile: fallback };
    }
    return modelAction(profile, subject.model, mode);
}
/**
 * Provider fields a config load should restore. An unconfirmed draft keeps
 * its prompt and references on the form, and this returns undefined so the
 * load can still apply the active provider.
 */
export function confirmedProviderSelection(form) {
    if (form === undefined || form.providerConfirmed !== true)
        return undefined;
    return {
        provider: form.provider,
        ...(form.channel === undefined ? {} : { channel: form.channel }),
        model: form.model,
    };
}
/**
 * Delete writes a tombstone when the gallery has the item or a write has
 * already stored it. An in-flight write is suppressed by its own token, so a
 * later result that reuses the id can still be saved.
 */
export function studioDeleteNeedsTombstone(inGallery, stored) {
    return inGallery || stored;
}
/** A delete may still change the view when nothing newer has replaced the one it prepared. */
export function studioDeleteStillOwns(current, expected) {
    return current === expected;
}
/**
 * The view to keep when the workbench unmounts. Only a delete that still owns
 * the session keeps its prepared view. Any other selection difference uses the
 * React snapshot, which is what the user last saw.
 */
export function studioUnmountView(sessionView, reactView, pendingDelete) {
    if (pendingDelete !== undefined && sessionView === pendingDelete)
        return pendingDelete;
    return reactView;
}
/** A comparison stays selected until config shows fewer than two usable providers. */
export function keepStudioComparison(enabled, usableProviders, configReady) {
    if (!enabled)
        return false;
    if (!configReady)
        return true;
    return usableProviders >= 2;
}
/** Single successful result. Comparisons and multi-image requests stay on the manual save path. */
export function shouldAutoSaveStudioResult(options) {
    return options.comparison === false && options.requestedCount <= 1 && options.succeeded === 1;
}
/**
 * Gallery write for one workbench result. A workspace failure is a warning:
 * the gallery record is still attempted. A failed gallery write throws so
 * the caller can surface it and leave the result unsaved.
 */
export async function saveStudioGalleryEntry(item, options) {
    let savedTo = item.savedTo;
    if ((savedTo === undefined || savedTo === '') && options.writeWorkspace !== undefined) {
        try {
            const written = await options.writeWorkspace(item, options.workspaceRoot);
            if (written !== undefined && written !== '')
                savedTo = written;
        }
        catch (saveError) {
            console.warn('Failed to save to workspace:', saveError);
        }
    }
    const updated = {
        ...item,
        ...(savedTo !== undefined && savedTo !== '' ? { savedTo } : {}),
        ...(options.workspaceRoot !== undefined && options.workspaceRoot !== '' ? { workspacePath: options.workspaceRoot } : {}),
        ...(options.workspaceId !== undefined && options.workspaceId !== '' ? { workspaceId: options.workspaceId } : {}),
    };
    if (!(await options.persist(updated)))
        throw new Error(options.failureMessage);
    return updated;
}
/**
 * Auto-ingest a generation that produced one successful image and is not a
 * comparison or a multi-image batch. Items already in the gallery are
 * skipped. The returned entries stay unsaved when the gallery write fails.
 * This does not land the image on the infinite canvas.
 */
export async function autoSaveStudioResult(options) {
    const entries = [...options.entries];
    const candidate = entries.length === 1 ? entries[0] : undefined;
    if (candidate === undefined
        || !shouldAutoSaveStudioResult({
            comparison: options.comparison,
            requestedCount: options.requestedCount,
            succeeded: entries.length,
        })
        || options.galleryIds.has(candidate.id)) {
        return { entries, saved: false };
    }
    try {
        const savedEntry = await options.save(candidate);
        return { entries: [savedEntry], saved: true };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { entries, error: message, saved: false };
    }
}
//# sourceMappingURL=studio-session.js.map