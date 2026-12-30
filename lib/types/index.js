/** Multi-provider image-generation Bundle for DeepSeek Harness. */
import { createHash } from 'node:crypto';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { Config, mediaFolder, migrateOpenAICompatConfig, resolveProvider, selectComfyUIWorkflow, withOpenAICompatChannel, withProviderOverrides } from './config.js';
import { providerTransport } from './provider-transport.js';
import { withGenerationTimeout } from './generation-timeout.js';
import { requireApiKey, resolveApiKey } from './credentials.js';
import { CanvasMirror } from './canvas-state.js';
import { CanvasMutationQueue } from './canvas-mutations.js';
import { serveCanvasMutations } from './canvas-mutations-route.js';
import { serveCanvasState } from './canvas-state-route.js';
import { serveCanvasAsset } from './canvas-asset-route.js';
import { CANVAS_ASSET_ROUTE, CANVAS_MUTATIONS_ROUTE } from './shared.js';
import { registerCanvasTools, resolveCanvasSelectionReferences } from './canvas-tools.js';
import { editComfyUIImage, generateComfyUIImage } from './comfyui.js';
import { assertImageCount, comfyUIRequestedSize, comfyUIWorkflowSlots, COMFYUI_DEFAULT_SIZE } from './comfyui-workflow.js';
import { editDashScopeImage, generateDashScopeImage } from './dashscope.js';
import { editGoogleImage, generateGoogleImage } from './google.js';
import { IMAGE_ROUTE, DELETE_ROUTE, SAVE_WORKSPACE_ROUTE, imageAttachmentFromMeta, serveImage, serveDelete, serveSaveWorkspace } from './image-route.js';
import { serveImport } from './import-route.js';
import { serveZip } from './zip-route.js';
import { serveZipCancel, serveZipProgress } from './zip-progress.js';
import { serveStorageStats } from './storage-stats.js';
import { serveVault, serveVaultDelete, serveVaultRefs } from './vault-route.js';
import { readOriginal, vaultConfigOf } from './vault-store.js';
import { keepGeneratedOriginal, saveImportedOriginal } from './vault-registry.js';
import { hostImageRequestTarget, servePreview, serveThumb } from './thumb-route.js';
import { durableAttachmentsRoot, pruneRequestImageCache, resolveRequestImageCacheDir } from './request-cache.js';
import { editOpenAICompatibleImage, generateOpenAICompatibleImage } from './openai-compatible.js';
import { resolveReferenceImages } from './reference-image.js';
import { decomposeSeedreamLayers } from './seedream-layers.js';
import { editSeedreamImage } from './seedream.js';
import { generateSubscriptionImage, registerSubscriptionRoutes, subscriptionToolParameters, SubscriptionManager } from './subscription.js';
import { CANVAS_STATE_ROUTE, DEFAULT_CLOUD_TIMEOUT_MS, GALLERY_ROUTE, IMAGE_GENERATION_NAMESPACE, cloudTimeoutFor, IMAGE_PROVIDERS, IMPORT_ROUTE, INSPIRATION_ROUTE, PREVIEW_ROUTE, STORAGE_STATS_ROUTE, STUDIO_MAX_REFERENCES, STUDIO_ROUTE, TEST_CONNECTION_ROUTE, THUMB_ROUTE, VAULT_DELETE_ROUTE, VAULT_REFS_ROUTE, VAULT_ROUTE, VIDEO_CREDENTIAL_COPY_ROUTE, VIDEO_ROUTE, VIDEO_STUDIO_ROUTE, ZIP_CANCEL_ROUTE, ZIP_PROGRESS_ROUTE, ZIP_ROUTE, isOfficialImageProvider, mergeComfyUIPrompt, resolveCompatModelSelection, resolveOfficialModelSelection, resolveOpenAICompatChannel } from './shared.js';
import { createInspirationRoute } from './inspiration-route.js';
import { BUNDLED_INSPIRATION_CATALOG, searchInspirationCases } from './inspiration.js';
import { channelPollsTask, channelSelectsGif, chatToolSize, generateFromStudio, describeStudio } from './studio.js';
import { serveStudio } from './studio-route.js';
import { comfyUIStudioOnline, comfyUIStudioTimeoutMs } from './studio-comfyui.js';
import { serveTestConnection } from './test-route.js';
import { describeSettingsHealth, serveSettingsHealth } from './settings-health.js';
import { SETTINGS_HEALTH_ROUTE, CUSTOM_CHANNEL_LIVE_TEST_ROUTE } from './shared.js';
import { handleCustomChannelLiveTest, registerCustomChannelTool } from './custom-channel-tool.js';
import { canvasWorkspaceId, deleteImageFromWorkspace, getDshWorkspaceRoots, getDshWorkspacesFull, saveImageToWorkspace } from './workspace-save.js';
import { xaiToolParameters } from './xai-params.js';
import { compatRequestQuality, gifRequestFields, officialQualityOptions, outputRequestFields, validateGifFrameSize, validateOfficialSize } from './openai-output.js';
import { gifFrameDurationMs, readGifInfo } from './gif-info.js';
import { imageToolContext } from './image-tool-context.js';
import { CLOUD_CAPABILITIES } from './capabilities.js';
import { resolveWebAdmission, withWebAdmission } from './web-route.js';
import { registerImageDeliverables } from './deliverables.js';
import { registerVideoTools } from './video-tools.js';
import { selectVideoSource, videoKey, videoSources } from './video-sources.js';
import { durationRange } from './video-plan.js';
import { createVideoPlans, registerPlanTool } from './video-plans.js';
import { videoStudioHandler } from './video-studio-route.js';
import { videoCredentialCopyHandler } from './video-credential-route.js';
import { readVideoForZip, serveVideo } from './video-store.js';
import { galleryRoute } from './gallery-route.js';
export { Config } from './config.js';
export { IMAGE_ROUTE, DELETE_ROUTE, SAVE_WORKSPACE_ROUTE, imageAttachmentFromMeta } from './image-route.js';
export { IMPORT_ROUTE } from './shared.js';
export { STUDIO_ROUTE } from './shared.js';
export { INSPIRATION_ROUTE } from './shared.js';
export { TEST_CONNECTION_ROUTE } from './shared.js';
export { CANVAS_STATE_ROUTE, CANVAS_MUTATIONS_ROUTE } from './shared.js';
export const name = 'dsh-image-gen';
export const inject = ['tools', 'attachments', 'credentials'];
/**
 * The frame size a ComfyUI call gets, and a notice when the call asked for a
 * size the workflow cannot take (#97): only {{width}} / {{height}}
 * placeholders let the plugin set it, otherwise the workflow's own latent
 * size wins.
 */
function comfyUIFrame(workflowName, slots, args) {
    const asked = args.size !== undefined || args.aspect_ratio !== undefined;
    if (!slots.size) {
        return asked
            ? { notice: `Note for the user: ComfyUI workflow "${workflowName}" sets its own frame size (it has no {{width}}/{{height}} placeholders), so the requested ${args.size ?? args.aspect_ratio ?? ''} was not applied.` }
            : {};
    }
    return { size: comfyUIRequestedSize(args.size, args.aspect_ratio) ?? { ...COMFYUI_DEFAULT_SIZE } };
}
// Studio can send custom pixel presets. Keep the narrower chat aspect_ratio contract.
const dashScopeRatios = ['1:1', '3:2', '2:3', '4:3', '3:4', '16:9', '9:16'];
const aspectRatioDescription = `Optional output aspect ratio for Google Gemini, xAI Grok, subscription channels, and ComfyUI workflows with {{width}}/{{height}} placeholders (about one megapixel). For DashScope, ratios (${dashScopeRatios.join(', ')}) map to 1K-tier pixel dimensions; use size instead for explicit dimensions.`;
function dashScopeChatSize(args, fallbackSize) {
    if (args.size !== undefined)
        return args.size;
    const ratio = args.aspect_ratio;
    if (ratio === undefined)
        return fallbackSize;
    if (!dashScopeRatios.includes(ratio)) {
        throw new Error(`DashScope does not support aspect_ratio "${ratio}". Supported ratios: ${dashScopeRatios.join(', ')}. Use size for explicit pixel dimensions.`);
    }
    return CLOUD_CAPABILITIES.dashscope.sizeFor?.(ratio, '1K') ?? fallbackSize;
}
/** Numeric options whose valid range excludes 0, so a 0 can only be a filled-in placeholder. */
const ZERO_PLACEHOLDER_FIELDS = new Set(['frame_count', 'frame_duration_ms', 'max_images', 'limit']);
/** output_format values that ask for nothing beyond an ordinary still image. */
const STILL_OUTPUT_FORMATS = new Set(['png', 'jpeg', 'jpg', 'webp']);
/**
 * Some chat models (the GPT family under strict tool schemas) fill every
 * optional field: empty strings, empty lists, 0, and the only value of a
 * one-choice enum (#86, #160). Those placeholders are dropped here so each
 * provider sees only what the user actually asked for.
 */
function cleanImageToolArgs(args) {
    const clean = { ...args };
    const fields = clean;
    for (const [key, value] of Object.entries(fields)) {
        if (key === 'prompt' || key === 'prompts')
            continue;
        if (value === null)
            delete fields[key];
        else if (typeof value === 'string') {
            if (value.trim().length === 0)
                delete fields[key];
            else
                fields[key] = value.trim();
        }
        else if (Array.isArray(value)) {
            const items = value.filter(item => typeof item !== 'string' || item.trim().length > 0);
            if (items.length === 0)
                delete fields[key];
            else
                fields[key] = items;
        }
        else if (value === 0 && ZERO_PLACEHOLDER_FIELDS.has(key))
            delete fields[key];
    }
    if (typeof fields.output_format === 'string' && STILL_OUTPUT_FORMATS.has(fields.output_format.toLowerCase())) {
        // A still image carries no frames; frame values beside it are placeholders too.
        delete fields.output_format;
        delete fields.frame_count;
        delete fields.frame_duration_ms;
    }
    if (fields.source === 'conversation')
        delete fields.source;
    return clean;
}
/**
 * Drop OpenAI-only output fields a filled-in call sent to another provider.
 * A request that really needs them (GIF, SVG, transparency) still fails loudly.
 */
function dropForeignOutputFields(args, provider) {
    if (provider === 'openai' || provider === 'openai-compat')
        return args;
    const clean = { ...args };
    delete clean.frame_count;
    delete clean.frame_duration_ms;
    if (clean.background === 'auto' || clean.background === 'opaque')
        delete clean.background;
    return clean;
}
/** The SVG endpoint produces one document and accepts no raster or streaming controls. */
const SVG_INCOMPATIBLE_EXTRAS = new Set([
    'frame_count', 'frame_duration_ms', 'size', 'aspect_ratio', 'image_size',
    'n', 'stream', 'partial_images', 'output_compression',
]);
/**
 * Options shared by generate_image, generate_images and edit_image. Kept to
 * one line each: tool schemas are re-sent with every model step, and the
 * provider-specific rules live in the image-defaults system prompt context
 * and in the errors these options raise when misused.
 */
const imageOptionParameters = {
    provider: { type: 'string', enum: ['google', 'openai', 'openai-compat', 'seedream', 'dashscope', 'xai', 'zhipu', 'comfyui', 'chatgpt-sub', 'grok-sub', 'google-sub'], description: 'OMIT unless the user explicitly requests a specific provider; never guess one.' },
    model: { type: 'string', description: 'OMIT unless the user explicitly requests a specific model.' },
    channel: { type: 'string', description: 'provider=openai-compat channel id; omit for the active channel.' },
    aspect_ratio: { type: 'string', enum: ['1:1', '3:2', '2:3', '4:3', '3:4', '4:5', '5:4', '16:9', '9:16', '21:9'], description: 'Gemini, Grok, subscriptions, openai-compat, DashScope (1K), ComfyUI {{width}}/{{height}}. Omit size.' },
    image_size: { type: 'string', enum: ['1K', '2K', '4K'], description: 'Gemini; Grok and grok-sub 1K/2K; google-sub 1K/4K; never chatgpt-sub.' },
    size: { type: 'string', description: 'WIDTHxHEIGHT or size tier for OpenAI, Seedream, DashScope (also Grok, ComfyUI frame). Not with aspect_ratio.' },
    quality: { type: 'string', description: 'OpenAI or compatible quality, e.g. low, medium, high.' },
    background: { type: 'string', enum: ['auto', 'opaque', 'transparent'], description: 'OpenAI/compatible: request transparent for a transparent PNG.' },
    workflow: { type: 'string', description: 'ComfyUI workflow name; omit for the active one.' },
};
/** Output parameters shared by generation tools (OpenAI images contract). */
const gifToolParameters = {
    output_format: { type: 'string', enum: ['png', 'gif', 'svg'], description: 'Omit (or use png) for an ordinary still. gif/svg only on request (openai/openai-compat). GIF: omit size; animate references via edit_image with output_format=gif. SVG: no frame/size controls.' },
    frame_count: { type: 'integer', description: 'GIF frames, 2-16. Omit unless output_format=gif.' },
    frame_duration_ms: { type: 'integer', description: 'GIF ms per frame, 20-2000. Omit unless output_format=gif.' },
};
/** The same GIF parameters on edit_image, which animates the reference images. */
const editGifToolParameters = {
    ...gifToolParameters,
    output_format: { type: 'string', enum: ['png', 'gif'], description: 'Omit or use png for a still. gif: animate reference images on openai, openai-compat or chatgpt-sub. Omit size by default and also aspect_ratio on chatgpt-sub. Report relay failures or still results without retrying.' },
};
/** Output schema node for GeneratedValue.animation; every object node must state additionalProperties. */
const animationSchema = { type: 'object', additionalProperties: false, properties: { frames: { type: 'integer', required: true }, frameDurationMs: { type: 'integer', required: true }, durationMs: { type: 'integer', required: true } } };
/** Output schema node for GeneratedValue.original, the same shape the gallery stores for imports. */
const originalSchema = { type: 'object', additionalProperties: false, properties: { key: { type: 'string', required: true }, bytes: { type: 'integer', required: true }, mediaType: { type: 'string', required: true } } };
/** GIF/SVG fields follow the OpenAI images contract; other providers would drop them silently. */
function assertGifProvider(args, provider) {
    if ((args.output_format !== undefined || args.frame_count !== undefined || args.frame_duration_ms !== undefined) && provider !== 'openai' && provider !== 'openai-compat') {
        throw new Error('output_format, frame_count and frame_duration_ms are only supported with provider=openai or openai-compat.');
    }
}
/** Validate the untrusted per-call provider override from tool arguments. */
function providerOverrideOf(value) {
    if (value === undefined || value === null || value === '')
        return undefined;
    if (typeof value !== 'string' || !IMAGE_PROVIDERS.includes(value)) {
        throw new Error(`Unsupported provider ${JSON.stringify(value)}. Supported providers: ${IMAGE_PROVIDERS.join(', ')}.`);
    }
    return value;
}
function configForToolCall(config, provider, channel) {
    const selected = provider ?? config.provider ?? 'google';
    if (channel !== undefined && selected !== 'openai-compat')
        throw new Error('The channel argument is only supported with provider=openai-compat.');
    if (selected !== 'openai-compat')
        return config;
    const relay = withOpenAICompatChannel(config, channel);
    const selection = resolveCompatModelSelection(relay.openaiCompatModel, relay.openaiCompatModels, relay.openaiCompatExcludedModels);
    // An empty selection asks the relay for its server default. Clear a stale excluded id before applying overrides.
    return { ...relay, openaiCompatModel: selection.model };
}
/** The saved default for a tool call that omits `model`; explicit overrides bypass exclusions. */
function effectiveToolModel(config, provider) {
    if (!isOfficialImageProvider(provider))
        return undefined;
    const model = resolveOfficialModelSelection(config, provider).model;
    if (model.length === 0) {
        throw new Error(`No usable ${provider} image model is configured. Add or enable one in the Image Generation plugin settings.`);
    }
    return model;
}
export function apply(ctx, config = {}) {
    // DSH 0.1.7 resolves every `.volatile()` schema field into a stable box
    // whose `.get()` returns the current snapshot, so a settings edit lands
    // without restarting this fiber. Unbox on every read; older hosts hand
    // over plain values, which the same walk returns untouched.
    const plainConfig = (source) => {
        const out = {};
        for (const [key, value] of Object.entries(source)) {
            out[key] = value !== null && typeof value === 'object' && typeof value.get === 'function'
                ? value.get()
                : value;
        }
        return out;
    };
    // Migration on every read: relay configs saved under the old single OpenAI
    // slot keep moving to the dedicated compat row until the persisted copy is
    // rewritten, so both rows coexist after any upgrade.
    const current = () => migrateOpenAICompatConfig(plainConfig(config));
    const knownWorkspaceRoots = new Set();
    const allowedWorkspaceRoots = async () => {
        const discovered = await getDshWorkspaceRoots(ctx);
        return new Set([...knownWorkspaceRoots, ...discovered, process.cwd()]);
    };
    const deliverables = registerImageDeliverables(ctx, ctx.logger);
    // Host-side mirror of the workbench infinite canvas: fed by the canvas-state
    // route, read by the canvas tools, the edit_image canvas_selection source,
    // and the system-prompt context. Session-scratch, never persisted.
    const canvasMirror = new CanvasMirror();
    // Host-to-browser mutation queue for Agent canvas orchestration. Also
    // session-scratch: pending batches drop immediately on client disconnect.
    const canvasMutations = new CanvasMutationQueue();
    // Subscription image accounts: login flows, blob storage, refresh, and the
    // vendor wire calls. One instance per application; tokens stay host-side.
    const subscriptionManager = new SubscriptionManager(ctx, provider => providerTransport(current().providerProxies, provider)?.fetch ?? fetch);
    // The loopback catch server used to outlive disable for up to 10 minutes
    // and keep the vendor port (ChatGPT 1455, Grok 56121, Antigravity 51121).
    // Unload awaits close so a re-enabled login can bind the same port. (#191)
    ctx.effect(() => () => subscriptionManager.dispose(), 'dsh-image-gen: subscription oauth loopback');
    // Prompt contexts are synchronous, while credential and login reads are not.
    let configuredImageProviders;
    let imageContextRevision = 0;
    const refreshImageToolContext = async () => {
        const revision = ++imageContextRevision;
        const config = current();
        try {
            // The prompt context keeps listing API-key and subscription channels only; no ComfyUI probe here.
            const description = await describeStudio(ctx, config, subscriptionManager, { comfyui: false });
            const providers = description.providers.filter(profile => profile.configured).map(profile => profile.provider === 'openai-compat' && profile.channel !== undefined
                ? `${profile.provider} (channel: ${profile.channel})`
                : profile.provider);
            if (revision === imageContextRevision)
                configuredImageProviders = providers;
        }
        catch { /* Keep the last credential-free snapshot when status reads fail. */ }
    };
    // Raw-image vault: re-read on every call so settings changes apply without a restart.
    const vaultConfig = () => vaultConfigOf(current());
    const settingsHealth = installImageSettings(ctx);
    // Request-image variants are generated on demand and cached forever by the
    // attachment backend; keep that cache bounded without touching fresh files.
    ctx.effect(() => {
        const run = () => {
            const config = current();
            if (config.requestCachePrune === false)
                return;
            const ttlDays = config.requestCacheTtlDays ?? 14;
            const maxBytes = config.requestCacheMaxBytes ?? 256 * 1024 * 1024;
            const configured = config.requestCacheDir ?? '';
            const dir = configured.length > 0 ? configured : resolveRequestImageCacheDir();
            void pruneRequestImageCache({
                dir,
                ttlMs: ttlDays * 24 * 60 * 60 * 1000,
                maxBytes,
                // Never prune the durable attachment objects or raw vault originals,
                // even when requestCacheDir is a Windows case variant or a junction.
                protectedRoots: [durableAttachmentsRoot(), vaultConfig().dir],
            })
                .then(stats => {
                if (stats.removed > 0) {
                    ctx.logger.info('dsh-image-gen: pruned ' + String(stats.removed) + ' request-image variants (' + String(stats.freedBytes) + ' bytes)');
                }
            })
                .catch((error) => {
                ctx.logger.warn('dsh-image-gen: request-image cache prune failed: ' + (error instanceof Error ? error.message : String(error)));
            });
        };
        const startup = setTimeout(run, 30_000);
        const daily = setInterval(run, 24 * 60 * 60 * 1000);
        startup.unref();
        daily.unref();
        return () => {
            clearTimeout(startup);
            clearInterval(daily);
        };
    }, 'dsh-image-gen: request image cache upkeep');
    let webAdmission;
    let hasVideoPlanner = false;
    const getWebAdmission = () => resolveWebAdmission(webAdmission, current().requireHostAdmission === true);
    ctx.inject(['connection'], (connectionCtx) => {
        // Modern WebServer routes supply an admitted Peer. Only the legacy
        // dispatcher may authorize a peerless request through requestRejection.
        const check = request => {
            const connection = connectionCtx.connection;
            return 'requestRejection' in connection && typeof connection.requestRejection === 'function'
                ? connection.requestRejection(request)
                : 503;
        };
        webAdmission = check;
        return () => { if (webAdmission === check)
            webAdmission = undefined; };
    });
    // Every HTTP surface needs webServer, which only the web-app bundle (web,
    // desktop) provides; the headless, acp and sdk profiles have none. Mount the
    // routes when it is present so the tools below still activate without it.
    ctx.inject(['webServer'], (webCtx) => {
        const register = (route) => webCtx.webServer.register(withWebAdmission(route, getWebAdmission));
        registerSubscriptionRoutes(webCtx, subscriptionManager, getWebAdmission);
        const plans = createVideoPlans(webCtx, current);
        registerPlanTool(webCtx, current, plans);
        hasVideoPlanner = true;
        webCtx.effect(() => () => { hasVideoPlanner = false; }, 'dsh-image-gen: video planning');
        const videoStudio = videoStudioHandler(webCtx, current, plans);
        webCtx.effect(() => register({
            kind: 'exact', path: VIDEO_STUDIO_ROUTE, handler: videoStudio,
        }), 'dsh-image-gen: video studio route');
        webCtx.effect(() => register({
            kind: 'exact', path: VIDEO_CREDENTIAL_COPY_ROUTE, handler: videoCredentialCopyHandler(webCtx),
        }), 'dsh-image-gen: video credential copy route');
        webCtx.effect(() => register({
            kind: 'exact', path: VIDEO_ROUTE,
            handler: (req, res) => serveVideo(webCtx, req, res),
        }), 'dsh-image-gen: video route');
        webCtx.effect(() => register({
            kind: 'exact', path: SETTINGS_HEALTH_ROUTE,
            handler: (req, res) => serveSettingsHealth(req, res, settingsHealth()),
        }), 'dsh-image-gen: settings health');
        webCtx.effect(() => register({
            kind: 'exact', path: CUSTOM_CHANNEL_LIVE_TEST_ROUTE,
            handler: (req, res) => handleCustomChannelLiveTest(webCtx, current, req, res),
        }), 'dsh-image-gen: custom channel live test route');
        webCtx.effect(() => register({
            kind: 'exact', path: IMAGE_ROUTE,
            handler: (req, res) => serveImage(req, res, { readImage: ref => ctx.attachments.readImage(ref) }),
        }), 'dsh-image-gen: image route');
        webCtx.effect(() => register({
            kind: 'exact', path: GALLERY_ROUTE,
            handler: galleryRoute(),
        }), 'dsh-image-gen: gallery route');
        webCtx.effect(() => register({
            kind: 'exact', path: THUMB_ROUTE,
            handler: (req, res) => serveThumb(req, res, {
                readImageRequest: (ref, target, signal) => ctx.attachments.readImageRequest(ref, target, signal),
            }),
        }), 'dsh-image-gen: thumbnail route');
        webCtx.effect(() => register({
            kind: 'exact', path: PREVIEW_ROUTE,
            handler: (req, res) => servePreview(req, res, {
                readImageRequest: (ref, target, signal) => ctx.attachments.readImageRequest(ref, target, signal),
            }),
        }), 'dsh-image-gen: preview route');
        webCtx.effect(() => register({
            kind: 'exact', path: IMPORT_ROUTE,
            handler: (req, res) => serveImport(req, res, {
                saveImage: image => ctx.attachments.saveImage(image),
                maxImageBytes: ctx.attachments.imageLimits.maxImageBytes,
                mediaTypes: ctx.attachments.imageLimits.mediaTypes,
                // Warm the 320 px gallery tile while the import response is still fresh,
                // so the first gallery scroll hits the on-disk request-image cache.
                warmThumbnail: ref => {
                    void ctx.attachments.readImageRequest(ref, hostImageRequestTarget(320, 320, 96 * 1024)).catch(() => undefined);
                },
                saveOriginal: input => saveImportedOriginal(vaultConfig(), input, typeof req.headers['x-dsh-vault-profile'] === 'string' ? req.headers['x-dsh-vault-profile'] : undefined),
            }),
        }), 'dsh-image-gen: import route');
        webCtx.effect(() => register({
            kind: 'exact', path: ZIP_ROUTE,
            handler: (req, res) => serveZip(req, res, {
                readVideo: id => readVideoForZip(webCtx, id),
                readImage: ref => ctx.attachments.readImage(ref),
                readVault: (key, mediaType) => readOriginal(vaultConfig(), key, mediaType),
                maxEntries: 2000,
            }),
        }), 'dsh-image-gen: zip export route');
        webCtx.effect(() => register({
            kind: 'exact', path: ZIP_PROGRESS_ROUTE,
            handler: (req, res) => serveZipProgress(req, res),
        }), 'dsh-image-gen: zip progress route');
        webCtx.effect(() => register({
            kind: 'exact', path: ZIP_CANCEL_ROUTE,
            handler: (req, res) => serveZipCancel(req, res),
        }), 'dsh-image-gen: zip cancel route');
        webCtx.effect(() => register({
            kind: 'exact', path: VAULT_ROUTE,
            handler: (req, res) => serveVault(req, res, vaultConfig()),
        }), 'dsh-image-gen: vault route');
        webCtx.effect(() => register({
            kind: 'exact', path: VAULT_REFS_ROUTE,
            handler: (req, res) => serveVaultRefs(req, res, vaultConfig()),
        }), 'dsh-image-gen: vault refs route');
        webCtx.effect(() => register({
            kind: 'exact', path: VAULT_DELETE_ROUTE,
            handler: (req, res) => serveVaultDelete(req, res, vaultConfig()),
        }), 'dsh-image-gen: vault delete route');
        webCtx.effect(() => register({
            kind: 'exact', path: STORAGE_STATS_ROUTE,
            handler: (req, res) => {
                const configured = current().requestCacheDir?.trim() ?? '';
                void serveStorageStats(req, res, { requestImagesRoot: configured.length > 0 ? configured : resolveRequestImageCacheDir() });
            },
        }), 'dsh-image-gen: storage stats route');
        webCtx.effect(() => register({
            kind: 'exact', path: DELETE_ROUTE,
            handler: (req, res) => serveDelete(req, res, {
                deleteWorkspaceImage: async (filePath) => deleteImageFromWorkspace(filePath, await allowedWorkspaceRoots()),
            }),
        }), 'dsh-image-gen: delete route');
        webCtx.effect(() => register({
            kind: 'exact', path: SAVE_WORKSPACE_ROUTE,
            handler: (req, res) => serveSaveWorkspace(req, res, {
                readImage: ref => ctx.attachments.readImage(ref),
                readOriginal: (key, mediaType) => readOriginal(vaultConfig(), key, mediaType),
                saveToWorkspace: options => {
                    if (options.workspaceRoot) {
                        knownWorkspaceRoots.add(options.workspaceRoot);
                    }
                    return saveImageToWorkspace({
                        workspaceRoot: options.workspaceRoot,
                        folder: mediaFolder(current().workspaceFolder, 'images'),
                        attachmentId: options.attachmentId,
                        mediaType: options.mediaType,
                        data: options.data,
                    });
                },
                getAllowedWorkspaceRoots: allowedWorkspaceRoots,
                isSaveEnabled: () => current().saveToWorkspace !== false,
            }),
        }), 'dsh-image-gen: save workspace route');
        webCtx.effect(() => register({
            kind: 'exact', path: TEST_CONNECTION_ROUTE,
            handler: (req, res) => serveTestConnection(req, res, {
                resolveVideoKey: keyRef => videoKey(ctx, { keyRef }),
                resolveKey: (provider, channel) => resolveApiKey(ctx, provider, provider === 'openai-compat' ? resolveOpenAICompatChannel(current(), channel).keyRef : undefined),
                config: () => current(),
                subscriptionManager,
            }),
        }), 'dsh-image-gen: test connection route');
        webCtx.effect(() => register({
            kind: 'exact', path: CANVAS_STATE_ROUTE,
            handler: (req, res) => serveCanvasState(req, res, {
                mirror: canvasMirror,
                // Base64 inflates the PNG by ~4/3; the slack covers the JSON envelope.
                maxBodyBytes: Math.ceil(ctx.attachments.imageLimits.maxImageBytes * 1.4) + 256 * 1024,
                maxImageBytes: ctx.attachments.imageLimits.maxImageBytes,
                onDisconnect: clientInstance => canvasMutations.dropClient(clientInstance),
            }),
        }), 'dsh-image-gen: canvas state route');
        webCtx.effect(() => register({
            kind: 'exact', path: CANVAS_MUTATIONS_ROUTE,
            handler: (req, res) => serveCanvasMutations(req, res, {
                mirror: canvasMirror,
                queue: canvasMutations,
                maxBodyBytes: 128 * 1024,
            }),
        }), 'dsh-image-gen: canvas mutations route');
        webCtx.effect(() => register({
            kind: 'exact', path: CANVAS_ASSET_ROUTE,
            handler: (req, res) => serveCanvasAsset(req, res, {
                maxImageBytes: ctx.attachments.imageLimits.maxImageBytes,
                saveImage: image => ctx.attachments.saveImage(image),
            }),
        }), 'dsh-image-gen: canvas asset route');
    });
    // Image tool defaults for the system prompt. The service is an optional
    // dependency: hosts without dsh-system-prompt boot unchanged. The live
    // canvas is deliberately absent here: its digest changes with every edit,
    // selection and second, and a changing system prompt discards the cached
    // conversation prefix on routes without in-history prompt updates. The
    // model reads it through the canvas tool instead.
    ctx.inject(['systemPrompt'], (promptCtx) => {
        void refreshImageToolContext();
        // Child of the systemPrompt fiber: a prompt restart disposes these
        // listeners with it. Injecting them on the plugin root would leave a
        // copy behind on every restart that is not cascaded by `tools`.
        promptCtx.inject(['credentials'], credentialCtx => {
            credentialCtx.on('credentials/reference-updated', () => { void refreshImageToolContext(); });
            credentialCtx.on('credentials/record-updated', () => { void refreshImageToolContext(); });
        });
        promptCtx.effect(() => promptCtx.systemPrompt.context({
            name: 'dsh-image-gen:image-defaults',
            order: 59,
            text: () => imageToolContext(current(), configuredImageProviders),
        }), 'dsh-image-gen: image tool context');
    });
    ctx.inject(['jobs'], owner => {
        registerVideoTools(owner, current, () => hasVideoPlanner);
        owner.inject(['systemPrompt'], scope => {
            scope.effect(() => scope.systemPrompt.context({
                name: 'dsh-image-gen:video', order: 61,
                text: () => {
                    // The host assembles this text for every model request. A broken
                    // video configuration must disable this hint, never the agent turn.
                    try {
                        return videoToolContext(current());
                    }
                    catch (error) {
                        ctx.logger.warn(`dsh-image-gen: video prompt context unavailable: ${error instanceof Error ? error.message : String(error)}`);
                        return '';
                    }
                },
            }), 'dsh-image-gen: video tool context');
        });
    });
    function videoToolContext(config) {
        if (!videoSources(config).some(source => source.ready))
            return '';
        let limits = 'Clip limits unknown. Follow model defaults for unspecified durations.';
        try {
            const source = selectVideoSource(config);
            const r = durationRange(source.provider, source.model);
            if (r.known)
                limits = `Selected video model accepts ${r.min}–${r.max} seconds per clip, step ${r.step}.`;
        }
        catch { /* The tool will ask the user to choose the channel. */ }
        return limits + ' For an explicit single video request that fits, use generate_video then video_result once. Do not split it by default. Omit provider, channel and model unless named. '
            + 'To animate a chat picture use generate_video first_frame_index (1 for the first distinct image in conversation order, -1 for the latest distinct image). Never search code, run commands or inspect files to obtain image metadata. If the picture is ambiguous or unavailable, ask the user to select it in chat. '
            + (hasVideoPlanner
                ? 'For previews, long videos or multiple scenes, first use plan_video(action=save) with the fewest suitable shots, preserving the requested total_seconds. Do not assume six seconds. Clips are independently generated, never promise continuous motion. Stop at the plan card. For edits read the current plan_id then save with its revision. Only after the user confirms, use plan_video(action=generate) with the same plan_id and latest revision.'
                : 'For longer videos use one generate_video call with ordered shots and seconds per shot, then video_result once.')
            + ' Never resubmit failed paid work or inspect files unless asked.';
    }
    registerCustomChannelTool(ctx);
    registerCanvasTools(ctx, canvasMirror, {
        // Materialization hook: canvas action=view persists a screenshot only when the
        // model actually views it. The content-addressed store dedupes repeat
        // views, and dead screenshots never reach the disk.
        persistSelectionImage: image => ctx.attachments.saveImage({ data: image.data, mediaType: image.mediaType, name: 'canvas-selection' }),
        mutations: canvasMutations,
        resolveWorkspaceId: async (cwd, sessionId) => canvasWorkspaceId(await getDshWorkspacesFull(ctx), cwd, sessionId),
    });
    ctx.inject(['webServer'], (webCtx) => {
        const register = (route) => webCtx.webServer.register(withWebAdmission(route, getWebAdmission));
        const canvasJobs = new Map();
        webCtx.effect(() => register({
            kind: 'exact', path: STUDIO_ROUTE,
            handler: (req, res) => serveStudio(req, res, {
                canvasJobs,
                describe: async () => {
                    const base = await describeStudio(ctx, current(), subscriptionManager);
                    const workspaces = await getDshWorkspacesFull(ctx);
                    const activeRoot = Array.from(knownWorkspaceRoots)[0] || workspaces[0]?.path || process.cwd();
                    return {
                        ...base,
                        workspaceRoot: activeRoot,
                        workspaces,
                    };
                },
                generate: (input, signal) => {
                    const fallbackRoot = Array.from(knownWorkspaceRoots)[0] || process.cwd();
                    return generateFromStudio(ctx, current(), input, signal, fallbackRoot, subscriptionManager);
                },
                comfyUIOnline: () => comfyUIStudioOnline(current()),
                maxBodyBytes: Math.ceil(ctx.attachments.imageLimits.maxImageBytes * 1.4 * STUDIO_MAX_REFERENCES) + 256 * 1024,
                timeoutMs: current().cloudTimeoutMs ?? DEFAULT_CLOUD_TIMEOUT_MS,
                channelSelectsGif: input => channelSelectsGif(current(), input),
                channelPollsTask: input => channelPollsTask(current(), input),
                providerTimeoutMs: input => input.provider === 'comfyui' ? comfyUIStudioTimeoutMs(current(), input) : undefined,
            }),
        }), 'dsh-image-gen: studio route');
        const serveInspiration = createInspirationRoute({
            // Inspiration assets are public web resources. Reuse the configured
            // OpenAI-compatible relay proxy as the general outbound web route so a
            // blocked raw/CDN host can be reached without adding another credential.
            getFetch: () => providerTransport(current().providerProxies, 'openai-compat')?.fetch ?? fetch,
        });
        webCtx.effect(() => register({
            kind: 'prefix', path: INSPIRATION_ROUTE,
            handler: (req, res) => {
                const originalUrl = req.url ?? '/';
                req.url = originalUrl.startsWith(INSPIRATION_ROUTE) ? originalUrl.slice(INSPIRATION_ROUTE.length) || '/' : originalUrl;
                return serveInspiration(req, res);
            },
        }), 'dsh-image-gen: inspiration route');
    });
    /** Per-item generation request shared by generate_image and generate_images. */
    const generateSingle = async (rawArgs, exec) => {
        const cleaned = cleanImageToolArgs(rawArgs);
        const providerOverride = providerOverrideOf(cleaned.provider);
        const requestConfig = configForToolCall(current(), providerOverride, cleaned.channel);
        const provider = providerOverride ?? requestConfig.provider ?? 'google';
        const model = cleaned.model ?? effectiveToolModel(requestConfig, provider);
        const active = resolveProvider(withProviderOverrides(requestConfig, providerOverride, model));
        const transport = providerTransport(requestConfig.providerProxies, active.provider);
        const args = dropForeignOutputFields(cleaned, active.provider);
        assertGifProvider(args, active.provider);
        if (args.background !== undefined) {
            if (args.background !== 'auto' && args.background !== 'opaque' && args.background !== 'transparent')
                throw new Error('background must be "auto", "opaque" or "transparent"');
            if (active.provider !== 'openai' && active.provider !== 'openai-compat')
                throw new Error('background is only supported with provider=openai or openai-compat');
        }
        if (active.provider === 'comfyui') {
            const workflow = selectComfyUIWorkflow(active, args.workflow);
            const slots = comfyUIWorkflowSlots(workflow.json);
            assertImageCount(slots.images, 0);
            const frame = comfyUIFrame(workflow.name, slots, args);
            const generated = await generateComfyUIImage({
                baseURL: active.baseURL,
                transport, workflowJson: workflow.json,
                prompt: mergeComfyUIPrompt(workflow.presetPrompt, args.prompt),
                timeoutMs: active.timeoutMs,
                maxBytes: ctx.attachments.imageLimits.maxImageBytes,
                signal: exec.signal,
                ...(frame.size === undefined ? {} : { size: frame.size }),
            });
            const value = await saveGenerated(ctx, generated, active.provider, workflow.name, 'API workflow', current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
            return frame.notice === undefined ? value : { ...value, notice: frame.notice };
        }
        if (active.provider === 'chatgpt-sub' || active.provider === 'grok-sub' || active.provider === 'google-sub') {
            const subscriptionParams = subscriptionToolParameters(active.provider, { ...(args.size !== undefined ? { size: args.size } : {}), ...(args.aspect_ratio !== undefined ? { aspectRatio: args.aspect_ratio } : {}), ...(args.image_size !== undefined ? { imageSize: args.image_size } : {}) });
            const generated = await generateSubscriptionImage({
                manager: subscriptionManager,
                provider: active.provider,
                prompt: args.prompt,
                ...subscriptionParams,
                maxBytes: ctx.attachments.imageLimits.maxImageBytes,
                signal: exec.signal,
            });
            return saveGenerated(ctx, generated, active.provider, active.model, 'subscription', current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
        }
        const runCloud = (operation, gif = false) => withGenerationTimeout(cloudTimeoutFor(current().cloudTimeoutMs, gif), exec.signal, operation);
        const credential = await requireApiKey(ctx, active.provider, 'generate_image', active.provider === 'openai-compat' ? resolveOpenAICompatChannel(requestConfig, args.channel).keyRef : undefined);
        if (active.provider === 'google') {
            const aspectRatio = (args.aspect_ratio ?? active.aspectRatio);
            const imageSize = (args.image_size ?? active.imageSize);
            const generated = await runCloud(signal => generateGoogleImage({ transport, strictImageDownloads: requestConfig.strictImageDownloads === true, apiKey: credential, endpoint: active.endpoint, native: active.native, model: active.model, prompt: args.prompt, aspectRatio, imageSize, maxBytes: ctx.attachments.imageLimits.maxImageBytes, signal }));
            return saveGenerated(ctx, generated, active.provider, active.model, `${aspectRatio}, ${imageSize}`, current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
        }
        if (active.provider === 'dashscope') {
            const size = dashScopeChatSize(args, active.imageSize);
            const generated = await runCloud(signal => generateDashScopeImage({ transport, strictImageDownloads: requestConfig.strictImageDownloads === true, apiKey: credential, endpoint: active.endpoint, model: active.model, prompt: args.prompt, size, maxBytes: ctx.attachments.imageLimits.maxImageBytes, signal }));
            return saveGenerated(ctx, generated, active.provider, active.model, size, current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
        }
        if (active.provider === 'xai') {
            const extraBody = xaiToolParameters({ ...(args.aspect_ratio !== undefined ? { aspectRatio: args.aspect_ratio } : {}), ...(args.image_size !== undefined ? { imageSize: args.image_size } : {}), ...(args.size !== undefined ? { size: args.size } : {}) });
            const generated = await runCloud(signal => generateOpenAICompatibleImage({ transport, strictImageDownloads: requestConfig.strictImageDownloads === true, provider: 'xai', apiKey: credential, baseURL: active.baseURL, model: active.model, prompt: args.prompt, extraBody, maxBytes: ctx.attachments.imageLimits.maxImageBytes, signal }));
            return saveGenerated(ctx, generated, active.provider, active.model, extraBody.aspect_ratio ?? 'auto', current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
        }
        // GIF fields ride the same extraBody channel as the relay extras, merged
        // after them so a per-call parameter wins over the channel default. A
        // channel whose extras already select GIF counts as a GIF request, so a
        // call may tune the frames alone.
        const channelExtraBody = active.provider === 'openai-compat' ? requestConfig.openaiCompatExtraBody ?? {} : undefined;
        const channelFormat = channelExtraBody?.output_format;
        const requestedFormat = args.output_format ?? (channelFormat === 'gif' || channelFormat === 'svg' ? channelFormat : undefined);
        // Some chat models fill every optional parameter, so an SVG call can carry
        // frame fields it never meant (#137). The channel's own frame extras are
        // already dropped for SVG below; per-call ones are dropped the same way
        // and reported, instead of failing the whole request.
        const svgFramesDropped = requestedFormat === 'svg' && (args.frame_count !== undefined || args.frame_duration_ms !== undefined);
        const outputFields = outputRequestFields(svgFramesDropped
            ? { outputFormat: 'svg' }
            : { outputFormat: requestedFormat, frameCount: args.frame_count, frameDurationMs: args.frame_duration_ms });
        const gifRequested = outputFields.output_format === 'gif';
        const svgRequested = outputFields.output_format === 'svg';
        // A GIF without an explicit size leaves the frame size to the provider:
        // the still-image default of 1024x1024 overflows the frame sheet. An SVG
        // has no pixel grid at all, so a still-image size would only be rejected.
        // A relay's `aspect_ratio` maps through the same configured size table the
        // workbench uses, so the chat tools and the studio agree on one resolution.
        // The whole decision lives in `chatToolSize` so it can be unit-tested
        // without standing up a Context.
        const size = chatToolSize({
            provider: active.provider,
            config: requestConfig,
            fallbackSize: active.imageSize,
            args,
            gifRequested,
            svgRequested,
        });
        // Ark output controls exist only on the Seedream profile; every other
        // provider in this branch ignores them.
        const arkOptions = active.provider === 'seedream' ? active.arkOptions : undefined;
        const requestedMediaType = active.provider === 'seedream' && arkOptions?.outputFormat === 'png' ? 'image/png' : undefined;
        if (active.provider === 'openai' && size !== undefined) {
            if (gifRequested)
                validateGifFrameSize(size);
            else
                validateOfficialSize(active.model, size);
        }
        // A vector document has no pixel dimensions, so an explicit size is not
        // forwarded; say so instead of letting the relay ignore it silently.
        const sizeNotice = svgRequested && (args.size !== undefined || args.aspect_ratio !== undefined || args.image_size !== undefined)
            ? `Note for the user: size/aspect_ratio/image_size do not apply to an SVG result, so the requested ${args.size ?? args.aspect_ratio ?? args.image_size ?? ''} was not sent.`
            : undefined;
        const frameNotice = svgFramesDropped
            ? 'Note for the user: frame_count/frame_duration_ms only apply to a GIF, so they were not sent with this SVG request.'
            : undefined;
        const quality = active.provider === 'openai-compat' ? compatRequestQuality(requestConfig, args.quality) : active.provider === 'openai' ? args.quality : undefined;
        if (active.provider === 'openai' && quality !== undefined && !officialQualityOptions(active.model).some(option => option.value === quality))
            throw new Error('该 OpenAI 模型不支持所选生成质量');
        // A GIF channel's frame controls and a configured pixel size do not apply
        // to a vector document, so an SVG request leaves them out.
        const channelExtras = svgRequested && channelExtraBody !== undefined
            ? Object.fromEntries(Object.entries(channelExtraBody).filter(([key]) => !SVG_INCOMPATIBLE_EXTRAS.has(key)))
            : channelExtraBody;
        // A per-call background is merged after the channel defaults, so a call
        // can ask for a transparent PNG without changing the channel's default.
        const perCallBackground = args.background !== undefined ? { background: args.background } : undefined;
        const mergedExtras = channelExtras === undefined && perCallBackground === undefined
            ? undefined
            : { ...(channelExtras ?? {}), ...(perCallBackground ?? {}) };
        const extraBody = mergedExtras !== undefined ? { ...mergedExtras, ...outputFields } : Object.keys(outputFields).length === 0 ? undefined : outputFields;
        const asyncTask = active.provider === 'openai-compat' && active.editFormat === 'modelscopeAsync';
        const generated = await runCloud(signal => generateOpenAICompatibleImage({
            transport,
            strictImageDownloads: requestConfig.strictImageDownloads === true,
            provider: active.provider,
            apiKey: credential,
            baseURL: active.baseURL,
            model: active.model,
            prompt: args.prompt,
            maxBytes: ctx.attachments.imageLimits.maxImageBytes,
            signal,
            ...(size === undefined ? {} : { size }),
            ...(quality === undefined ? {} : { quality }),
            ...(extraBody === undefined ? {} : { extraBody }),
            ...(arkOptions === undefined ? {} : { arkOptions }),
            ...(active.provider === 'openai-compat' && active.customProtocol !== undefined ? { customProtocol: active.customProtocol } : {}),
            // The ModelScope async format also switches generation to the task flow (#140).
            ...(asyncTask ? { asyncImages: true } : {}),
            // A polled task can run for minutes, so it gets the long default timeout like a GIF.
        }), gifRequested || asyncTask);
        // Report what the provider actually delivered: a relay that ignores
        // output_format returns a bitmap, and the card must not claim 'svg'.
        const deliveredSvg = generated.mediaType === 'image/svg+xml';
        const output = deliveredSvg ? 'svg' : size ?? 'auto';
        const value = await saveGenerated(ctx, generated, active.provider, active.model, quality === undefined ? output : `${output}, quality=${quality}`, current(), exec, knownWorkspaceRoots, requestedMediaType, args.prompt, deliverables.note);
        if (sizeNotice !== undefined)
            value.notice = value.notice === undefined ? sizeNotice : `${value.notice} ${sizeNotice}`;
        if (frameNotice !== undefined)
            value.notice = value.notice === undefined ? frameNotice : `${value.notice} ${frameNotice}`;
        const svgFallback = svgRequested && !deliveredSvg
            ? `Note for the user: an SVG was requested, but the provider returned a ${generated.mediaType.replace('image/', '').toUpperCase()} raster image; the result is a bitmap, not a vector document.`
            : undefined;
        if (svgFallback !== undefined)
            value.notice = value.notice === undefined ? svgFallback : `${value.notice} ${svgFallback}`;
        return active.provider === 'openai-compat' ? { ...value, channel: resolveOpenAICompatChannel(requestConfig, args.channel).id } : value;
    };
    ctx.tools.register(defineTool({
        name: 'generate_image',
        description: 'Generate a new image (use edit_image to change an existing one). Write a complete visual prompt: subject, composition, style, lighting, and any exact text to render. The image is attached to the conversation automatically; do not call read, glob, or other tools to find it.',
        parameters: {
            prompt: { type: 'string', required: true, description: 'Complete description of the image.' },
            ...imageOptionParameters,
            ...gifToolParameters,
        },
        output: imageOutput('Generated'),
        async execute(args, exec) {
            return generateSingle(args, exec);
        },
        presentResult: (_args, result) => imagePresentation(result),
    }));
    ctx.tools.register(defineTool({
        name: 'generate_images',
        description: 'Generate 1-10 images sequentially, one per prompt, for batches, variations, or sets (a single image: generate_image). Options match generate_image and apply to every item; a failed item is listed in failures without stopping the rest.',
        parameters: {
            prompts: { type: 'array', items: { type: 'string' }, required: true, description: 'Ordered complete prompts, 1-10.' },
            ...imageOptionParameters,
            ...gifToolParameters,
        },
        output: {
            schema: {
                type: 'object', additionalProperties: false, properties: {
                    images: { type: 'array', items: { type: 'object', additionalProperties: false, properties: {
                                attachment: { type: 'object', additionalProperties: false, properties: {
                                        attachmentId: { type: 'string', required: true }, mediaType: { type: 'string', required: true }, bytes: { type: 'integer', required: true }, width: { type: 'integer', required: true }, height: { type: 'integer', required: true }, name: { type: 'string' }, originalDimensions: { type: 'object', additionalProperties: false, properties: { width: { type: 'integer', required: true }, height: { type: 'integer', required: true } } },
                                    } },
                                svg: { type: 'string' }, svgBytes: { type: 'integer' },
                                provider: { type: 'string', required: true }, channel: { type: 'string' }, model: { type: 'string', required: true }, output: { type: 'string', required: true }, savedTo: { type: 'string' }, saveError: { type: 'string' }, seed: { type: 'integer' }, animation: animationSchema, original: originalSchema, notice: { type: 'string' }, prompt: { type: 'string', required: true },
                            } } },
                    failures: { type: 'array', items: { type: 'object', additionalProperties: false, properties: {
                                index: { type: 'integer', required: true }, prompt: { type: 'string', required: true }, error: { type: 'string', required: true },
                            } } },
                },
            },
            // The schema-derived value type spells attachmentId as a plain string,
            // so the renderer takes the result structurally rather than nominally.
            render: (args, raw) => {
                const value = raw;
                return [
                    {
                        type: 'text',
                        text: `Generated ${String(value.images.length)} of ${String(value.images.length + value.failures.length)} images.\n${value.failures.map(failure => `${failure.prompt.slice(0, 80)} — failed: ${failure.error}`).join('\n')}`,
                    },
                    // Batch arguments apply to every item, so each item's summary can
                    // compare the GIF it asked for with what came back.
                    ...value.images.flatMap(image => imageOutput('Generated').render(args, image).map((block, index) => index === 0 && block.type === 'text' ? { type: 'text', text: `${block.text}\nImage prompt: ${image.prompt}` } : block)),
                ];
            },
            presentationMeta: (_args, raw) => {
                const value = raw;
                return {
                    kind: 'dsh-image-gen-batch',
                    images: value.images.map(image => imageOutput('Generated').presentationMeta({ prompt: image.prompt }, image)),
                    // Keep original positions without adding raw provider errors to the visible card.
                    ...(value.failures.length ? { failures: value.failures.map(({ index, prompt }) => ({ index, prompt })) } : {}),
                };
            },
        },
        async execute(args, exec) {
            if (args.prompts.length === 0)
                throw new Error('generate_images requires at least one prompt');
            if (args.prompts.length > 10)
                throw new Error(`generate_images accepts at most 10 prompts per call (got ${String(args.prompts.length)}); split larger batches into several calls`);
            const images = [];
            const failures = [];
            for (const [index, prompt] of args.prompts.entries()) {
                if (exec.signal.aborted) {
                    failures.push({ index, prompt, error: 'aborted before this image started' });
                    continue;
                }
                try {
                    const value = await generateSingle({
                        prompt,
                        ...(args.provider !== undefined ? { provider: args.provider } : {}),
                        ...(args.model !== undefined ? { model: args.model } : {}),
                        ...(args.channel !== undefined ? { channel: args.channel } : {}),
                        ...(args.aspect_ratio !== undefined ? { aspect_ratio: args.aspect_ratio } : {}),
                        ...(args.image_size !== undefined ? { image_size: args.image_size } : {}),
                        ...(args.size !== undefined ? { size: args.size } : {}),
                        ...(args.quality !== undefined ? { quality: args.quality } : {}),
                        ...(args.background !== undefined ? { background: args.background } : {}),
                        ...(args.workflow !== undefined ? { workflow: args.workflow } : {}),
                        ...(args.output_format !== undefined ? { output_format: args.output_format } : {}),
                        ...(args.frame_count !== undefined ? { frame_count: args.frame_count } : {}),
                        ...(args.frame_duration_ms !== undefined ? { frame_duration_ms: args.frame_duration_ms } : {}),
                    }, exec);
                    images.push({ ...value, prompt });
                }
                catch (error) {
                    failures.push({ index, prompt, error: error instanceof Error ? error.message : String(error) });
                }
            }
            return { images, failures };
        },
        presentResult: (_args, result) => imagePresentation(result),
    }));
    ctx.tools.register(defineTool({
        name: 'edit_image',
        description: 'Edit, combine, or restyle existing images. Images attached to the latest user message are already readable: call edit_image immediately with prompt only (plus output_format=gif when the user wants an animation); NEVER call read_image, glob, or shell to locate them, and never invent @ paths. They are used in upload order. Otherwise give exactly one selector: source_attachment_id(s) for earlier conversation images (sha256: ids or bare digests), source_path(s) for workspace files the user names, or source=canvas_selection for what the user selected or drew on the workbench canvas. With no selector and no image in the latest message, the newest conversation image is used. To keep a person, character, or object from the references as the same identity, write short hard instructions to reuse that subject and change only scene, clothing, pose, lighting, style, or composition; long appearance descriptions make the model draw a lookalike instead.',
        parameters: {
            prompt: { type: 'string', required: true, description: 'The changes to make; everything else is preserved.' },
            source: { type: 'string', enum: ['conversation', 'canvas_selection'], description: 'Omit or use conversation for chat images. Canvas selection includes originals and a screenshot of other content.' },
            source_attachment_id: { type: 'string', description: 'One earlier conversation image.' },
            source_attachment_ids: { type: 'array', items: { type: 'string' }, description: 'Several conversation images, in order (image 1, image 2, ...).' },
            source_path: { type: 'string', description: 'One workspace image file.' },
            source_paths: { type: 'array', items: { type: 'string' }, description: 'Several workspace image files, in order.' },
            ...imageOptionParameters,
            background: { type: 'string', enum: ['auto', 'opaque', 'transparent'], description: 'OpenAI/compatible: request transparent for a transparent PNG.' },
            workflow: { type: 'string', description: 'ComfyUI workflow name; the source images fill its {{image}} inputs in order.' },
            ...editGifToolParameters,
        },
        output: imageOutput('Edited'),
        async execute(rawArgs, exec) {
            const cleaned = cleanImageToolArgs(rawArgs);
            const providerOverride = providerOverrideOf(cleaned.provider);
            const requestConfig = configForToolCall(current(), providerOverride, cleaned.channel);
            const provider = providerOverride ?? requestConfig.provider ?? 'google';
            const model = cleaned.model ?? effectiveToolModel(requestConfig, provider);
            const active = resolveProvider(withProviderOverrides(requestConfig, providerOverride, model, 'edit'));
            const transport = providerTransport(requestConfig.providerProxies, active.provider);
            // Only Codex edits opt in. Capture explicit frame controls before removing
            // the placeholder fields models also send with ordinary subscription edits.
            const editGif = active.provider === 'chatgpt-sub' && cleaned.output_format === 'gif'
                ? gifRequestFields({ outputFormat: cleaned.output_format, frameCount: cleaned.frame_count, frameDurationMs: cleaned.frame_duration_ms })
                : undefined;
            const args = dropForeignOutputFields(cleaned, active.provider);
            if (!editGif)
                assertGifProvider(args, active.provider);
            // Matching size/ratio pairs normally become a preset. Check the actual
            // frame dimensions before that conversion can hide an invalid size.
            if (editGif && args.size !== undefined)
                validateGifFrameSize(args.size);
            if (args.background !== undefined) {
                if (args.background !== 'auto' && args.background !== 'opaque' && args.background !== 'transparent')
                    throw new Error('background must be "auto", "opaque" or "transparent"');
                if (active.provider !== 'openai' && active.provider !== 'openai-compat')
                    throw new Error('background is only supported with provider=openai or openai-compat');
            }
            const canvasSelection = args.source === 'canvas_selection';
            if (canvasSelection && (args.source_attachment_id !== undefined
                || Array.isArray(args.source_attachment_ids)
                || args.source_path !== undefined
                || Array.isArray(args.source_paths))) {
                throw new Error('edit_image source=canvas_selection cannot be combined with source_attachment_id, source_attachment_ids, source_path, or source_paths; provide exactly one selector');
            }
            const sourceImages = canvasSelection
                ? await resolveCanvasSelectionReferences({
                    mirror: canvasMirror,
                    attachments: ctx.attachments,
                    ...(exec.agent === undefined ? {} : { agent: exec.agent }),
                    maxBytes: ctx.attachments.imageLimits.maxImageBytes,
                    signal: exec.signal,
                })
                : await resolveReferenceImages({
                    ...(exec.agent === undefined ? {} : { agent: exec.agent }),
                    attachments: ctx.attachments,
                    ...(typeof args.source_attachment_id === 'string' ? { sourceAttachmentId: args.source_attachment_id } : {}),
                    ...(Array.isArray(args.source_attachment_ids) ? { sourceAttachmentIds: args.source_attachment_ids } : {}),
                    ...(typeof args.source_path === 'string' ? { sourcePath: args.source_path } : {}),
                    ...(Array.isArray(args.source_paths) ? { sourcePaths: args.source_paths } : {}),
                    maxBytes: ctx.attachments.imageLimits.maxImageBytes,
                    signal: exec.signal,
                });
            if (active.provider === 'comfyui') {
                if (sourceImages.length === 0)
                    throw new Error('edit_image requires a reference image');
                const workflow = selectComfyUIWorkflow(active, args.workflow);
                const slots = comfyUIWorkflowSlots(workflow.json);
                // Checked before uploading, so a mismatch costs no ComfyUI round trip.
                assertImageCount(slots.images, sourceImages.length);
                const frame = comfyUIFrame(workflow.name, slots, args);
                const generated = await editComfyUIImage({
                    baseURL: active.baseURL,
                    transport, workflowJson: workflow.json,
                    prompt: mergeComfyUIPrompt(workflow.presetPrompt, args.prompt),
                    sourceImages: sourceImages.map(image => ({ data: image.data, mediaType: image.mediaType })),
                    timeoutMs: active.timeoutMs,
                    maxBytes: ctx.attachments.imageLimits.maxImageBytes,
                    signal: exec.signal,
                    ...(frame.size === undefined ? {} : { size: frame.size }),
                });
                const value = await saveGenerated(ctx, generated, active.provider, workflow.name, 'API workflow', current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
                return frame.notice === undefined ? value : { ...value, notice: frame.notice };
            }
            if (active.provider === 'chatgpt-sub' || active.provider === 'grok-sub' || active.provider === 'google-sub') {
                if (sourceImages.length === 0)
                    throw new Error('edit_image requires a reference image');
                const subscriptionParams = subscriptionToolParameters(active.provider, { ...(args.size !== undefined ? { size: args.size } : {}), ...(args.aspect_ratio !== undefined ? { aspectRatio: args.aspect_ratio } : {}), ...(args.image_size !== undefined ? { imageSize: args.image_size } : {}) });
                if (editGif) {
                    // Keep the ratio conflict check above, but send the exact frame size when supplied.
                    if (args.size !== undefined)
                        subscriptionParams.size = args.size;
                    else if (subscriptionParams.size !== undefined)
                        validateGifFrameSize(subscriptionParams.size);
                }
                const generated = await generateSubscriptionImage({
                    manager: subscriptionManager,
                    provider: active.provider,
                    prompt: args.prompt,
                    sourceImages,
                    ...(editGif && { editGif }),
                    ...subscriptionParams,
                    maxBytes: ctx.attachments.imageLimits.maxImageBytes,
                    signal: exec.signal,
                });
                return saveGenerated(ctx, generated, active.provider, active.model, 'subscription edit', current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
            }
            const credential = await requireApiKey(ctx, active.provider, 'edit_image', active.provider === 'openai-compat' ? resolveOpenAICompatChannel(requestConfig, args.channel).keyRef : undefined);
            if (active.provider === 'google') {
                const aspectRatio = (args.aspect_ratio ?? active.aspectRatio);
                const imageSize = (args.image_size ?? active.imageSize);
                const generated = await editGoogleImage({ transport, strictImageDownloads: requestConfig.strictImageDownloads === true, apiKey: credential, endpoint: active.endpoint, native: active.native, model: active.model, prompt: args.prompt, sourceImages, aspectRatio, imageSize, maxBytes: ctx.attachments.imageLimits.maxImageBytes, signal: exec.signal });
                return saveGenerated(ctx, generated, active.provider, active.model, `${aspectRatio}, ${imageSize}`, current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
            }
            const size = active.provider === 'dashscope' ? dashScopeChatSize(args, active.imageSize) : args.size ?? active.imageSize;
            if (active.provider === 'openai' || active.provider === 'openai-compat' || active.provider === 'xai' || active.provider === 'zhipu') {
                // Only the per-call parameters select a GIF edit: channel extras are
                // generation-only. As for generation, a GIF without an explicit size
                // leaves the frame size to the provider.
                const gifFields = gifRequestFields({ outputFormat: args.output_format, frameCount: args.frame_count, frameDurationMs: args.frame_duration_ms });
                const gifRequested = gifFields.output_format === 'gif';
                const perCallBackground = args.background !== undefined ? { background: args.background } : undefined;
                const editExtraBody = gifRequested || perCallBackground !== undefined
                    ? { ...(gifRequested ? gifFields : {}), ...(perCallBackground ?? {}) }
                    : undefined;
                const editSize = gifRequested && args.size === undefined ? undefined : size;
                if (active.provider === 'openai' && editSize !== undefined) {
                    if (gifRequested)
                        validateGifFrameSize(editSize);
                    else
                        validateOfficialSize(active.model, editSize);
                }
                const quality = active.provider === 'openai-compat' ? compatRequestQuality(requestConfig, args.quality) : active.provider === 'openai' ? args.quality : undefined;
                if (active.provider === 'openai' && quality !== undefined && !officialQualityOptions(active.model).some(option => option.value === quality))
                    throw new Error('该 OpenAI 模型不支持所选生成质量');
                const xaiExtraBody = active.provider === 'xai' ? xaiToolParameters({ ...(args.aspect_ratio !== undefined ? { aspectRatio: args.aspect_ratio } : {}), ...(args.image_size !== undefined ? { imageSize: args.image_size } : {}), ...(args.size !== undefined ? { size: args.size } : {}) }) : undefined;
                const editRequest = { transport, strictImageDownloads: requestConfig.strictImageDownloads === true, apiKey: credential, baseURL: active.baseURL, model: active.model, prompt: args.prompt, sourceImages, ...(active.provider === 'xai' || editSize === undefined ? {} : { size: editSize }), ...(quality === undefined ? {} : { quality }), maxBytes: ctx.attachments.imageLimits.maxImageBytes, signal: exec.signal, ...(editExtraBody === undefined ? {} : { extraBody: editExtraBody }), ...(active.provider === 'openai-compat' ? { editFormat: active.editFormat, editExtra: active.editExtra, editSizeMode: requestConfig.openaiCompatEditSizeMode ?? 'auto', ...(active.customProtocol !== undefined ? { customProtocol: active.customProtocol } : {}), editResponseFormat: 'auto', onResponseFormatRetry: (status) => { ctx.logger.warn('dsh-image-gen: openai-compatible relay rejected response_format=b64_json (' + String(status) + '); retrying without it'); } } : active.provider === 'xai' ? { editFormat: 'xaiJson', ...(xaiExtraBody === undefined ? {} : { extraBody: xaiExtraBody }) } : {}) };
                // ModelScope edits poll for minutes, so the configured cloud timeout
                // must bound them exactly like generation (#143 review). Other edit
                // formats are single synchronous requests and stay unchanged.
                const generated = active.provider === 'openai-compat' && active.editFormat === 'modelscopeAsync'
                    ? await withGenerationTimeout(cloudTimeoutFor(current().cloudTimeoutMs, true), exec.signal, signal => editOpenAICompatibleImage({ ...editRequest, signal }))
                    : await editOpenAICompatibleImage(editRequest);
                const output = editSize ?? 'auto';
                const value = await saveGenerated(ctx, generated, active.provider, active.model, active.provider === 'xai' ? (xaiExtraBody?.aspect_ratio ?? 'auto') : quality === undefined ? output : `${output}, quality=${quality}`, current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
                return active.provider === 'openai-compat' ? { ...value, channel: resolveOpenAICompatChannel(requestConfig, args.channel).id } : value;
            }
            if (active.provider === 'seedream') {
                let transparentBackgroundDropped = false;
                const generated = await editSeedreamImage({
                    transport, strictImageDownloads: requestConfig.strictImageDownloads === true, apiKey: credential, baseURL: active.baseURL,
                    model: active.model, prompt: args.prompt, sourceImages, size, maxBytes: ctx.attachments.imageLimits.maxImageBytes,
                    signal: exec.signal, arkOptions: active.arkOptions,
                    onTransparentBackgroundDropped: () => {
                        transparentBackgroundDropped = true;
                        ctx.logger.warn('dsh-image-gen: Seedream rejected the transparent background for these reference images; retrying with an opaque background');
                    },
                });
                const requestedMediaType = active.arkOptions.outputFormat === 'png' ? 'image/png' : undefined;
                const value = await saveGenerated(ctx, generated, active.provider, active.model, size, current(), exec, knownWorkspaceRoots, requestedMediaType, args.prompt, deliverables.note);
                if (transparentBackgroundDropped) {
                    const notice = 'Note for the user: Seedream rejected a transparent background for these reference images, so the result has an opaque background.';
                    value.notice = value.notice === undefined ? notice : `${value.notice} ${notice}`;
                }
                return value;
            }
            const generated = await editDashScopeImage({ transport, strictImageDownloads: requestConfig.strictImageDownloads === true, apiKey: credential, endpoint: active.endpoint, model: active.model, prompt: args.prompt, sourceImages, size, maxBytes: ctx.attachments.imageLimits.maxImageBytes, signal: exec.signal });
            return saveGenerated(ctx, generated, active.provider, active.model, size, current(), exec, knownWorkspaceRoots, undefined, args.prompt, deliverables.note);
        },
        presentResult: (_args, result) => imagePresentation(result),
    }));
    ctx.tools.register(defineTool({
        name: 'decompose_image_layers',
        description: 'Split a single PNG or JPEG into a background and individually editable transparent PNG layers with Seedream. Saves every layer plus a JSON manifest of names, stacking order and positions in the current workspace. Use when the user asks for separate layers. Without an explicit source, use the image in the conversation.',
        parameters: {
            source_attachment_id: { type: 'string', description: 'Conversation image to split. Use one source selector.' },
            source_path: { type: 'string', description: 'Path to an image inside the current workspace.' },
            prompt: { type: 'string', description: 'Optional instructions describing which parts to separate.' },
            model: { type: 'string', description: 'Optional Seedream 5.0 pro, 5.0 flash or 5.5 model ID. Defaults to the configured Seedream model.' },
            size: { type: 'string', enum: ['auto', '1K', '1.5K', '2K'], description: 'Output size. Defaults to auto.' },
            max_images: { type: 'integer', description: 'Seedream 5.5 only. Maximum number of images including the background (2–100).' },
        },
        output: {
            schema: { type: 'object', additionalProperties: false, properties: {
                    directory: { type: 'string', required: true },
                    manifest: { type: 'string', required: true },
                    imageCount: { type: 'integer', required: true },
                    missingCount: { type: 'integer', required: true },
                } },
            render: (_args, value) => [{ type: 'text',
                    text: `已保存 ${value.imageCount} 张 PNG 到 ${value.directory}。图层顺序和坐标见 ${value.manifest}。`
                        + (value.missingCount > 0 ? `另有 ${value.missingCount} 张未能保存，清单的 missing 里记下了原因和 24 小时内有效的下载链接。` : '') }],
        },
        async execute(rawArgs, exec) {
            const args = cleanImageToolArgs(rawArgs);
            const workspaceRoot = exec.agent?.session.header.cwd;
            if (!workspaceRoot)
                throw new Error('请先打开工作区以保存拆分后的图层。');
            const config = current();
            const model = args.model ?? effectiveToolModel(config, 'seedream');
            const active = resolveProvider(withProviderOverrides(config, 'seedream', model));
            if (active.provider !== 'seedream')
                throw new Error('Seedream configuration unavailable');
            const apiKey = await requireApiKey(ctx, 'seedream', 'decompose_image_layers');
            const maxBytes = ctx.attachments.imageLimits.maxImageBytes;
            const references = await resolveReferenceImages({
                ...(exec.agent ? { agent: exec.agent } : {}), attachments: ctx.attachments, maxBytes, signal: exec.signal,
                ...(args.source_attachment_id ? { sourceAttachmentId: args.source_attachment_id } : {}),
                ...(args.source_path ? { sourcePath: args.source_path } : {}),
            });
            if (references.length !== 1 || !references[0])
                throw new Error('图层拆分每次只接受一张图片，请指定要拆分的参考图。');
            // One call returns up to 100 images, so it gets the long (GIF) budget; the
            // downloads that follow are timed per file, never against this budget.
            return decomposeSeedreamLayers({
                source: references[0], model: active.model, baseURL: active.baseURL, apiKey, transport: providerTransport(config.providerProxies, 'seedream'),
                prompt: args.prompt, size: args.size, maxImages: args.max_images, watermark: active.arkOptions.watermark ?? true,
                requestTimeoutMs: cloudTimeoutFor(config.cloudTimeoutMs, true),
                workspaceRoot, folder: mediaFolder(config.workspaceFolder, 'images'), maxBytes, signal: exec.signal,
                strictImageDownloads: config.strictImageDownloads === true,
            });
        },
    }));
    ctx.tools.register(defineTool({
        name: 'find_inspiration',
        description: 'Search the bundled inspiration libraries for ready-made image prompts: the handdraw-style cookbook (styles 风格, layouts 排版, theme colors 单色) plus the awesome-gpt-image-2 example set. Use before generate_image whenever the user wants a specific art style, layout template, or theme color, mentions a numbered style like 风格 #123, or asks for reference or example prompts. Each hit carries a full prompt reusable with generate_image; handdraw style prompts contain a 主题 placeholder to replace with the user\'s topic, and may be combined with a layout and a theme-color prompt.',
        parameters: {
            query: { type: 'string', description: 'Keyword matched against titles, prompts, categories, and style/scene tags; Chinese or English. Omit to sample what a library offers.' },
            category: { type: 'string', description: 'Optional exact category filter, for example "风格 · D 日本作者 / 当代插画体系", "排版 · 信息图", or "单色 · 中性色系".' },
            source: { type: 'string', enum: ['all', 'handraw-style', 'awesome-gpt-image-2'], description: 'Optional single library to search; omit (or use all) to search both.' },
            limit: { type: 'integer', description: 'Optional maximum number of hits to return, 1-20 (default 8).' },
        },
        output: {
            schema: {
                type: 'object', additionalProperties: false, properties: {
                    total: { type: 'integer', required: true },
                    hits: { type: 'array', items: { type: 'object', additionalProperties: false, properties: {
                                sourceId: { type: 'string', required: true },
                                id: { type: 'string', required: true },
                                title: { type: 'string', required: true },
                                category: { type: 'string', required: true },
                                prompt: { type: 'string', required: true },
                            } } },
                },
            },
            render: (_args, value) => [{
                    type: 'text',
                    text: `${String(value.hits.length)} of ${String(value.total)} matching inspiration cases.\n\n${value.hits.map(hit => `[${hit.sourceId} · ${hit.category}] ${hit.title}\n${hit.prompt}`).join('\n\n')}`,
                }],
        },
        async execute(rawArgs) {
            const args = cleanImageToolArgs(rawArgs);
            if (args.source === 'all')
                delete args.source;
            const { total, hits } = searchInspirationCases(BUNDLED_INSPIRATION_CATALOG, {
                query: args.query ?? '',
                sourceId: args.source,
                category: args.category,
                limit: args.limit,
            });
            return { total, hits: hits.map(({ sourceId, id, title, category, prompt }) => ({ sourceId, id, title, category, prompt })) };
        },
    }));
}
function imageOutput(verb) {
    return {
        schema: {
            type: 'object', additionalProperties: false, properties: {
                attachment: { type: 'object', additionalProperties: false, properties: {
                        attachmentId: { type: 'string', required: true }, mediaType: { type: 'string', required: true }, bytes: { type: 'integer', required: true }, width: { type: 'integer', required: true }, height: { type: 'integer', required: true }, name: { type: 'string' }, originalDimensions: { type: 'object', additionalProperties: false, properties: { width: { type: 'integer', required: true }, height: { type: 'integer', required: true } } },
                    } },
                svg: { type: 'string' }, svgBytes: { type: 'integer' },
                provider: { type: 'string', required: true }, channel: { type: 'string' }, model: { type: 'string', required: true }, output: { type: 'string', required: true }, savedTo: { type: 'string' }, saveError: { type: 'string' }, seed: { type: 'integer' }, animation: animationSchema, original: originalSchema, notice: { type: 'string' },
            },
        },
        render: (args, value) => {
            if (value.svg !== undefined)
                return svgRender(verb, value);
            const saved = typeof value.savedTo === 'string' ? ` It was also saved to the workspace as ${value.savedTo}.` : typeof value.saveError === 'string' ? ` Saving it to the workspace failed: ${value.saveError}.` : ' It has no local file path.';
            const action = verb === 'Generated' ? 'It is already attached to the conversation.' : 'The edited image is attached to the conversation.';
            // The fixed sentence is a parsing contract for PTC dispatch cards
            // (image-result-node.ts); GIF facts are appended after it, never inside.
            return [
                { type: 'text', text: `${verb} one image with ${value.provider}/${value.model} (${value.output}). Attachment ID: ${String(value.attachment?.attachmentId)}. ${action}${saved} Respond to the user without reading or searching for the image.${animationNotes(args, value)}${cardNote(value)}${originalNote(value)}${value.notice === undefined ? '' : ` ${value.notice}`}` },
                ...(value.attachment === undefined ? [] : [{ type: 'image', attachment: value.attachment }]),
            ];
        },
        presentationMeta: (args, value) => ({
            kind: value.attachment === undefined ? 'dsh-image-gen-svg' : 'dsh-image-gen',
            ...(value.attachment === undefined ? {} : { attachment: attachmentMeta(value.attachment) }),
            // The card renders a vector result from its markup, since no attachment exists.
            ...(value.svg === undefined ? {} : { svg: value.svg }),
            provider: value.provider, model: value.model, output: value.output,
            ...(value.channel === undefined ? {} : { channel: value.channel }),
            ...(verb === 'Edited' ? { operation: 'edit' } : {}),
            ...(typeof value.savedTo === 'string' ? { savedTo: value.savedTo } : {}),
            ...(typeof value.seed === 'number' ? { seed: value.seed } : {}),
            ...(value.original === undefined ? {} : { original: { key: value.original.key, bytes: value.original.bytes, mediaType: value.original.mediaType } }),
            prompt: args.prompt,
        }),
    };
}
/**
 * Rendered text for a vector result. The result card has no image to show
 * (DSH attachments are raster-only), so the markup itself rides along: the
 * model can quote it, write it to a file, or point at the saved path.
 */
function svgRender(verb, value) {
    const saved = typeof value.savedTo === 'string' ? ` The .svg file is saved at ${value.savedTo}.` : typeof value.saveError === 'string' ? ` Saving the .svg file failed: ${value.saveError}.` : '';
    const head = `${verb} one SVG document with ${value.provider}/${value.model} (${value.output}).${saved} An SVG is a vector document, so the conversation card renders it directly from this markup instead of a bitmap attachment; the markup is below.${value.notice === undefined ? '' : ` ${value.notice}`}`;
    return [{ type: 'text', text: head }, { type: 'text', text: value.svg ?? '' }];
}
/**
 * What the model needs to know about an animated result: that it is complete
 * (the attached preview may be a still first frame), and whether the provider
 * honoured the GIF parameters it was asked for.
 */
function animationNotes(args, value) {
    const requested = (args ?? {});
    const animation = value.animation;
    if (animation === undefined) {
        // The attachment type is the host's normalised copy, not what the provider sent, so it is not quoted here.
        return requested.output_format === 'gif' ? ' Requested a GIF, but the provider returned a still image (no animation frames); the model or relay may not support GIF output.' : '';
    }
    let notes = ` The image is an animated GIF: ${String(animation.frames)} frames × ${String(animation.frameDurationMs)} ms (${String(animation.durationMs / 1000)}s loop). It is complete; do not regenerate or redraw individual frames unless the user asks.`;
    if (value.attachment?.mediaType !== 'image/gif')
        notes += ' The attached preview shows only its first frame.';
    const mismatches = [];
    if (typeof requested.frame_count === 'number' && requested.frame_count !== animation.frames)
        mismatches.push(`Requested ${String(requested.frame_count)} frames but received ${String(animation.frames)}`);
    // GIF delays are stored in 10 ms ticks and the provider rounds to them, so
    // only a full tick of difference means the parameter was not honoured.
    if (typeof requested.frame_duration_ms === 'number' && Math.abs(requested.frame_duration_ms - animation.frameDurationMs) >= 10)
        mismatches.push(`Requested ${String(requested.frame_duration_ms)} ms per frame but received ${String(animation.frameDurationMs)} ms`);
    if (mismatches.length > 0)
        notes += ` ${mismatches.join('. ')}; the provider may have ignored the GIF parameters.`;
    return notes;
}
/**
 * The result card already shows the image and links its saved file; an embed
 * or a link in the reply shows the same result twice, and a ready-made embed
 * gets copied even when told not to. A GIF the card cannot play (no vault
 * copy, still attachment) is the exception: only an embed of the saved file
 * animates. Inside run_code the program receives the structured value, never
 * this text, so the text only serves direct calls.
 */
function cardNote(value) {
    const animated = value.animation !== undefined;
    if (animated && value.attachment?.mediaType !== 'image/gif' && value.original === undefined) {
        // Forward slashes keep a Windows path intact inside a Markdown link target.
        return typeof value.savedTo === 'string' ? ` To show the animation, embed the saved file in your reply with Markdown: ![animated GIF](<${value.savedTo.replace(/\\/g, '/')}>)` : '';
    }
    const saved = typeof value.savedTo === 'string' ? ' and where it was saved' : '';
    return ` The result card in the conversation already ${animated ? 'plays the animation' : 'shows the image'}${saved}; do not embed the image or link its file in your reply unless the user asks.`;
}
/**
 * A run_code sub-call reaches the client only as this rendered text (no
 * presentationMeta), so the vault reference rides here in a fixed sentence the
 * PTC card parser reads (image-result-node.ts ORIGINAL_NOTE_PATTERN). Without
 * it a GIF made through run_code shows its still first frame only.
 */
function originalNote(value) {
    const original = value.original;
    return original === undefined || original.mediaType !== 'image/gif' ? '' : ` Original animation (for the result card only): vault ${original.key}, ${String(original.bytes)} bytes, ${original.mediaType}.`;
}
/** Frame facts for a GIF result; a single-frame GIF is a still image and gets none. */
function animationOf(generated) {
    if (generated.mediaType !== 'image/gif')
        return undefined;
    const info = readGifInfo(generated.data);
    if (info === undefined || info.frames < 2)
        return undefined;
    return { frames: info.frames, frameDurationMs: gifFrameDurationMs(info.delaysMs), durationMs: info.delaysMs.reduce((sum, delay) => sum + delay, 0) };
}
function attachmentMeta(ref) {
    return {
        attachmentId: String(ref.attachmentId), mediaType: ref.mediaType, bytes: ref.bytes, width: ref.width, height: ref.height,
        ...(ref.name === undefined ? {} : { name: ref.name }),
        ...(ref.originalDimensions === undefined ? {} : { originalDimensions: { width: ref.originalDimensions.width, height: ref.originalDimensions.height } }),
    };
}
async function saveGenerated(ctx, generated, provider, model, output, config, exec, knownRoots, requestedMediaType, prompt, deliverableNote) {
    if (generated.mediaType === 'image/svg+xml') {
        if (generated.data.byteLength > ctx.attachments.imageLimits.maxImageBytes)
            throw new Error('SVG response exceeds the image byte limit');
        return saveGeneratedSvg({ ...generated, mediaType: 'image/svg+xml' }, provider, model, output, config, exec, prompt, deliverableNote);
    }
    const raster = { ...generated, mediaType: generated.mediaType };
    if (!ctx.attachments.imageLimits.mediaTypes.includes(raster.mediaType))
        throw new Error(`This DSH deployment does not accept ${raster.mediaType} generated images`);
    const attachment = await ctx.attachments.saveImage({ data: raster.data, mediaType: raster.mediaType, name: 'generated-image' });
    const animation = animationOf(raster);
    // Kept before the workspace step so a result without a file (or a disabled
    // workspace) still carries animation or explicitly requested original bytes.
    const original = await keepGeneratedOriginal(vaultConfigOf(config), raster, attachment, requestedMediaType, message => { ctx.logger.warn(message); });
    const value = {
        attachment, provider, model, output,
        ...(typeof generated.seed === 'number' ? { seed: generated.seed } : {}),
        ...(animation === undefined ? {} : { animation }),
        ...(original === undefined ? {} : { original }),
    };
    if (config.saveToWorkspace === false)
        return value;
    const workspaceRoot = exec.agent?.session.header.cwd;
    if (workspaceRoot === undefined)
        return value;
    knownRoots?.add(workspaceRoot);
    try {
        value.savedTo = await saveImageToWorkspace({ workspaceRoot, folder: mediaFolder(config.workspaceFolder, 'images'), attachmentId: attachment.attachmentId, mediaType: raster.mediaType, data: raster.data, signal: exec.signal });
    }
    catch (error) {
        exec.signal.throwIfAborted();
        ctx.logger.warn(`dsh-image-gen: failed to save image to workspace: ${error instanceof Error ? error.message : String(error)}`);
        value.saveError = error instanceof Error ? error.message : String(error);
    }
    deliverableNote?.(exec, [value], [prompt]);
    return value;
}
/**
 * Persist a vector result. The attachment layer only stores raster formats, so
 * an SVG travels as markup plus its saved .svg file: the caller can write it
 * out, embed it, or hand the path to the user, and no chat card image exists.
 */
async function saveGeneratedSvg(generated, provider, model, output, config, exec, prompt, deliverableNote) {
    const value = {
        provider, model, output,
        svg: new TextDecoder().decode(generated.data),
        svgBytes: generated.data.byteLength,
        ...(typeof generated.seed === 'number' ? { seed: generated.seed } : {}),
    };
    if (config.saveToWorkspace === false)
        return value;
    const workspaceRoot = exec.agent?.session.header.cwd;
    if (workspaceRoot === undefined)
        return value;
    try {
        // The file name is content-addressed exactly like a raster attachment, so
        // the same drawing always lands on the same .svg path.
        value.savedTo = await saveImageToWorkspace({
            workspaceRoot, folder: mediaFolder(config.workspaceFolder, 'images'),
            attachmentId: `sha256:${createHash('sha256').update(generated.data).digest('hex')}`,
            mediaType: 'image/svg+xml', data: generated.data, signal: exec.signal,
        });
    }
    catch (error) {
        exec.signal.throwIfAborted();
        value.saveError = error instanceof Error ? error.message : String(error);
    }
    deliverableNote?.(exec, [value], [prompt]);
    return value;
}
function imagePresentation(result) {
    const meta = result.meta;
    if (typeof meta === 'object' && meta !== null && !Array.isArray(meta)
        && meta.kind === 'dsh-image-gen-batch' && Array.isArray(meta.images)) {
        const content = meta.images.flatMap(image => {
            const attachment = imageAttachmentFromMeta(image);
            return attachment === undefined ? [] : [{ type: 'image', attachment }];
        });
        return content.length === 0 ? undefined : { card: 'generic', title: 'Generated images', content };
    }
    const attachment = imageAttachmentFromMeta(result.meta);
    return attachment === undefined ? undefined : { card: 'generic', title: 'Generated image', content: [{ type: 'image', attachment }] };
}
/** Monitor the schema-derived settings service supplied by current DSH. */
function installImageSettings(ctx) {
    let service;
    ctx.inject(['settings'], settingsCtx => {
        service = settingsCtx.settings;
        const health = describeSettingsHealth(service, Config);
        if (health.settings === 'live' && !health.liveSchema) {
            ctx.logger.warn('dsh-image-gen: the loaded schema lacks volatile fields required by this DSH settings service. Install @deepseek-ai/schemastery >=3.18.4 <4 in the plugin profile and check which copy the plugin resolves; settings cannot be saved with this schema.');
        }
        return () => { service = undefined; };
    });
    return () => describeSettingsHealth(service, Config);
}
//# sourceMappingURL=index.js.map