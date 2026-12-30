function pluginRoute(route) {
    const path = 'plugins/dsh-image-gen/' + route;
    return typeof document === 'undefined' ? '/' + path : new URL(path, document.baseURI).pathname;
}
/** Browser route used by the generated-image card. */
export const IMAGE_ROUTE = pluginRoute('image');
/** Encode a durable image reference for the cacheable GET form of IMAGE_ROUTE. */
export function encodeImageRef(ref) {
    const bytes = new TextEncoder().encode(JSON.stringify(ref));
    let binary = '';
    for (const byte of bytes)
        binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** Decode a GET query value; the caller supplies the reference parser. */
export function decodeImageRef(value, parse) {
    try {
        const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
        const binary = atob(padded);
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
        return parse(JSON.parse(new TextDecoder().decode(bytes)));
    }
    catch {
        return undefined;
    }
}
/** Same-origin GET URL for one attachment; safe to put in an <img src>. */
export function imageUrlFor(ref) {
    return IMAGE_ROUTE + '?ref=' + encodeImageRef(ref);
}
/** Same-origin GET URL for a host-rendered thumbnail of one attachment. */
export function thumbUrlFor(ref, width = 320) {
    return THUMB_ROUTE + '?w=' + String(width) + '&ref=' + encodeImageRef(ref);
}
/** Cached mid-size image for the gallery viewer's initial fit-to-window view. */
export function previewUrlFor(ref) {
    return PREVIEW_ROUTE + '?ref=' + encodeImageRef(ref);
}
/** Content-addressed vault key: the sha256 of the original bytes, validated on both faces. */
export const VAULT_KEY_PATTERN = /^[a-f0-9]{64}$/;
/** Content-addressed raw copy, served when the attachment layer normalized an import or a generated GIF. */
export function vaultUrlFor(key, mediaType) {
    const base = VAULT_ROUTE + '?key=' + encodeURIComponent(key);
    return mediaType === undefined ? base : base + '&mediaType=' + encodeURIComponent(mediaType);
}
/** Browser route that uploads user-picked images as DSH attachments. */
export const IMPORT_ROUTE = pluginRoute('import');
/** Browser route used for deleting generated images and workspace files. */
export const DELETE_ROUTE = pluginRoute('delete');
/** Same-origin route used by the browser image workbench. */
export const STUDIO_ROUTE = pluginRoute('studio');
export const STUDIO_MAX_REFERENCES = 5;
/** Same-origin route for built-in prompt inspiration metadata and images. */
export const INSPIRATION_ROUTE = pluginRoute('inspiration');
/** Browser route used for saving generated images to workspace on demand. */
export const SAVE_WORKSPACE_ROUTE = pluginRoute('save-workspace');
/** Browser route that streams a ZIP export of the selected gallery images. */
export const ZIP_ROUTE = pluginRoute('zip');
/** Browser route that serves host-rendered gallery thumbnails. */
export const THUMB_ROUTE = pluginRoute('thumb');
export const PREVIEW_ROUTE = pluginRoute('preview');
export const VAULT_ROUTE = pluginRoute('vault');
export const VIDEO_ROUTE = pluginRoute('video');
export const VIDEO_STUDIO_ROUTE = pluginRoute('video-studio');
export const VIDEO_CREDENTIAL_COPY_ROUTE = pluginRoute('video-credential-copy');
/** Browser route used to mirror image gallery metadata in the DSH process. */
export const GALLERY_ROUTE = pluginRoute('gallery');
export const VIDEO_RATIOS = ['16:9', '9:16', '1:1'];
export const VIDEO_PROVIDERS = ['openai-compat', 'seedream', 'dashscope', 'kling', 'google', 'comfyui'];
export const VIDEO_PROVIDER_NAMES = {
    seedream: 'Seedance', dashscope: 'Wan', kling: 'Kling', google: 'Gemini Omni', comfyui: 'ComfyUI',
};
/** Provider-specific errors can arrive as text even on a successful HTTP response. */
export function videoQuotaExhausted(message) {
    return /(?:额度|配额|余额|积分)(?:已|已经)?(?:不足|用完|耗尽|用尽|超限)|(?:quota|balance|credits?)[_ -]*(?:has been |is )?(?:exceeded|exhausted|depleted|insufficient)|insufficient[_ -](?:quota|funds|balance|credits?)|exceeded (?:your |the )?(?:current )?quota|out of credits/i.test(message);
}
export function videoUrl(id) {
    return VIDEO_ROUTE + '?id=' + encodeURIComponent(id);
}
export const VAULT_REFS_ROUTE = pluginRoute('vault-refs');
export const VAULT_DELETE_ROUTE = pluginRoute('vault-delete');
export const ZIP_PROGRESS_ROUTE = pluginRoute('zip/progress');
export const ZIP_CANCEL_ROUTE = pluginRoute('zip/cancel');
export const STORAGE_STATS_ROUTE = pluginRoute('storage-stats');
/** Browser route the settings card probes provider connectivity through. */
export const TEST_CONNECTION_ROUTE = pluginRoute('test');
/** Non-secret settings capability probe, available even when the host cannot serve a form. */
export const SETTINGS_HEALTH_ROUTE = pluginRoute('settings-health');
/** Browser route the workbench infinite canvas pushes live state through. */
export const CANVAS_STATE_ROUTE = pluginRoute('canvas-state');
/** Browser route the workbench infinite canvas long-polls for host-initiated mutations and posts ACKs. */
export const CANVAS_MUTATIONS_ROUTE = pluginRoute('canvas-mutations');
/** Upload a selected canvas original to the host attachment store. */
export const CANVAS_ASSET_ROUTE = pluginRoute('canvas-asset');
export const SUBSCRIPTION_LOGIN_ROUTE = pluginRoute('subscription-login');
export const SUBSCRIPTION_STATUS_ROUTE = pluginRoute('subscription-status');
/** Semantic role carried on workflow edges between canvas nodes. */
export const CANVAS_EDGE_ROLES = ['first', 'last', 'reference', 'style', 'tail', 'derive'];
/** Supported visual accent colors for in-canvas workspace sections. */
export const CANVAS_SECTION_COLORS = ['slate', 'blue', 'violet', 'amber', 'emerald'];
/** Every accepted canvas node kind, for validating untrusted pushes. */
export const CANVAS_NODE_KINDS = ['image', 'video', 'prompt', 'section', 'draw', 'text', 'note', 'geo', 'arrow', 'frame', 'other'];
/**
 * Cap on the selection identity list: the client trims `selection.items` to
 * this size and the canvas-state route rejects pushes carrying more, so the
 * two ends can never drift apart.
 */
export const CANVAS_MAX_SELECTION_ITEMS = 16;
/**
 * Cap on the node inventory: the client trims `nodes` to this size and the
 * canvas-state route rejects pushes carrying more, so the two ends can never
 * drift apart. Sized to keep the model-facing digest compact.
 */
export const CANVAS_MAX_NODES = 48;
/** Cap on the workflow edge inventory reported alongside canvas nodes. */
export const CANVAS_MAX_EDGES = 128;
/** Cap on the number of operations inside one Agent mutation batch. */
export const CANVAS_MAX_MUTATION_OPS = 40;
/** Cap on prompt/text length accepted inside one Agent canvas mutation op. */
export const CANVAS_MAX_MUTATION_PROMPT_CHARS = 2000;
/** Cap on optional review reason attached to one Agent `update_node` op. */
export const CANVAS_MAX_REVIEW_NOTE_CHARS = 240;
/** Cap on React Flow node/edge ID length accepted across canvas routes. */
export const CANVAS_MAX_NODE_ID_CHARS = 128;
/** Same shared-cap contract as CANVAS_MAX_NODES, for the selection kind list. */
export const CANVAS_MAX_SELECTION_KINDS = 8;
/**
 * Cap on the generation prompt copied onto canvas image shapes and into the
 * model-facing summaries. The landing path truncates to this and the
 * canvas-state route rejects longer values, so the two ends can never drift.
 * The gallery keeps the full prompt; this is only the canvas-side digest view.
 */
export const CANVAS_MAX_PROMPT_CHARS = 120;
/** Namespace persisted through DSH Settings. */
export const IMAGE_GENERATION_NAMESPACE = 'image-generation';
/**
 * Loader entry id of this plugin's composition entry (see cordis.patch.yml).
 * DSH 0.1.7 serves a plugin's settings under its entry id as the namespace,
 * so browser-side reads/writes bind `configForms` to this id.
 */
export const IMAGE_GENERATION_ENTRY_ID = 'image-gen';
/** Supported providers. */
export const IMAGE_PROVIDERS = ['google', 'openai', 'openai-compat', 'seedream', 'dashscope', 'xai', 'zhipu', 'comfyui', 'chatgpt-sub', 'grok-sub', 'google-sub'];
/**
 * Providers that generate through a logged-in subscription account instead
 * of an API key. They use no credential reference and never join the
 * cloud/BYOK sets.
 */
export const SUBSCRIPTION_PROVIDERS = ['chatgpt-sub', 'grok-sub', 'google-sub'];
/** True when the provider generates through a logged-in subscription account. */
export function isSubscriptionProvider(provider) {
    return SUBSCRIPTION_PROVIDERS.includes(provider);
}
/** Providers supported by the first browser workbench release. */
export const CLOUD_IMAGE_PROVIDERS = ['google', 'openai', 'openai-compat', 'seedream', 'dashscope', 'xai', 'zhipu'];
/** True for an API-key provider with its own model fields. */
export function isOfficialImageProvider(provider) {
    return CLOUD_IMAGE_PROVIDERS.includes(provider) && provider !== 'openai-compat';
}
/** Normalize the relay model list while keeping the legacy default model selectable. */
export function resolveOpenAICompatModels(config) {
    const defaultModel = config.openaiCompatModel?.trim() ?? '';
    const models = [...new Set((config.openaiCompatModels ?? []).map(model => model.trim()).filter(Boolean))];
    if (defaultModel.length > 0 && !models.includes(defaultModel))
        models.unshift(defaultModel);
    return models;
}
/** Normalize explicit removals, dropping ids that are currently selectable. */
export function resolveModelExclusions(excluded, selectable) {
    const selected = new Set(uniqueModelIds(selectable));
    return uniqueModelIds(excluded).filter(model => !selected.has(model));
}
function uniqueModelIds(models) {
    return [...new Set((models ?? []).map(model => model.trim()).filter(Boolean))];
}
/** Resolve the saved default, allowed list, and exclusions of a relay channel. */
export function resolveCompatModelSelection(model, models, excluded) {
    const blocked = new Set(uniqueModelIds(excluded));
    const allowed = uniqueModelIds(models).filter(model => !blocked.has(model));
    const stored = model?.trim() ?? '';
    return {
        model: stored.length > 0 && !blocked.has(stored) ? stored : allowed[0] ?? '',
        models: allowed,
        excluded: [...blocked],
    };
}
import { validateCustomImageProtocol } from './custom-image-protocol.js';
export { validateCustomImageProtocol } from './custom-image-protocol.js';
export const CUSTOM_CHANNEL_LIVE_TEST_ROUTE = '/api/image-gen/custom-channel/live-test';
export const DEFAULT_OPENAI_COMPAT_CHANNEL_ID = 'default';
function safeCustomProtocol(raw) {
    try {
        return validateCustomImageProtocol(raw);
    }
    catch {
        return undefined;
    }
}
export function openAICompatKeyRef(channelId) {
    return channelId === DEFAULT_OPENAI_COMPAT_CHANNEL_ID
        ? OPENAI_COMPAT_API_KEY_ENV
        : `${OPENAI_COMPAT_API_KEY_ENV}_${channelId.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}`;
}
/** The legacy flat fields remain the first channel; additional entries are fully independent. */
export function resolveOpenAICompatChannels(source) {
    const legacy = {
        id: DEFAULT_OPENAI_COMPAT_CHANNEL_ID,
        label: source.openaiCompatLabel?.trim() || 'OpenAI 兼容',
        keyRef: OPENAI_COMPAT_API_KEY_ENV,
        baseURL: source.openaiCompatBaseURL ?? '',
        model: source.openaiCompatModel ?? '',
        models: [...source.openaiCompatModels ?? []],
        excludedModels: [...source.openaiCompatExcludedModels ?? []],
        ...(source.openaiCompatSupportsGif ? { supportsGif: true } : {}),
        editModel: source.openaiCompatEditModel ?? '',
        videoModel: source.openaiCompatVideoModel?.trim() ?? '',
        videoExtraBody: source.openaiCompatVideoExtraBody ?? {},
        quality: source.openaiCompatQuality ?? '',
        qualityOptions: [...source.openaiCompatQualityOptions ?? []],
        extraBody: source.openaiCompatExtraBody ?? {},
        editSizeMode: source.openaiCompatEditSizeMode ?? 'auto',
        editFormat: source.openaiCompatEditFormat ?? 'multipart',
        editExtra: source.openaiCompatEditExtra ?? {},
        sizes: source.openaiCompatSizes ?? {},
        ...(safeCustomProtocol(source.openaiCompatCustomProtocol) !== undefined
            ? { customProtocol: safeCustomProtocol(source.openaiCompatCustomProtocol) }
            : {}),
    };
    const channels = [legacy];
    const seen = new Set([legacy.id]);
    for (const [index, entry] of (source.openaiCompatChannels ?? []).entries()) {
        const id = typeof entry?.id === 'string' ? entry.id.trim() : '';
        if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id) || seen.has(id))
            continue;
        seen.add(id);
        const storedKeyRef = typeof entry.keyRef === 'string' ? entry.keyRef.trim() : '';
        channels.push({
            id,
            label: typeof entry.label === 'string' && entry.label.trim().length > 0 ? entry.label.trim() : `OpenAI 兼容 ${index + 2}`,
            keyRef: /^DSH_IMAGE_GEN_OPENAI_COMPAT_KEY_[A-Z0-9_]+$/.test(storedKeyRef) ? storedKeyRef : openAICompatKeyRef(id),
            baseURL: typeof entry.baseURL === 'string' ? entry.baseURL : '',
            model: typeof entry.model === 'string' ? entry.model : '',
            models: Array.isArray(entry.models) ? entry.models.filter((model) => typeof model === 'string') : [],
            excludedModels: Array.isArray(entry.excludedModels) ? entry.excludedModels.filter((model) => typeof model === 'string') : [],
            ...(entry.supportsGif === true ? { supportsGif: true } : {}),
            editModel: typeof entry.editModel === 'string' ? entry.editModel : '',
            videoModel: typeof entry.videoModel === 'string' ? entry.videoModel.trim() : '',
            videoExtraBody: entry.videoExtraBody ?? {},
            quality: typeof entry.quality === 'string' ? entry.quality : '',
            qualityOptions: Array.isArray(entry.qualityOptions) ? entry.qualityOptions.filter((quality) => typeof quality === 'string') : [],
            extraBody: entry.extraBody ?? {},
            editSizeMode: entry.editSizeMode === 'selected' ? 'selected' : 'auto',
            editFormat: entry.editFormat ?? 'multipart',
            editExtra: entry.editExtra ?? {},
            sizes: entry.sizes ?? {},
            ...(safeCustomProtocol(entry.customProtocol) !== undefined
                ? { customProtocol: safeCustomProtocol(entry.customProtocol) }
                : {}),
        });
    }
    return channels;
}
export function resolveOpenAICompatChannel(source, channelId) {
    const channels = resolveOpenAICompatChannels(source);
    const explicit = channelId?.trim() ?? '';
    if (explicit.length > 0) {
        const selected = channels.find(channel => channel.id === explicit);
        if (selected === undefined)
            throw new Error(`Unknown OpenAI-compatible channel "${explicit}". Available channels: ${channels.map(channel => channel.id).join(', ')}.`);
        return selected;
    }
    const active = source.openaiCompatActiveChannel?.trim() ?? '';
    return channels.find(channel => channel.id === active) ?? channels[0];
}
/**
 * Providers the browser workbench can drive: the BYOK cloud set, the
 * logged-in subscription channels, and ComfyUI, whose "models" are the
 * imported named workflows (see `StudioProviderProfile.workflows`).
 */
export const STUDIO_PROVIDERS = [...CLOUD_IMAGE_PROVIDERS, ...SUBSCRIPTION_PROVIDERS, 'comfyui'];
export function studioTargetKey(provider, channel) {
    return channel === undefined ? provider : `${provider}:${channel}`;
}
/** True when the provider is selectable in the browser workbench. */
export function isStudioProvider(provider) {
    return STUDIO_PROVIDERS.includes(provider);
}
/** Default timeout for API-key cloud generation in the browser workbench. */
export const DEFAULT_CLOUD_TIMEOUT_MS = 150_000;
/** Timeout for one subscription image call, shared by the tool path and the
 * studio route so neither drifts from the other. */
export const SUBSCRIPTION_TIMEOUT_MS = 300_000;
/** OpenAI Images GIF output contract: frame count, per-frame delay, and the
 * longest edge of the sheet all frames are tiled into. */
export const GIF_FRAME_COUNT_MIN = 2;
export const GIF_FRAME_COUNT_MAX = 16;
export const GIF_FRAME_DURATION_MS_MIN = 20;
export const GIF_FRAME_DURATION_MS_MAX = 2000;
export const GIF_SHEET_MAX_EDGE = 3840;
/** A GIF draws every frame in one image call, so it runs longer than a still; the host's HTTP client gives up on response headers after 300 s anyway. */
export const DEFAULT_GIF_TIMEOUT_MS = 300_000;
/** The cloud timeout for a request: a GIF gets the longer GIF default while the cloud timeout is left at its default. */
export function cloudTimeoutFor(configuredMs, gif) {
    const timeout = configuredMs ?? DEFAULT_CLOUD_TIMEOUT_MS;
    return gif && timeout === DEFAULT_CLOUD_TIMEOUT_MS ? DEFAULT_GIF_TIMEOUT_MS : timeout;
}
/**
 * Credential references resolved through the DSH Credentials service (BYOK).
 * These are POSIX-style reference names, not environment variables: the host
 * layers the process environment and its managed store behind them, so a name
 * like OPENAI_API_KEY is shared with any other plugin resolving the same ref.
 */
export const GOOGLE_API_KEY_ENV = 'GEMINI_API_KEY';
/** OpenAI Platform credential reference. */
export const OPENAI_API_KEY_ENV = 'OPENAI_API_KEY';
/**
 * OpenAI-compatible relay credential reference. Deliberately distinct from
 * OPENAI_API_KEY so an official key and a relay key can coexist without
 * overwriting each other.
 */
export const OPENAI_COMPAT_API_KEY_ENV = 'DSH_IMAGE_GEN_OPENAI_COMPAT_KEY';
/** Volcengine Ark credential reference. */
export const SEEDREAM_API_KEY_ENV = 'ARK_API_KEY';
/** DashScope credential reference. */
export const DASHSCOPE_API_KEY_ENV = 'DASHSCOPE_API_KEY';
/** xAI credential reference; matches the official xAI SDK environment name. */
export const XAI_API_KEY_ENV = 'XAI_API_KEY';
/** Zhipu credential reference; matches the official Zhipu SDK environment name. */
export const ZHIPU_API_KEY_ENV = 'ZHIPUAI_API_KEY';
export const KLING_API_KEY_ENV = 'KLING_API_KEY';
/** The credential reference each cloud provider's API key is stored under. */
export const CLOUD_CREDENTIAL_REFS = {
    google: GOOGLE_API_KEY_ENV,
    openai: OPENAI_API_KEY_ENV,
    'openai-compat': OPENAI_COMPAT_API_KEY_ENV,
    seedream: SEEDREAM_API_KEY_ENV,
    dashscope: DASHSCOPE_API_KEY_ENV,
    xai: XAI_API_KEY_ENV,
    zhipu: ZHIPU_API_KEY_ENV,
};
/** The credential reference storing this provider's API key, when it uses one. */
export function cloudCredentialRef(provider) {
    return CLOUD_IMAGE_PROVIDERS.includes(provider)
        ? CLOUD_CREDENTIAL_REFS[provider]
        : undefined;
}
/** Locale-neutral provider names for user-facing errors and status lines. */
export const PROVIDER_DISPLAY_NAMES = {
    google: 'Google Gemini',
    openai: 'OpenAI',
    'openai-compat': 'OpenAI 兼容',
    seedream: 'Seedream',
    dashscope: 'DashScope',
    xai: 'xAI Grok',
    zhipu: '智谱 GLM',
    comfyui: 'ComfyUI',
    'chatgpt-sub': 'ChatGPT 订阅',
    'grok-sub': 'Grok 订阅',
    'google-sub': 'Google 订阅',
};
/** English provider names for English UI and English messages. */
export const PROVIDER_ENGLISH_NAMES = {
    google: 'Google Gemini',
    openai: 'OpenAI',
    'openai-compat': 'OpenAI Compatible',
    seedream: 'Seedream',
    dashscope: 'DashScope',
    xai: 'xAI Grok',
    zhipu: 'Zhipu GLM',
    comfyui: 'ComfyUI',
    'chatgpt-sub': 'ChatGPT Subscription',
    'grok-sub': 'Grok Subscription',
    'google-sub': 'Google Subscription',
};
/** Default channel names are generated in Chinese; show them in the UI language. Names the user typed pass through. */
const COMPAT_CHANNEL_BASE_LABELS = {
    en: PROVIDER_ENGLISH_NAMES['openai-compat'],
    fr: 'Compatible OpenAI',
    ru: 'OpenAI-совместимый',
};
export const PROVIDER_LOCALIZED_NAMES = {
    fr: {
        google: 'Google Gemini',
        openai: 'OpenAI',
        'openai-compat': 'Compatible OpenAI',
        seedream: 'Seedream',
        dashscope: 'DashScope',
        xai: 'xAI Grok',
        zhipu: 'Zhipu GLM',
        comfyui: 'ComfyUI',
        'chatgpt-sub': 'Abonnement ChatGPT',
        'grok-sub': 'Abonnement Grok',
        'google-sub': 'Abonnement Google',
    },
    ru: {
        google: 'Google Gemini',
        openai: 'OpenAI',
        'openai-compat': 'OpenAI-совместимый',
        seedream: 'Seedream',
        dashscope: 'DashScope',
        xai: 'xAI Grok',
        zhipu: 'Zhipu GLM',
        comfyui: 'ComfyUI',
        'chatgpt-sub': 'Подписка ChatGPT',
        'grok-sub': 'Подписка Grok',
        'google-sub': 'Подписка Google',
    },
};
export function providerDisplayName(provider, lang) {
    if (lang === 'fr' || lang === 'ru')
        return PROVIDER_LOCALIZED_NAMES[lang][provider];
    return PROVIDER_ENGLISH_NAMES[provider];
}
export function localizeChannelLabel(label, lang) {
    if (lang === 'zh')
        return label;
    const match = /^OpenAI 兼容(?: (\d+))?$/.exec(label);
    return match === null ? label : COMPAT_CHANNEL_BASE_LABELS[lang] + (match[1] === undefined ? '' : ' ' + match[1]);
}
/** Display names for the subscription providers, separate from the BYOK table. */
export const SUBSCRIPTION_PROVIDER_DISPLAY_NAMES = {
    'chatgpt-sub': 'ChatGPT 订阅',
    'grok-sub': 'Grok 订阅',
    'google-sub': 'Google 订阅',
};
export const STUDIO_WATERMARK_VALUES = ['default', 'off', 'on'];
/** A model picker/request must use the same operation-specific default. */
export function studioModelForMode(profile, mode) {
    if (profile.workflows !== undefined) {
        // A ComfyUI workflow either takes reference images or it does not, so
        // each mode has its own list; keep the default when it fits the mode.
        const options = studioModelOptionsForMode(profile, mode);
        return options.some(option => option.value === profile.model) ? profile.model : options[0]?.value ?? profile.model;
    }
    return mode === 'edit' ? profile.editModel ?? profile.model : profile.model;
}
export function studioModelOptionsForMode(profile, mode) {
    if (profile.workflows !== undefined) {
        return profile.workflows
            .filter(workflow => mode === 'edit' ? workflow.images > 0 : workflow.images === 0)
            .map(workflow => ({ value: workflow.name, label: workflow.name }));
    }
    if (mode === 'edit' && profile.editModel !== undefined) {
        return [{ value: profile.editModel, label: profile.editModel }];
    }
    return profile.modelOptions ?? [{ value: profile.model, label: profile.model }];
}
/** Whether a provider profile can serve the requested operation. */
export function studioProfileConfigured(profile, mode = 'generate') {
    if (profile === undefined || !studioProfileSupportsMode(profile, mode))
        return false;
    if (mode === 'edit')
        return profile.configuredForEdit ?? profile.configured;
    return profile.configured;
}
/** The ComfyUI workflow a request names, when the profile is a ComfyUI one. */
export function studioWorkflow(profile, model) {
    return profile?.workflows?.find(workflow => workflow.name === model);
}
/** Whether a profile can run the given mode at all (a ComfyUI install may only have image-input workflows). */
export function studioProfileSupportsMode(profile, mode) {
    if (profile.workflows !== undefined)
        return studioModelOptionsForMode(profile, mode).length > 0;
    return mode === 'generate' || profile.supportsEditing;
}
export function studioWatermarkCapability(profile, mode) {
    return profile?.watermarkCapabilities?.[mode]
        ?? (mode === 'generate' && profile?.watermarkOptions?.length
            ? { status: 'supported' } : { status: 'unknown', reason: 'channel-unconfirmed' });
}
/** Default endpoints and base URLs. */
export const DEFAULT_GOOGLE_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
export const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';
export const DEFAULT_SEEDREAM_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3';
export const DEFAULT_DASHSCOPE_ENDPOINT = 'https://dashscope.aliyuncs.com/api/v1';
export const DEFAULT_XAI_BASE_URL = 'https://api.x.ai/v1';
export const DEFAULT_ZHIPU_BASE_URL = 'https://open.bigmodel.cn/api/paas/v4';
export const DEFAULT_COMFYUI_BASE_URL = 'http://127.0.0.1:8188';
export const DEFAULT_KLING_BASE_URL = 'https://api-beijing.klingai.com';
export const DEFAULT_COMFYUI_TIMEOUT_MS = 300_000;
export const DEFAULT_COMFYUI_WORKFLOW_LABEL = 'API workflow';
export const MAX_COMFYUI_WORKFLOW_BYTES = 5 * 1024 * 1024;
/** Content types Ark's Seedream endpoint can return. */
export const ARK_OUTPUT_FORMATS = ['png', 'jpeg'];
/** Whether Ark stamps an "AI generated" watermark on the result. */
export const ARK_BACKGROUND_MODES = ['opaque', 'transparent'];
/**
 * Map the Ark output controls onto request-body fields.
 *
 * `background` is opt-in per call site because text-to-image transparency
 * depends on the model. Seedream 5.5 accepts it; 5.0 pro / flash restrict
 * `transparent` to image-to-image with a single alpha-bearing reference and
 * reject the whole request otherwise:
 *
 *   text-to-image + transparent → 400 InvalidParameter
 *     "transparent background requires exactly one input image"
 *
 * The generation caller enables it via `seedreamGeneratesTransparent`.
 * Seedream 5.5 needs an explicit opaque selection because Ark defaults to auto.
 */
export function arkOutputBody(options, { background = true, explicitOpaque = false, outputFormat = true } = {}) {
    if (options === undefined)
        return {};
    const body = {};
    if (outputFormat && options.outputFormat !== undefined)
        body.output_format = options.outputFormat;
    if (options.watermark !== undefined)
        body.watermark = options.watermark;
    if (background && (options.background === 'transparent' || (explicitOpaque && options.background === 'opaque')))
        body.background = options.background;
    return body;
}
/** Whether text-to-image accepts `background: transparent`: Seedream 5.5 only. */
export function seedreamGeneratesTransparent(model) {
    return /seedream-5-5(?:-\d+)?$/.test(model);
}
/**
 * Ark documents `output_format` for Seedream 5.x only; Seedream 4.x, 3.x and
 * SeedEdit reject the field. Other names, such as `ep-` inference endpoint
 * IDs, still send it and rely on {@link seedreamRejectsOutputFormat} to retry.
 */
export function seedreamSupportsOutputFormat(model) {
    return !/seed(?:ream-[34](?:[-.]\d+)?(?:-|$)|edit)/i.test(model);
}
/**
 * Whether an Ark HTTP 400 body rejects only the `output_format` field. Such a
 * request was refused before generation, so sending it once more without the
 * field cannot charge twice.
 */
export function seedreamRejectsOutputFormat(status, text) {
    return status === 400 && /output_format/i.test(text) && /not\s+(?:supported|valid)|unsupported|invalid|不支持|无效/i.test(text);
}
/** Default model names. */
export const DEFAULT_GOOGLE_MODEL = 'gemini-3.1-flash-image';
export const DEFAULT_OPENAI_MODEL = 'gpt-image-2.6-flare';
export const DEFAULT_SEEDREAM_MODEL = 'doubao-seedream-5-5-261028';
/**
 * Seedream models Volcano Ark retires on 2026-11-24 (batch 10), mapped to the
 * model that takes their requests. A saved settings value naming one of them
 * (the plugin's own former default among them) would start failing that day.
 */
const RETIRED_SEEDREAM_MODELS = {
    'doubao-seedream-5-0-260128': DEFAULT_SEEDREAM_MODEL,
    'doubao-seedream-5-0-lite-260128': DEFAULT_SEEDREAM_MODEL,
    'doubao-seedream-4-5-251128': DEFAULT_SEEDREAM_MODEL,
};
/** Canonical request id for an official model; retired Seedream ids map onward and empty stays empty. */
export function canonicalOfficialModelId(provider, model) {
    const trimmed = model?.trim() ?? '';
    return provider === 'seedream' && trimmed.length > 0 ? RETIRED_SEEDREAM_MODELS[trimmed] ?? trimmed : trimmed;
}
/** The Seedream model a request should use: an explicit empty value still resolves to the built-in default. */
export function currentSeedreamModel(model) {
    const id = canonicalOfficialModelId('seedream', model);
    return id.length > 0 ? id : DEFAULT_SEEDREAM_MODEL;
}
export const DEFAULT_DASHSCOPE_MODEL = 'qwen-image-3.0';
/** Model families documented for DashScope's native multimodal image endpoint. */
export function isDashScopeImageModel(model) {
    return /^(?:qwen-image|wan2\.7-image)(?:$|-)/i.test(model);
}
/** Wan 2.7 uses the same endpoint as Qwen Image with a higher minimum pixel count. */
export function isDashScopeWan27ImageModel(model) {
    return /^wan2\.7-image(?:$|-)/i.test(model);
}
export const DEFAULT_XAI_MODEL = 'grok-imagine-image-2.0';
export const DEFAULT_ZHIPU_MODEL = 'glm-image';
/** Named workflows, falling back to the legacy single-workflow fields when the list is empty. */
export function resolveComfyUIWorkflows(source) {
    const named = [];
    for (const entry of source.comfyuiWorkflows ?? []) {
        const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
        const json = typeof entry?.json === 'string' ? entry.json : '';
        if (name.length > 0 && json.trim().length > 0) {
            const presetPrompt = typeof entry.presetPrompt === 'string' ? entry.presetPrompt.trim() : '';
            named.push(presetPrompt.length > 0 ? { name, json, presetPrompt } : { name, json });
        }
    }
    if (named.length > 0)
        return named;
    const legacyJson = typeof source.comfyuiWorkflowJson === 'string' ? source.comfyuiWorkflowJson : '';
    if (legacyJson.trim().length === 0)
        return [];
    const legacyName = typeof source.comfyuiWorkflowName === 'string' ? source.comfyuiWorkflowName.trim() : '';
    return [{ name: legacyName.length > 0 ? legacyName : DEFAULT_COMFYUI_WORKFLOW_LABEL, json: legacyJson }];
}
/** The workflow ComfyUI calls use by default: the configured active name, else the first entry. */
export function activeComfyUIWorkflow(source) {
    const workflows = resolveComfyUIWorkflows(source);
    if (workflows.length === 0)
        return undefined;
    const activeName = typeof source.comfyuiActiveWorkflow === 'string' ? source.comfyuiActiveWorkflow.trim() : '';
    return workflows.find(workflow => workflow.name === activeName) ?? workflows[0];
}
/** Derive a workflow label that does not collide with the given existing names. */
export function uniqueComfyUIWorkflowName(name, existing) {
    const base = name.trim().length > 0 ? name.trim() : DEFAULT_COMFYUI_WORKFLOW_LABEL;
    if (!existing.includes(base))
        return base;
    for (let index = 2;; index += 1) {
        const candidate = `${base} (${index})`;
        if (!existing.includes(candidate))
            return candidate;
    }
}
/**
 * Combine a workflow's preset with the user prompt: preset first, user second,
 * joined by one comma — never doubled when the preset already ends in a
 * separator, and reduced to the non-empty side when the other is blank.
 */
export function mergeComfyUIPrompt(preset, user) {
    const presetText = typeof preset === 'string' ? preset.trim().replace(/[,;\s]+$/, '') : '';
    const userText = user.trim();
    if (presetText.length === 0)
        return userText;
    if (userText.length === 0)
        return presetText;
    return `${presetText}, ${userText}`;
}
/** Default models for the subscription channels; fixed by the bridge protocol. */
export const DEFAULT_SUBSCRIPTION_MODELS = {
    'chatgpt-sub': 'gpt-image-2.6-flare',
    'grok-sub': 'grok-imagine-image-2.0',
    'google-sub': 'gemini-3.1-flash-image',
};
export const DEFAULT_MODELS = {
    google: DEFAULT_GOOGLE_MODEL,
    openai: DEFAULT_OPENAI_MODEL,
    // Relays expose arbitrary model ids; there is no sensible default to offer.
    'openai-compat': '',
    seedream: DEFAULT_SEEDREAM_MODEL,
    dashscope: DEFAULT_DASHSCOPE_MODEL,
    xai: DEFAULT_XAI_MODEL,
    zhipu: DEFAULT_ZHIPU_MODEL,
    comfyui: DEFAULT_COMFYUI_WORKFLOW_LABEL,
    'chatgpt-sub': DEFAULT_SUBSCRIPTION_MODELS['chatgpt-sub'],
    'grok-sub': DEFAULT_SUBSCRIPTION_MODELS['grok-sub'],
    'google-sub': DEFAULT_SUBSCRIPTION_MODELS['google-sub'],
};
const OFFICIAL_MODEL_FIELDS = {
    google: 'googleModel',
    openai: 'openaiModel',
    seedream: 'seedreamModel',
    dashscope: 'dashscopeModel',
    xai: 'xaiModel',
    zhipu: 'zhipuModel',
};
/**
 * Resolve an official provider's default, selectable list, and exclusions.
 * A missing stored field keeps the built-in default; an explicit empty value
 * uses the first allowed selected model (or no model at all).
 */
export function resolveOfficialModelSelection(settings, provider) {
    const stored = settings[OFFICIAL_MODEL_FIELDS[provider]];
    const storedMissing = typeof stored !== 'string';
    const canonical = (models) => [...new Set((models ?? [])
            .map(model => canonicalOfficialModelId(provider, model))
            .filter(Boolean))];
    const excluded = canonical(settings.imageModelsExcluded?.[provider]);
    const blocked = new Set(excluded);
    const models = canonical(settings.imageModels?.[provider]).filter(model => !blocked.has(model));
    const fallback = storedMissing
        ? canonicalOfficialModelId(provider, DEFAULT_MODELS[provider])
        : canonicalOfficialModelId(provider, stored);
    return {
        model: fallback.length > 0 && !blocked.has(fallback) ? fallback : models[0] ?? '',
        models,
        excluded,
    };
}
/**
 * Official consoles where each API-key provider issues keys, linked next to
 * the key field (#109). Relays (openai-compat), ComfyUI and the subscription
 * channels have no single place to get one.
 */
export const API_KEY_CONSOLE_URLS = {
    google: 'https://aistudio.google.com/apikey',
    openai: 'https://platform.openai.com/api-keys',
    seedream: 'https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey',
    dashscope: 'https://bailian.console.aliyun.com/',
    xai: 'https://console.x.ai/team/default/api-keys',
    zhipu: 'https://bigmodel.cn/usercenter/proj-mgmt/apikeys',
};
/**
 * Optional one-click presets for OpenAI-compatible image relays.
 * Users can still enter any custom relay URL and model list freely.
 */
export const OPENAI_COMPAT_PRESETS = [
    {
        id: 'opendesign-router',
        label: 'OpenDesign Router',
        baseURL: 'https://amr-link.open-design.ai/v1',
        defaultModel: 'nano-banana-3',
        models: ['nano-banana-3', 'seedream-5.5', 'gpt-image-2'],
        apiKeyConsoleURL: 'https://go.open-design.ai/?utm_source=affiliate&utm_medium=creator&utm_campaign=affiliate_evergreen&utm_content=aff_093&ref=e8f677cf30674cdeb2cebbde5abfcaef',
    },
    {
        id: 'siliconflow',
        label: 'SiliconFlow',
        labelZh: '硅基流动',
        baseURL: 'https://api.siliconflow.cn/v1',
        defaultModel: 'Qwen/Qwen-Image',
        defaultEditModel: 'Qwen/Qwen-Image-Edit-2509',
        models: ['Qwen/Qwen-Image', 'Kwai-Kolors/Kolors'],
        apiKeyConsoleURL: 'https://cloud.siliconflow.cn/account/ak',
    },
    {
        id: 'modelscope',
        label: 'ModelScope',
        labelZh: '魔搭 ModelScope',
        baseURL: 'https://api-inference.modelscope.cn/v1',
        defaultModel: 'MiniMax/MiniMax-H3-Image',
        models: ['MiniMax/MiniMax-H3-Image', 'Qwen/Qwen-Image'],
        apiKeyConsoleURL: 'https://modelscope.cn/my/myaccesstoken',
    },
    {
        id: 'sensenova',
        label: 'SenseNova',
        labelZh: '商汤日日新',
        baseURL: 'https://token.sensenova.cn/v1',
        defaultModel: 'sensenova-u1.5-lite',
        models: ['sensenova-u1.5-lite'],
        apiKeyConsoleURL: 'https://platform.sensenova.cn/console/keys',
    },
];
/** Normalize an HTTPS OpenAI-compatible endpoint for stable comparisons. */
export function openAICompatEndpointIdentity(baseURL) {
    const trimmed = baseURL?.trim();
    if (!trimmed)
        return undefined;
    try {
        const url = new URL(trimmed);
        if (url.protocol.toLowerCase() !== 'https:')
            return undefined;
        const path = url.pathname.replace(/\/+$/u, '') || '/';
        return `${url.origin.toLowerCase()}${path}`;
    }
    catch {
        return undefined;
    }
}
/** Return the matching OpenAI-compatible relay preset for a base URL, if any. */
export function matchOpenAICompatPreset(baseURL) {
    const identity = openAICompatEndpointIdentity(baseURL);
    if (identity === undefined)
        return undefined;
    return OPENAI_COMPAT_PRESETS.find(preset => openAICompatEndpointIdentity(preset.baseURL) === identity);
}
export const DEFAULT_BASE_URLS = {
    google: DEFAULT_GOOGLE_ENDPOINT,
    openai: DEFAULT_OPENAI_BASE_URL,
    // Relay addresses are user-specific; empty until the compat row is filled in.
    'openai-compat': '',
    seedream: DEFAULT_SEEDREAM_BASE_URL,
    dashscope: DEFAULT_DASHSCOPE_ENDPOINT,
    xai: DEFAULT_XAI_BASE_URL,
    zhipu: DEFAULT_ZHIPU_BASE_URL,
    comfyui: DEFAULT_COMFYUI_BASE_URL,
    // Subscription channels call an in-process service, never a URL.
    'chatgpt-sub': '',
    'grok-sub': '',
    'google-sub': '',
};
//# sourceMappingURL=shared.js.map