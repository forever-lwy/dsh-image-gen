import { withOpenAICompatChannel } from './config.js';
import { resolveApiKey } from './credentials.js';
import { canonicalOfficialModelId, cloudCredentialRef, DEFAULT_OPENAI_COMPAT_CHANNEL_ID, isOfficialImageProvider, resolveOpenAICompatChannel, resolveOpenAICompatChannels, studioModelOptionsForMode, } from './shared.js';
import { fetchDashScopeImageModels, fetchGoogleImageModels, fetchOpenAIImageModels, probeTarget, } from './test-route.js';
import { hasCustomImageProtocol } from './custom-image-protocol.js';
/** How long one endpoint's catalog answers from cache, success or failure. */
export const CHANNEL_MODEL_DISCOVERY_TTL_MS = 5 * 60_000;
/** One probe gets this long before the background refresh gives up. */
export const CHANNEL_MODEL_DISCOVERY_TIMEOUT_MS = 4_000;
const cache = new Map();
/** In-flight probes, so a burst of renders dials each endpoint once. */
const inflight = new Map();
/** An endpoint is identified by where it lives plus which credential answers it. */
function cacheKeyFor(baseURL, keyRef, config, provider) {
    const rule = config.providerProxies?.[provider];
    const route = rule === undefined || rule.mode === 'inherit' ? 'inherit' : JSON.stringify([rule.mode, rule.mode === 'proxy' ? rule.url?.trim() : undefined]);
    return `${baseURL}\u0000${keyRef}\u0000${route}`;
}
/** Drop cached catalogs; with a base URL, only that endpoint's. Used by tests. */
export function forgetDiscoveredChannelModels(baseURL) {
    if (baseURL === undefined) {
        cache.clear();
        inflight.clear();
        return;
    }
    const prefix = `${baseURL}\u0000`;
    for (const key of [...cache.keys()]) {
        if (key.startsWith(prefix))
            cache.delete(key);
    }
}
/** The same lookup addressed by an already-composed cache key. */
function cachedByKey(key, now) {
    const entry = cache.get(key);
    return entry !== undefined && entry.expiresAt > now ? entry.models : undefined;
}
/** Cache key for one relay channel; absent while the row names no address. */
function relayCacheKey(channel, config) {
    const baseURL = channel.baseURL.trim();
    return baseURL.length === 0 ? undefined : cacheKeyFor(baseURL, channel.keyRef, config, 'openai-compat');
}
/**
 * Ask the relay behind one channel which image models it serves, and cache the
 * answer.
 *
 * Failures are cached for the same TTL as successes: telling a relay it is
 * offline on every render is worse than showing the configured ids alone. A
 * blank base URL - the untouched legacy row - is neither probed nor cached, so
 * filling the address in later takes effect on the next render.
 */
export function primeChannelModels(ctx, config, channel, now = Date.now()) {
    if (hasCustomImageProtocol(channel.customProtocol))
        return Promise.resolve([]);
    const baseURL = channel.baseURL.trim();
    if (baseURL.length === 0)
        return Promise.resolve([]);
    const key = cacheKeyFor(baseURL, channel.keyRef, config, 'openai-compat');
    const cached = cache.get(key);
    if (cached !== undefined && cached.expiresAt > now)
        return Promise.resolve(cached.models);
    const running = inflight.get(key);
    if (running !== undefined)
        return running;
    const probe = (async () => {
        // "No key stored" is a local fact, not an endpoint answer: deciding it
        // without caching means a freshly entered key starts discovery on the next
        // render instead of leaving the picker empty for a whole TTL.
        const apiKey = await resolveApiKey(ctx, 'openai-compat', channel.keyRef).catch(() => undefined);
        if (apiKey === undefined)
            return [];
        let pulled;
        try {
            const result = await fetchOpenAIImageModels('openai-compat', withOpenAICompatChannel(config, channel.id), apiKey, AbortSignal.timeout(CHANNEL_MODEL_DISCOVERY_TIMEOUT_MS));
            pulled = result.ok ? result.models : undefined;
        }
        catch {
            pulled = undefined;
        }
        remember(key, pulled, now);
        return agedModels(key) ?? [];
    })().finally(() => { inflight.delete(key); });
    inflight.set(key, probe);
    return probe;
}
/** Official cloud rows that publish an image model list at their own endpoint. */
const DISCOVERABLE_OFFICIAL = ['google', 'openai', 'seedream', 'dashscope', 'xai', 'zhipu'];
function isDiscoverableOfficial(provider) {
    return DISCOVERABLE_OFFICIAL.includes(provider);
}
/** Cache key for one official row: the provider tags the URL so hosts never collide. */
function officialKey(provider, endpoint, config) {
    return cacheKeyFor(`${provider}\u0001${endpoint}`, cloudCredentialRef(provider) ?? provider, config, provider);
}
/**
 * Probe one official cloud row for the image models the vendor serves, and cache
 * the answer.
 *
 * Every row answers on its own endpoint and payload shape: Google paginates
 * `list models` 1000 at a time, DashScope tags capabilities `IG`, Ark names the
 * Seedream/SeedEdit families, the rest share OpenAI `/models`. So this
 * dispatches to the same `fetch*ImageModels` the settings card's pull button
 * uses - a second parser here would eventually disagree with the card about a
 * model id, and the picker would offer something generation rejects.
 *
 * Returns [] for every failure and for any provider without a catalog: ComfyUI
 * lists workflows and the subscription rows list nothing.
 */
export async function discoverOfficialModels(ctx, config, provider, signal) {
    if (!isDiscoverableOfficial(provider))
        return [];
    const apiKey = await resolveApiKey(ctx, provider).catch(() => undefined);
    if (apiKey === undefined)
        return [];
    let endpoint;
    try {
        endpoint = probeTarget(provider, config, apiKey).url;
    }
    catch {
        return [];
    }
    const key = officialKey(provider, endpoint, config);
    const known = cachedByKey(key, Date.now());
    if (known !== undefined)
        return [...known];
    const running = inflight.get(key);
    if (running !== undefined)
        return [...await running];
    const timeout = AbortSignal.timeout(CHANNEL_MODEL_DISCOVERY_TIMEOUT_MS);
    const combined = signal === undefined ? timeout : AbortSignal.any([signal, timeout]);
    const probe = (async () => {
        let pulled;
        try {
            const result = provider === 'google'
                ? await fetchGoogleImageModels(config, apiKey, combined)
                : provider === 'dashscope'
                    ? await fetchDashScopeImageModels(config, apiKey, combined)
                    : await fetchOpenAIImageModels(provider, config, apiKey, combined);
            // Only a parsed, successful catalog replaces the cache; a transport error
            // or an unparsable body keeps the last good list.
            pulled = result.ok ? result.models : undefined;
        }
        catch {
            pulled = undefined;
        }
        remember(key, pulled, Date.now());
        return agedModels(key) ?? [];
    })().finally(() => { inflight.delete(key); });
    inflight.set(key, probe);
    return [...await probe];
}
/** Configured first - that is user intent - then ids only the endpoint knows. */
function mergedModels(configured, discovered, excluded = [], normalize = model => model) {
    const blocked = new Set(excluded.map(value => normalize(value.trim())).filter(Boolean));
    const merged = [];
    const seen = new Set();
    for (const raw of [...configured, ...discovered]) {
        const id = normalize(raw.trim());
        if (id.length === 0 || seen.has(id) || blocked.has(id))
            continue;
        seen.add(id);
        merged.push(id);
    }
    return merged;
}
/** Models the user removed for this profile's provider or relay channel. */
function excludedForProfile(profile, config) {
    if (profile.provider === 'openai-compat') {
        return resolveOpenAICompatChannel(config, profile.channel).excludedModels ?? [];
    }
    if (!isOfficialImageProvider(profile.provider))
        return [];
    return config.imageModelsExcluded?.[profile.provider] ?? [];
}
/**
 * Synchronously read the cached relay catalogs, and name the channels whose
 * catalog is cold or stale.
 *
 * This is the render path: no await, no abort signal, no network. An untouched
 * cache returns `config` itself, so the case allocates nothing and every channel
 * shows exactly the configured ids until a prime lands. Official rows are widened
 * separately by {@link withCachedOfficialModels}, one row at a time.
 */
export function withCachedChannelModels(config, now = Date.now()) {
    const channels = resolveOpenAICompatChannels(config);
    const pending = [];
    const widened = new Map();
    for (const channel of channels) {
        if (hasCustomImageProtocol(channel.customProtocol))
            continue;
        const key = relayCacheKey(channel, config);
        if (key === undefined)
            continue;
        const known = agedModels(key);
        // Never asked: the row paints its configured idsCol and owes a probe.
        if (known === undefined) {
            pending.push(channel);
            continue;
        }
        // Aged out: still merged below so nothing leaves the picker, and queued for a refresh.
        if (!isFresh(key, now))
            pending.push(channel);
        if (known.length > 0)
            widened.set(channel.id, mergedModels(channel.models ?? [], known, channel.excludedModels ?? []));
    }
    if (widened.size === 0)
        return { config, pending };
    // The legacy flat row is not stored in the array - it is rebuilt from the flat
    // fields - so its widening has to land in `openaiCompatModels` to be seen.
    const legacy = widened.get(DEFAULT_OPENAI_COMPAT_CHANNEL_ID);
    return {
        config: {
            ...config,
            ...(legacy === undefined ? {} : { openaiCompatModels: legacy }),
            openaiCompatChannels: (config.openaiCompatChannels ?? []).map(entry => {
                const found = widened.get(entry?.id ?? '');
                return found === undefined ? entry : { ...entry, models: found };
            }),
        },
        pending,
    };
}
/**
 * Widen one official row's `modelOptions` with ids already discovered for it.
 *
 * Kept separate from {@link withCachedChannelModels} because the official rows are
 * built one `studioProfile` at a time: the caller reads the cache once per row
 * while assembling that row's profile, instead of re-mapping the whole config.
 */
export function withCachedOfficialModels(provider, config, modelOptions, apiKey, now = Date.now()) {
    if (apiKey === undefined || !isDiscoverableOfficial(provider))
        return { modelOptions: [...modelOptions], stale: false };
    let endpoint;
    try {
        endpoint = probeTarget(provider, config, apiKey).url;
    }
    catch {
        return { modelOptions: [...modelOptions], stale: false };
    }
    const key = officialKey(provider, endpoint, config);
    const known = agedModels(key);
    // A row that was never asked keeps its configured model and owes a probe. A row
    // whose entry merely aged out still merges the aged ids, so a selected model does
    // not leave the picker while the refresh runs.
    if (known === undefined)
        return { modelOptions: [...modelOptions], stale: true };
    return {
        modelOptions: mergedModels(modelOptions, known, config.imageModelsExcluded?.[provider] ?? [], model => canonicalOfficialModelId(provider, model)),
        stale: !isFresh(key, now),
    };
}
/** Replace a profile generation options with a widened id list. */
function withModelOptions(profile, models) {
    return { ...profile, modelOptions: models.map(value => ({ value, label: value })) };
}
/** Known ids for an already-composed cache key, regardless of age. */
function agedModels(key) {
    return cache.get(key)?.models;
}
/**
 * Record a probe outcome.
 *
 * `undefined` means the endpoint never answered usefully, so the last good
 * catalog stays and the entry is pushed one TTL out. That keeps a selected
 * discovered model from vanishing during a transient outage, and retries a
 * broken endpoint in five minutes rather than on every render. An empty
 * array is a real answer and does replace the catalog.
 */
function remember(key, models, now) {
    cache.set(key, {
        expiresAt: now + CHANNEL_MODEL_DISCOVERY_TTL_MS,
        models: models ?? cache.get(key)?.models ?? [],
    });
}
/** True while the entry is inside its TTL, so no refresh is owed. */
function isFresh(key, now) {
    const entry = cache.get(key);
    return entry !== undefined && entry.expiresAt > now;
}
/** Cache key for one official profile row, computed without needing a stored key. */
function officialLookupKey(provider, config) {
    if (!isDiscoverableOfficial(provider))
        return undefined;
    try {
        return officialKey(provider, probeTarget(provider, config).url, config);
    }
    catch {
        return undefined;
    }
}
/** The catalog key a profile row answers on, or undefined when the row cannot be probed. */
function profileCacheKey(profile, config) {
    if (profile.provider === 'openai-compat') {
        const channel = resolveOpenAICompatChannel(config, profile.channel);
        if (hasCustomImageProtocol(channel.customProtocol))
            return undefined;
        const baseURL = channel.baseURL.trim();
        return baseURL.length === 0 ? undefined : cacheKeyFor(baseURL, channel.keyRef, config, 'openai-compat');
    }
    return isOfficialImageProvider(profile.provider) ? officialLookupKey(profile.provider, config) : undefined;
}
/**
 * Synchronously widen one assembled profile with the catalog already known for it.
 *
 * This is both the render path and the validation path - no await, no abort signal, no
 * network - so a picker and its generate request agree by construction. `refresh`
 * reports that the caller should start a probe: true when the row was never asked,
 * and true again once its entry aged out, because {@link agedModels} still merges the
 * aged candidates. Serving them while the refresh runs is what keeps a model from
 * vanishing out of the picker mid-session.
 */
export function widenProfileModels(profile, config, now = Date.now()) {
    const key = profileCacheKey(profile, config);
    if (key === undefined)
        return { profile, refresh: false };
    const known = agedModels(key);
    if (known === undefined)
        return { profile, refresh: true };
    const current = studioModelOptionsForMode(profile, 'generate').map(option => option.value);
    const official = isOfficialImageProvider(profile.provider) ? profile.provider : undefined;
    const normalize = official === undefined
        ? (model) => model.trim()
        : (model) => canonicalOfficialModelId(official, model);
    const widened = mergedModels(current, known, excludedForProfile(profile, config), normalize);
    if (widened.length === 0)
        return { profile, refresh: !isFresh(key, now) };
    return { profile: withModelOptions(profile, widened), refresh: !isFresh(key, now) };
}
/** Start the probe a reply asked for; a rendering caller cannot act on a rejection. */
export function refreshProfileModels(ctx, config, profile) {
    if (profile.provider === 'openai-compat') {
        const channel = resolveOpenAICompatChannel(config, profile.channel);
        void primeChannelModels(ctx, config, channel).catch(() => undefined);
        return;
    }
    const provider = profile.provider;
    if (isOfficialImageProvider(provider) && isDiscoverableOfficial(provider)) {
        void discoverOfficialModels(ctx, config, provider).catch(() => undefined);
    }
}
//# sourceMappingURL=channel-model-discovery.js.map