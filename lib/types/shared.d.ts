/** Values shared by the Host and browser Bundle faces. */
import type { ImageAttachmentRef, ImageMediaType } from '@deepseek-ai/dsh-attachment';
/** Browser route used by the generated-image card. */
export declare const IMAGE_ROUTE: string;
/** Encode a durable image reference for the cacheable GET form of IMAGE_ROUTE. */
export declare function encodeImageRef(ref: ImageAttachmentRef): string;
/** Decode a GET query value; the caller supplies the reference parser. */
export declare function decodeImageRef(value: string, parse: (input: unknown) => ImageAttachmentRef | undefined): ImageAttachmentRef | undefined;
/** Same-origin GET URL for one attachment; safe to put in an <img src>. */
export declare function imageUrlFor(ref: ImageAttachmentRef): string;
/** Same-origin GET URL for a host-rendered thumbnail of one attachment. */
export declare function thumbUrlFor(ref: ImageAttachmentRef, width?: number): string;
/** Cached mid-size image for the gallery viewer's initial fit-to-window view. */
export declare function previewUrlFor(ref: ImageAttachmentRef): string;
/** Content-addressed vault key: the sha256 of the original bytes, validated on both faces. */
export declare const VAULT_KEY_PATTERN: RegExp;
/** Content-addressed raw copy, served when the attachment layer normalized an import or a generated GIF. */
export declare function vaultUrlFor(key: string, mediaType?: string): string;
/** Browser route that uploads user-picked images as DSH attachments. */
export declare const IMPORT_ROUTE: string;
/** Browser route used for deleting generated images and workspace files. */
export declare const DELETE_ROUTE: string;
/** Same-origin route used by the browser image workbench. */
export declare const STUDIO_ROUTE: string;
export declare const STUDIO_MAX_REFERENCES = 5;
/** Same-origin route for built-in prompt inspiration metadata and images. */
export declare const INSPIRATION_ROUTE: string;
/** Browser route used for saving generated images to workspace on demand. */
export declare const SAVE_WORKSPACE_ROUTE: string;
/** Browser route that streams a ZIP export of the selected gallery images. */
export declare const ZIP_ROUTE: string;
/** Browser route that serves host-rendered gallery thumbnails. */
export declare const THUMB_ROUTE: string;
export declare const PREVIEW_ROUTE: string;
export declare const VAULT_ROUTE: string;
export declare const VIDEO_ROUTE: string;
export declare const VIDEO_STUDIO_ROUTE: string;
export declare const VIDEO_CREDENTIAL_COPY_ROUTE: string;
/** Browser route used to mirror image gallery metadata in the DSH process. */
export declare const GALLERY_ROUTE: string;
export declare const VIDEO_RATIOS: readonly ["16:9", "9:16", "1:1"];
export declare const VIDEO_PROVIDERS: readonly ["openai-compat", "seedream", "dashscope", "kling", "google", "comfyui"];
export type VideoProvider = typeof VIDEO_PROVIDERS[number];
export declare const VIDEO_PROVIDER_NAMES: Record<Exclude<VideoProvider, 'openai-compat'>, string>;
export interface VideoStudioInput {
    /** One image shared by all shots. The provider decides how to use it. */
    reference?: ImageAttachmentRef;
    /** Exact first frame of a single clip, or of every shot that has no slot of its own. */
    firstFrame?: ImageAttachmentRef;
    /** Exact last frame. Only a single clip can end on one. */
    lastFrame?: ImageAttachmentRef;
    /** One first frame per shot, `null` where a shot uses the shared frame or none. */
    shotFrames?: (ImageAttachmentRef | null)[];
    shots?: string[];
    shotSeconds?: number[];
    workspaceId?: string;
    provider?: VideoProvider;
    channel?: string;
    prompt: string;
    size: string;
    seconds?: string;
}
export interface VideoStudioTask extends VideoStudioInput {
    planId?: string;
    shot_count?: number;
    finished_shots?: number;
    clips?: VideoAsset[];
    task_id: string;
    createdAt: number;
    model: string;
    elapsed_seconds: number;
    status: 'submitting' | 'processing' | 'downloading' | 'completed' | 'failed' | 'timeout';
    progress?: number;
    downloadedBytes?: number;
    asset?: VideoAsset;
    error?: string;
    /** The provider accepted work that can be finished without a new paid request. */
    resumable?: boolean;
    warnings: string[];
}
export interface VideoStudioState {
    defaultSource?: string;
    channels: {
        id: string;
        provider: VideoProvider;
        channel?: string;
        label: string;
        model: string;
        configured: boolean;
        capabilities?: {
            frames: 'none' | 'first' | 'first-last';
            reference: boolean;
        };
    }[];
    tasks: VideoStudioTask[];
    history: VideoHistoryAsset[];
    /** All process-persisted video metadata used to restore the browser gallery. */
    gallery?: VideoHistoryAsset[];
}
/** Persist the final cut's order independently of each shot's original generation task. */
export interface VideoHistoryAsset extends VideoAsset {
    reference?: ImageAttachmentRef;
    clipIds?: string[];
    /** Films use a short title for display. Keep the full, editable prompt separately. */
    storyboard?: {
        prompt: string;
        shots: string[];
        shotSeconds: number[];
    };
}
/** Provider-specific errors can arrive as text even on a successful HTTP response. */
export declare function videoQuotaExhausted(message: string): boolean;
export interface VideoAsset {
    filmId?: string;
    shotIndex?: number;
    shotCount?: number;
    workspaceId?: string;
    /** Generation metadata used when a finished video is reopened in Studio. */
    provider?: VideoProvider;
    channel?: string;
    size?: string;
    requestedSeconds?: string;
    id: string;
    model: string;
    prompt: string;
    createdAt: number;
    width: number;
    height: number;
    seconds: number;
    bytes: number;
    warnings: string[];
}
export declare function videoUrl(id: string): string;
export declare const VAULT_REFS_ROUTE: string;
export declare const VAULT_DELETE_ROUTE: string;
export declare const ZIP_PROGRESS_ROUTE: string;
export declare const ZIP_CANCEL_ROUTE: string;
export declare const STORAGE_STATS_ROUTE: string;
/** Browser route the settings card probes provider connectivity through. */
export declare const TEST_CONNECTION_ROUTE: string;
/** Non-secret settings capability probe, available even when the host cannot serve a form. */
export declare const SETTINGS_HEALTH_ROUTE: string;
export interface SettingsHealth {
    settings: 'unavailable' | 'legacy' | 'live';
    liveSchema: boolean;
}
/** Browser route the workbench infinite canvas pushes live state through. */
export declare const CANVAS_STATE_ROUTE: string;
/** Browser route the workbench infinite canvas long-polls for host-initiated mutations and posts ACKs. */
export declare const CANVAS_MUTATIONS_ROUTE: string;
/** Upload a selected canvas original to the host attachment store. */
export declare const CANVAS_ASSET_ROUTE: string;
export declare const SUBSCRIPTION_LOGIN_ROUTE: string;
export declare const SUBSCRIPTION_STATUS_ROUTE: string;
/** Semantic role carried on workflow edges between canvas nodes. */
export declare const CANVAS_EDGE_ROLES: readonly ["first", "last", "reference", "style", "tail", "derive"];
export type CanvasEdgeRole = typeof CANVAS_EDGE_ROLES[number];
/** Supported visual accent colors for in-canvas workspace sections. */
export declare const CANVAS_SECTION_COLORS: readonly ["slate", "blue", "violet", "amber", "emerald"];
export type CanvasSectionColor = typeof CANVAS_SECTION_COLORS[number];
/** Coarse model-facing kind of one shape on the workbench infinite canvas. */
export type CanvasNodeKind = 'image' | 'video' | 'prompt' | 'section' | 'draw' | 'text' | 'note' | 'geo' | 'arrow' | 'frame' | 'other';
/** Every accepted canvas node kind, for validating untrusted pushes. */
export declare const CANVAS_NODE_KINDS: readonly CanvasNodeKind[];
/**
 * Cap on the selection identity list: the client trims `selection.items` to
 * this size and the canvas-state route rejects pushes carrying more, so the
 * two ends can never drift apart.
 */
export declare const CANVAS_MAX_SELECTION_ITEMS = 16;
/**
 * Cap on the node inventory: the client trims `nodes` to this size and the
 * canvas-state route rejects pushes carrying more, so the two ends can never
 * drift apart. Sized to keep the model-facing digest compact.
 */
export declare const CANVAS_MAX_NODES = 48;
/** Cap on the workflow edge inventory reported alongside canvas nodes. */
export declare const CANVAS_MAX_EDGES = 128;
/** Cap on the number of operations inside one Agent mutation batch. */
export declare const CANVAS_MAX_MUTATION_OPS = 40;
/** Cap on prompt/text length accepted inside one Agent canvas mutation op. */
export declare const CANVAS_MAX_MUTATION_PROMPT_CHARS = 2000;
/** Cap on optional review reason attached to one Agent `update_node` op. */
export declare const CANVAS_MAX_REVIEW_NOTE_CHARS = 240;
/** Cap on React Flow node/edge ID length accepted across canvas routes. */
export declare const CANVAS_MAX_NODE_ID_CHARS = 128;
/** Same shared-cap contract as CANVAS_MAX_NODES, for the selection kind list. */
export declare const CANVAS_MAX_SELECTION_KINDS = 8;
/**
 * Cap on the generation prompt copied onto canvas image shapes and into the
 * model-facing summaries. The landing path truncates to this and the
 * canvas-state route rejects longer values, so the two ends can never drift.
 * The gallery keeps the full prompt; this is only the canvas-side digest view.
 */
export declare const CANVAS_MAX_PROMPT_CHARS = 120;
/** One shape on the workbench infinite canvas, summarized for the model. */
export interface CanvasNodeSummary {
    /** React Flow node ID, enabling targeted incremental edits and edge references. */
    id?: string;
    kind: CanvasNodeKind;
    /** Gallery id when the shape is a generated image landed from the bus. */
    galleryId?: string;
    /** Conversation attachment id for generated images; edit_image can target it directly. */
    attachmentId?: string;
    /** Complete host reference; remains usable after switching conversations. */
    attachment?: ImageAttachmentRef;
    /** Human-facing label: image name, geo variant, or similar. */
    name?: string;
    width?: number;
    height?: number;
    /** Short text preview for text-bearing shapes. */
    text?: string;
    /**
     * Truncated generation prompt for landed generated images: the model can
     * reproduce or precisely vary a canvas image instead of guessing from pixels.
     */
    prompt?: string;
    /** Provider id (e.g. "google") the landed image was generated with. */
    provider?: string;
    /** Model (or ComfyUI workflow label) the landed image was generated with. */
    model?: string;
    /** Current workflow status (video: idle/submitting/.../completed; image: draft/ready/generating/error). */
    status?: string;
    /** True when an upstream edit made a completed video node out of date. */
    stale?: boolean;
    /** Aspect ratio string such as "16:9". */
    ratio?: string;
    /** Planned duration in seconds for video shot nodes. */
    seconds?: string;
    /** Whether an image node has media or a prompt/character card has a bound reference image. */
    hasImage?: boolean;
    /** Enclosing workspace section node ID when this shape belongs to a section. */
    sectionId?: string;
}
/** One workflow edge connecting two canvas nodes. */
export interface CanvasEdgeSummary {
    id: string;
    source: string;
    target: string;
    role?: CanvasEdgeRole;
}
/** What is currently selected on the canvas. */
export interface CanvasSelectionSummary {
    count: number;
    kinds: readonly CanvasNodeKind[];
    /**
     * Capped identity list of the selected shapes, using the same summary shape
     * as canvas nodes: the model learns WHICH images or strokes are selected
     * (name, attachment id, dimensions), not just how many. Without this, two
     * selections of the same size and kind are indistinguishable.
     */
    items?: readonly CanvasNodeSummary[];
}
/**
 * One live state push from a browser canvas instance.
 * The browser owns the canvas; the host keeps only this compact mirror, so
 * the conversation agent can reason about (and look at) what the user sees.
 */
export interface CanvasStatePush {
    /** Mounted canvas editor id; distinguishes simultaneously mounted canvases. */
    clientInstance: string;
    /** Active workspace ID associated with the canvas bucket, if known. */
    workspaceId?: string;
    /** False on the final push right before a canvas unmounts. */
    connected: boolean;
    /** Total shape count on the current page (the node list may be capped). */
    nodeCount: number;
    /** Capped shape inventory, capped client-side before transport. */
    nodes?: readonly CanvasNodeSummary[];
    /** Total workflow edge count on the current canvas. */
    edgeCount?: number;
    /** Capped workflow edge inventory for DAG topology reasoning. */
    edges?: readonly CanvasEdgeSummary[];
    selection?: CanvasSelectionSummary;
    /**
     * PNG data-URL screenshot of the current selection, pushed whenever a
     * selection settles. It shows the selection as it looks on the canvas —
     * including annotations drawn over generated images — so the model sees the
     * live canvas state, not just the original conversation attachment.
     */
    selectionImage?: string;
    /** Changes whenever the selection or its contents change. */
    selectionRevision?: string;
    selectionStatus?: 'preparing' | 'ready' | 'error';
    selectionError?: string;
    /** Monotonic per mounted editor, including its final disconnect. */
    sequence?: number;
    updatedAt: number;
}
/**
 * Pure graph mutation operations pushed from Host Agent tools to the browser canvas.
 * Deliberately excludes any generation/billing triggers or full-canvas clear actions.
 */
export type CanvasMutationOp = {
    op: 'add_node';
    id: string;
    nodeType: 'prompt' | 'image' | 'video' | 'note' | 'section';
    title?: string;
    prompt?: string;
    text?: string;
    ratio?: string;
    seconds?: string;
    attachment?: ImageAttachmentRef;
    bgColor?: string;
    sectionId?: string;
    color?: CanvasSectionColor;
} | {
    op: 'update_node';
    nodeId: string;
    title?: string;
    prompt?: string;
    text?: string;
    ratio?: string;
    seconds?: string;
    sectionId?: string | null;
    color?: CanvasSectionColor;
    reviewNote?: string;
} | {
    op: 'connect';
    sourceId: string;
    targetId: string;
    role?: 'first' | 'last' | 'reference' | 'style';
} | {
    op: 'disconnect';
    edgeId?: string;
    sourceId?: string;
    targetId?: string;
} | {
    op: 'remove_nodes';
    nodeIds: readonly string[];
    allowDeleteMedia?: boolean;
} | {
    op: 'auto_layout';
    sectionId?: string;
} | {
    op: 'focus_nodes';
    nodeIds?: readonly string[];
    selectIds?: readonly string[];
};
/** One ordered batch of graph mutations queued for a connected canvas instance. */
export interface CanvasMutationBatch {
    mutationId: string;
    seq: number;
    createdAt: number;
    summary?: string;
    ops: readonly CanvasMutationOp[];
}
/** Diagnostic entry reported when one op in a mutation batch is safely skipped. */
export interface CanvasMutationSkippedOp {
    index: number;
    op: CanvasMutationOp['op'];
    reason: string;
}
/** Browser acknowledgement posted back after applying a mutation batch. */
export interface CanvasMutationAck {
    clientInstance: string;
    mutationId: string;
    ok: boolean;
    appliedNodeIds: readonly string[];
    appliedEdgeIds: readonly string[];
    removedNodeIds?: readonly string[];
    skippedOps?: readonly CanvasMutationSkippedOp[];
    error?: string;
}
/** Namespace persisted through DSH Settings. */
export declare const IMAGE_GENERATION_NAMESPACE = "image-generation";
/**
 * Loader entry id of this plugin's composition entry (see cordis.patch.yml).
 * DSH 0.1.7 serves a plugin's settings under its entry id as the namespace,
 * so browser-side reads/writes bind `configForms` to this id.
 */
export declare const IMAGE_GENERATION_ENTRY_ID = "image-gen";
/** Supported providers. */
export declare const IMAGE_PROVIDERS: readonly ["google", "openai", "openai-compat", "seedream", "dashscope", "xai", "zhipu", "comfyui", "chatgpt-sub", "grok-sub", "google-sub"];
export type ImageProvider = typeof IMAGE_PROVIDERS[number];
/**
 * Providers that generate through a logged-in subscription account instead
 * of an API key. They use no credential reference and never join the
 * cloud/BYOK sets.
 */
export declare const SUBSCRIPTION_PROVIDERS: readonly ["chatgpt-sub", "grok-sub", "google-sub"];
export type SubscriptionProvider = typeof SUBSCRIPTION_PROVIDERS[number];
/** True when the provider generates through a logged-in subscription account. */
export declare function isSubscriptionProvider(provider: string): provider is SubscriptionProvider;
/** Providers supported by the first browser workbench release. */
export declare const CLOUD_IMAGE_PROVIDERS: readonly ["google", "openai", "openai-compat", "seedream", "dashscope", "xai", "zhipu"];
export type CloudImageProvider = typeof CLOUD_IMAGE_PROVIDERS[number];
/** API-key providers with their own model fields, excluding the relay row. */
export type OfficialImageProvider = Exclude<CloudImageProvider, 'openai-compat'>;
/** True for an API-key provider with its own model fields. */
export declare function isOfficialImageProvider(provider: string): provider is OfficialImageProvider;
/** Normalize the relay model list while keeping the legacy default model selectable. */
export declare function resolveOpenAICompatModels(config: {
    openaiCompatModel?: string;
    openaiCompatModels?: readonly string[];
}): string[];
/** Normalize explicit removals, dropping ids that are currently selectable. */
export declare function resolveModelExclusions(excluded: readonly string[] | undefined, selectable: readonly string[] | undefined): string[];
export interface ResolvedModelSelection {
    model: string;
    models: string[];
    excluded: string[];
}
/** Resolve the saved default, allowed list, and exclusions of a relay channel. */
export declare function resolveCompatModelSelection(model: string | undefined, models: readonly string[] | undefined, excluded: readonly string[] | undefined): ResolvedModelSelection;
import { type CustomImageProtocol } from './custom-image-protocol.js';
export { validateCustomImageProtocol, type CustomImageProtocol } from './custom-image-protocol.js';
export declare const CUSTOM_CHANNEL_LIVE_TEST_ROUTE = "/api/image-gen/custom-channel/live-test";
export declare const DEFAULT_OPENAI_COMPAT_CHANNEL_ID = "default";
export interface OpenAICompatChannel {
    id: string;
    label: string;
    keyRef: string;
    baseURL: string;
    model: string;
    models?: string[];
    /** Models the user removed from the selectable list; discovery must not add them back. */
    excludedModels?: string[];
    editModel?: string;
    videoModel?: string;
    videoExtraBody?: Record<string, unknown>;
    supportsGif?: boolean;
    quality?: string;
    qualityOptions?: string[];
    extraBody?: Record<string, unknown>;
    editSizeMode?: 'auto' | 'selected';
    /** `modelscopeAsync` also switches generation to the async task flow (#140). */
    editFormat?: 'multipart' | 'jsonImageUrlArray' | 'formReferenceImages' | 'siliconflowJson' | 'modelscopeAsync' | 'openrouterJson';
    editExtra?: Record<string, unknown>;
    sizes?: Record<string, Record<string, string>>;
    customProtocol?: CustomImageProtocol;
}
export interface OpenAICompatChannelSource {
    openaiCompatLabel?: string;
    openaiCompatBaseURL?: string;
    openaiCompatModel?: string;
    openaiCompatModels?: readonly string[];
    /** Legacy default channel models the user removed; discovery must not add them back. */
    openaiCompatExcludedModels?: readonly string[];
    openaiCompatSupportsGif?: boolean;
    openaiCompatEditModel?: string;
    openaiCompatVideoModel?: string;
    openaiCompatVideoExtraBody?: Record<string, unknown>;
    openaiCompatQuality?: string;
    openaiCompatQualityOptions?: readonly string[];
    openaiCompatExtraBody?: Record<string, unknown>;
    openaiCompatEditSizeMode?: 'auto' | 'selected';
    openaiCompatEditFormat?: 'multipart' | 'jsonImageUrlArray' | 'formReferenceImages' | 'siliconflowJson' | 'modelscopeAsync' | 'openrouterJson';
    openaiCompatEditExtra?: Record<string, unknown>;
    openaiCompatSizes?: Record<string, Record<string, string>>;
    openaiCompatCustomProtocol?: CustomImageProtocol;
    openaiCompatChannels?: readonly OpenAICompatChannel[];
    openaiCompatActiveChannel?: string;
}
export declare function openAICompatKeyRef(channelId: string): string;
/** The legacy flat fields remain the first channel; additional entries are fully independent. */
export declare function resolveOpenAICompatChannels(source: OpenAICompatChannelSource): OpenAICompatChannel[];
export declare function resolveOpenAICompatChannel(source: OpenAICompatChannelSource, channelId?: string): OpenAICompatChannel;
/**
 * Providers the browser workbench can drive: the BYOK cloud set, the
 * logged-in subscription channels, and ComfyUI, whose "models" are the
 * imported named workflows (see `StudioProviderProfile.workflows`).
 */
export declare const STUDIO_PROVIDERS: readonly ["google", "openai", "openai-compat", "seedream", "dashscope", "xai", "zhipu", "chatgpt-sub", "grok-sub", "google-sub", "comfyui"];
export type StudioProvider = CloudImageProvider | SubscriptionProvider | 'comfyui';
export declare function studioTargetKey(provider: StudioProvider, channel?: string): string;
/** True when the provider is selectable in the browser workbench. */
export declare function isStudioProvider(provider: string): provider is StudioProvider;
/** Default timeout for API-key cloud generation in the browser workbench. */
export declare const DEFAULT_CLOUD_TIMEOUT_MS = 150000;
/** Timeout for one subscription image call, shared by the tool path and the
 * studio route so neither drifts from the other. */
export declare const SUBSCRIPTION_TIMEOUT_MS = 300000;
/** OpenAI Images GIF output contract: frame count, per-frame delay, and the
 * longest edge of the sheet all frames are tiled into. */
export declare const GIF_FRAME_COUNT_MIN = 2;
export declare const GIF_FRAME_COUNT_MAX = 16;
export declare const GIF_FRAME_DURATION_MS_MIN = 20;
export declare const GIF_FRAME_DURATION_MS_MAX = 2000;
export declare const GIF_SHEET_MAX_EDGE = 3840;
/** A GIF draws every frame in one image call, so it runs longer than a still; the host's HTTP client gives up on response headers after 300 s anyway. */
export declare const DEFAULT_GIF_TIMEOUT_MS = 300000;
/** The cloud timeout for a request: a GIF gets the longer GIF default while the cloud timeout is left at its default. */
export declare function cloudTimeoutFor(configuredMs: number | undefined, gif: boolean): number;
/**
 * Credential references resolved through the DSH Credentials service (BYOK).
 * These are POSIX-style reference names, not environment variables: the host
 * layers the process environment and its managed store behind them, so a name
 * like OPENAI_API_KEY is shared with any other plugin resolving the same ref.
 */
export declare const GOOGLE_API_KEY_ENV = "GEMINI_API_KEY";
/** OpenAI Platform credential reference. */
export declare const OPENAI_API_KEY_ENV = "OPENAI_API_KEY";
/**
 * OpenAI-compatible relay credential reference. Deliberately distinct from
 * OPENAI_API_KEY so an official key and a relay key can coexist without
 * overwriting each other.
 */
export declare const OPENAI_COMPAT_API_KEY_ENV = "DSH_IMAGE_GEN_OPENAI_COMPAT_KEY";
/** Volcengine Ark credential reference. */
export declare const SEEDREAM_API_KEY_ENV = "ARK_API_KEY";
/** DashScope credential reference. */
export declare const DASHSCOPE_API_KEY_ENV = "DASHSCOPE_API_KEY";
/** xAI credential reference; matches the official xAI SDK environment name. */
export declare const XAI_API_KEY_ENV = "XAI_API_KEY";
/** Zhipu credential reference; matches the official Zhipu SDK environment name. */
export declare const ZHIPU_API_KEY_ENV = "ZHIPUAI_API_KEY";
export declare const KLING_API_KEY_ENV = "KLING_API_KEY";
/** The credential reference each cloud provider's API key is stored under. */
export declare const CLOUD_CREDENTIAL_REFS: Record<CloudImageProvider, string>;
/** The credential reference storing this provider's API key, when it uses one. */
export declare function cloudCredentialRef(provider: ImageProvider): string | undefined;
/** Locale-neutral provider names for user-facing errors and status lines. */
export declare const PROVIDER_DISPLAY_NAMES: Record<ImageProvider, string>;
/** English provider names for English UI and English messages. */
export declare const PROVIDER_ENGLISH_NAMES: Record<ImageProvider, string>;
export declare const PROVIDER_LOCALIZED_NAMES: Record<'fr' | 'ru', Record<ImageProvider, string>>;
export declare function providerDisplayName(provider: ImageProvider, lang: 'zh' | 'en' | 'fr' | 'ru'): string;
export declare function localizeChannelLabel(label: string, lang: 'zh' | 'en' | 'fr' | 'ru'): string;
/** Display names for the subscription providers, separate from the BYOK table. */
export declare const SUBSCRIPTION_PROVIDER_DISPLAY_NAMES: Record<SubscriptionProvider, string>;
/** One selectable output option exposed by a provider profile. */
export interface StudioOption {
    value: string;
    label: string;
}
export declare const STUDIO_WATERMARK_VALUES: readonly ["default", "off", "on"];
export type StudioWatermark = typeof STUDIO_WATERMARK_VALUES[number];
export interface StudioWatermarkCapability {
    status: 'supported' | 'unknown' | 'unavailable';
    reason?: 'channel-unconfirmed' | 'model-unconfirmed' | 'account-unconfirmed' | 'edit-format' | 'no-api-control';
}
/**
 * What one imported ComfyUI workflow takes from a workbench request: how many
 * reference images fill its {{image}} inputs (0 = text-to-image only) and
 * whether {{width}}/{{height}} let the ratio picker set the frame size.
 */
export interface StudioWorkflowInfo {
    name: string;
    images: number;
    size: boolean;
    /** False when the workflow has no {{seed}} input: it reports no seed and cannot be re-run with one. */
    seed?: boolean;
}
/** Browser-safe provider description. Credentials and endpoints never cross this boundary. */
export interface StudioProviderProfile {
    provider: StudioProvider;
    /** OpenAI-compatible channel id; absent for every other provider. */
    channel?: string;
    label: string;
    model: string;
    /** Separate configured edit model; absent preserves the generation model. */
    editModel?: string;
    supportsGif?: boolean;
    supportsGifEditing?: boolean;
    /** Selectable generation models; absent means the single default model. */
    modelOptions?: StudioOption[];
    configured: boolean;
    /** The separate editing model can be ready even when generation has no selectable default. */
    configuredForEdit?: boolean;
    supportsEditing: boolean;
    ratioOptions: StudioOption[];
    qualityOptions: StudioOption[];
    defaultRatio: string;
    defaultQuality: string;
    /** Independent pixel tiers for OpenAI-shaped APIs, keyed by ratio. */
    resolutionOptions?: Record<string, StudioOption[]>;
    defaultResolution?: string;
    /** Additional quality picker for compatible channels whose legacy quality means resolution. */
    generationQualityOptions?: StudioOption[];
    defaultGenerationQuality?: string;
    /** Generation options retained for clients predating operation-specific capabilities. */
    watermarkOptions?: StudioOption[];
    watermarkCapabilities?: Record<'generate' | 'edit', StudioWatermarkCapability>;
    /** ComfyUI only: the imported workflows offered as "models", with their placeholder slots. */
    workflows?: StudioWorkflowInfo[];
}
/** A model picker/request must use the same operation-specific default. */
export declare function studioModelForMode(profile: StudioProviderProfile, mode: 'generate' | 'edit'): string;
export declare function studioModelOptionsForMode(profile: StudioProviderProfile, mode: 'generate' | 'edit'): StudioOption[];
/** Whether a provider profile can serve the requested operation. */
export declare function studioProfileConfigured(profile: StudioProviderProfile | undefined, mode?: 'generate' | 'edit'): boolean;
/** The ComfyUI workflow a request names, when the profile is a ComfyUI one. */
export declare function studioWorkflow(profile: Pick<StudioProviderProfile, 'workflows'> | undefined, model: string): StudioWorkflowInfo | undefined;
/** Whether a profile can run the given mode at all (a ComfyUI install may only have image-input workflows). */
export declare function studioProfileSupportsMode(profile: StudioProviderProfile, mode: 'generate' | 'edit'): boolean;
export declare function studioWatermarkCapability(profile: StudioProviderProfile | undefined, mode: 'generate' | 'edit'): StudioWatermarkCapability;
/** Lightweight workspace description exposed to the client for scoping. */
export interface StudioWorkspaceInfo {
    workspaceId: string;
    path: string;
    title: string;
    sessionIds: string[];
}
/** Read model and capability state for the workbench without exposing secrets. */
export interface StudioConfigResponse {
    providers: StudioProviderProfile[];
    activeProvider: StudioProvider;
    activeChannel?: string;
    modelDiscoveryPending?: boolean;
    workspaceRoot?: string | undefined;
    workspaces?: StudioWorkspaceInfo[] | undefined;
}
/** A browser-uploaded reference image used for one editing request. */
export interface StudioEncodedReference {
    mediaType: ImageMediaType;
    data: string;
    name?: string;
}
/** A durable image reference selected from the existing gallery. */
export interface StudioAttachmentReference {
    attachment: ImageAttachmentRef;
}
export type StudioReference = StudioEncodedReference | StudioAttachmentReference;
/** Animated output for OpenAI-shaped providers; the frame ranges follow the GIF_FRAME_* constants. */
export interface GifOutputRequest {
    format: 'gif';
    frameCount?: number;
    frameDurationMs?: number;
    /** Single-frame size (`WIDTHxHEIGHT`); absent leaves it to the provider, never to the still-image table. */
    size?: string;
}
/** One browser workbench generation or editing request. */
export interface StudioGenerateRequest {
    mode: 'generate' | 'edit';
    provider: StudioProvider;
    channel?: string;
    model: string;
    prompt: string;
    ratio: string;
    quality: string;
    /** Optional independent resolution; older clients continue using the legacy quality field. */
    resolution?: string;
    generationQuality?: string;
    watermark?: StudioWatermark;
    /** Animated output; absent keeps the still-image request unchanged. */
    output?: GifOutputRequest;
    reference?: StudioReference;
    references?: StudioReference[];
    count?: number | undefined;
    workspaceRoot?: string | undefined;
    /** ComfyUI only: reuse this {{seed}} instead of a random one (re-run a result). */
    seed?: number | undefined;
}
/** One individual generated image item in a workbench batch. */
export interface StudioGeneratedItem {
    gifReturnedStill?: boolean;
    attachment: ImageAttachmentRef;
    output: string;
    savedTo?: string | undefined;
    /** Raw bytes kept in the vault when the attachment layer normalized an animated result. */
    original?: {
        key: string;
        bytes: number;
        mediaType: ImageMediaType;
    } | undefined;
    /** ComfyUI only: the concrete {{seed}} the workflow ran with. */
    seed?: number | undefined;
}
/** One completed workbench request. */
export interface StudioGenerateResponse extends StudioGeneratedItem {
    provider: StudioProvider;
    channel?: string;
    model: string;
    prompt: string;
    createdAt: number;
    elapsedMs: number;
    items?: StudioGeneratedItem[] | undefined;
    requestedCount?: number | undefined;
    failedCount?: number | undefined;
    errors?: Array<{
        index: number;
        message: string;
    }> | undefined;
}
/** Default endpoints and base URLs. */
export declare const DEFAULT_GOOGLE_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
export declare const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
export declare const DEFAULT_SEEDREAM_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";
export declare const DEFAULT_DASHSCOPE_ENDPOINT = "https://dashscope.aliyuncs.com/api/v1";
export declare const DEFAULT_XAI_BASE_URL = "https://api.x.ai/v1";
export declare const DEFAULT_ZHIPU_BASE_URL = "https://open.bigmodel.cn/api/paas/v4";
export declare const DEFAULT_COMFYUI_BASE_URL = "http://127.0.0.1:8188";
export declare const DEFAULT_KLING_BASE_URL = "https://api-beijing.klingai.com";
export declare const DEFAULT_COMFYUI_TIMEOUT_MS = 300000;
export declare const DEFAULT_COMFYUI_WORKFLOW_LABEL = "API workflow";
export declare const MAX_COMFYUI_WORKFLOW_BYTES: number;
/** Content types Ark's Seedream endpoint can return. */
export declare const ARK_OUTPUT_FORMATS: readonly ["png", "jpeg"];
/** Whether Ark stamps an "AI generated" watermark on the result. */
export declare const ARK_BACKGROUND_MODES: readonly ["opaque", "transparent"];
export type ArkOutputFormat = typeof ARK_OUTPUT_FORMATS[number];
export type ArkBackgroundMode = typeof ARK_BACKGROUND_MODES[number];
/**
 * Ark (Seedream) output controls, shared by the generate and edit paths.
 *
 * Every field mirrors an Ark request-body field of the same meaning, and every
 * default below reproduces Ark's own default — so an untouched configuration
 * sends exactly what it sent before these options existed.
 */
export interface ArkOutputOptions {
    /** `output_format`. Ark defaults to `jpeg`; `png` is lossless and keeps an alpha channel. */
    outputFormat?: ArkOutputFormat;
    /** `watermark`. Ark defaults to `true`, which bakes an "AI generated" mark into the image. */
    watermark?: boolean;
    /** `background`. Ark defaults to `opaque`, or `auto` on Seedream 5.5. */
    background?: ArkBackgroundMode;
}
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
export declare function arkOutputBody(options: ArkOutputOptions | undefined, { background, explicitOpaque, outputFormat }?: {
    background?: boolean;
    explicitOpaque?: boolean;
    outputFormat?: boolean;
}): Record<string, unknown>;
/** Whether text-to-image accepts `background: transparent`: Seedream 5.5 only. */
export declare function seedreamGeneratesTransparent(model: string): boolean;
/**
 * Ark documents `output_format` for Seedream 5.x only; Seedream 4.x, 3.x and
 * SeedEdit reject the field. Other names, such as `ep-` inference endpoint
 * IDs, still send it and rely on {@link seedreamRejectsOutputFormat} to retry.
 */
export declare function seedreamSupportsOutputFormat(model: string): boolean;
/**
 * Whether an Ark HTTP 400 body rejects only the `output_format` field. Such a
 * request was refused before generation, so sending it once more without the
 * field cannot charge twice.
 */
export declare function seedreamRejectsOutputFormat(status: number, text: string): boolean;
/** Default model names. */
export declare const DEFAULT_GOOGLE_MODEL = "gemini-3.1-flash-image";
export declare const DEFAULT_OPENAI_MODEL = "gpt-image-2.6-flare";
export declare const DEFAULT_SEEDREAM_MODEL = "doubao-seedream-5-5-261028";
/** Canonical request id for an official model; retired Seedream ids map onward and empty stays empty. */
export declare function canonicalOfficialModelId(provider: OfficialImageProvider, model: string | undefined): string;
/** The Seedream model a request should use: an explicit empty value still resolves to the built-in default. */
export declare function currentSeedreamModel(model: string | undefined): string;
export declare const DEFAULT_DASHSCOPE_MODEL = "qwen-image-3.0";
/** Model families documented for DashScope's native multimodal image endpoint. */
export declare function isDashScopeImageModel(model: string): boolean;
/** Wan 2.7 uses the same endpoint as Qwen Image with a higher minimum pixel count. */
export declare function isDashScopeWan27ImageModel(model: string): boolean;
export declare const DEFAULT_XAI_MODEL = "grok-imagine-image-2.0";
export declare const DEFAULT_ZHIPU_MODEL = "glm-image";
/** One named ComfyUI API-format workflow imported through settings. */
export interface ComfyUIWorkflowEntry {
    /** Unique human-readable label; used as the result model and by tool calls. */
    name: string;
    /** API-format workflow JSON with {{prompt}} / {{seed}} and optional {{image}} placeholders. */
    json: string;
    /** Optional preset prepended to the user prompt on every call of this workflow. */
    presetPrompt?: string;
}
/** Raw ComfyUI workflow fields as persisted through DSH Settings. */
export interface ComfyUIWorkflowSource {
    /** Named workflows managed by the Web settings page. */
    comfyuiWorkflows?: readonly ComfyUIWorkflowEntry[];
    /** Name of the entry ComfyUI calls use by default. */
    comfyuiActiveWorkflow?: string;
    /** Legacy single-workflow storage; synced to the active entry for downgrades. */
    comfyuiWorkflowJson?: string;
    comfyuiWorkflowName?: string;
}
/** Named workflows, falling back to the legacy single-workflow fields when the list is empty. */
export declare function resolveComfyUIWorkflows(source: ComfyUIWorkflowSource): ComfyUIWorkflowEntry[];
/** The workflow ComfyUI calls use by default: the configured active name, else the first entry. */
export declare function activeComfyUIWorkflow(source: ComfyUIWorkflowSource): ComfyUIWorkflowEntry | undefined;
/** Derive a workflow label that does not collide with the given existing names. */
export declare function uniqueComfyUIWorkflowName(name: string, existing: readonly string[]): string;
/**
 * Combine a workflow's preset with the user prompt: preset first, user second,
 * joined by one comma — never doubled when the preset already ends in a
 * separator, and reduced to the non-empty side when the other is blank.
 */
export declare function mergeComfyUIPrompt(preset: string | undefined, user: string): string;
/** Default models for the subscription channels; fixed by the bridge protocol. */
export declare const DEFAULT_SUBSCRIPTION_MODELS: Record<SubscriptionProvider, string>;
export declare const DEFAULT_MODELS: Record<ImageProvider, string>;
/** Settings fields that resolve an official provider's selectable model set. */
export interface OfficialModelSettings {
    googleModel?: string;
    openaiModel?: string;
    seedreamModel?: string;
    dashscopeModel?: string;
    xaiModel?: string;
    zhipuModel?: string;
    imageModels?: Partial<Record<OfficialImageProvider, readonly string[]>>;
    imageModelsExcluded?: Partial<Record<OfficialImageProvider, readonly string[]>>;
}
/**
 * Resolve an official provider's default, selectable list, and exclusions.
 * A missing stored field keeps the built-in default; an explicit empty value
 * uses the first allowed selected model (or no model at all).
 */
export declare function resolveOfficialModelSelection(settings: OfficialModelSettings, provider: OfficialImageProvider): ResolvedModelSelection;
/**
 * Official consoles where each API-key provider issues keys, linked next to
 * the key field (#109). Relays (openai-compat), ComfyUI and the subscription
 * channels have no single place to get one.
 */
export declare const API_KEY_CONSOLE_URLS: Partial<Record<ImageProvider, string>>;
export interface OpenAICompatPreset {
    readonly id: string;
    readonly label: string;
    /** Optional Chinese display label; falls back to `label`. */
    readonly labelZh?: string;
    readonly baseURL: string;
    readonly defaultModel: string;
    /** Separate image-editing model when the platform splits generation and editing. */
    readonly defaultEditModel?: string;
    readonly models: readonly string[];
    readonly apiKeyConsoleURL: string;
}
/**
 * Optional one-click presets for OpenAI-compatible image relays.
 * Users can still enter any custom relay URL and model list freely.
 */
export declare const OPENAI_COMPAT_PRESETS: readonly OpenAICompatPreset[];
/** Normalize an HTTPS OpenAI-compatible endpoint for stable comparisons. */
export declare function openAICompatEndpointIdentity(baseURL: string | undefined): string | undefined;
/** Return the matching OpenAI-compatible relay preset for a base URL, if any. */
export declare function matchOpenAICompatPreset(baseURL: string | undefined): OpenAICompatPreset | undefined;
export declare const DEFAULT_BASE_URLS: Record<ImageProvider, string>;
