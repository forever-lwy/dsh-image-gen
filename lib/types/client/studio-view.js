import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { StudioViewer } from './studio-viewer.js';
import { StudioToast, useStudioToast } from './studio-nav.js';
import { FloatingFocusManager } from '@floating-ui/react';
import { CanvasRecentGrid } from './gallery-grid.js';
import { useStudioPanel } from './studio-panel.js';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AlertTriangle, BookmarkPlus, Check, ChevronDown, ChevronLeft, ChevronRight, Clipboard, Copy, Download, Expand, Frame, Heart, ImagePlus, Info, LayoutGrid, LoaderCircle, PanelLeft, PanelRight, PanelRightClose, PencilLine, Plus, RefreshCw, Sparkles, Star, Trash2, Upload, X, ZoomIn, ZoomOut, } from 'lucide-react';
import { GIF_FRAME_COUNT_MIN, GIF_FRAME_COUNT_MAX, GIF_FRAME_DURATION_MS_MIN, GIF_FRAME_DURATION_MS_MAX, DELETE_ROUTE, SAVE_WORKSPACE_ROUTE, STUDIO_MAX_REFERENCES, STUDIO_ROUTE, thumbUrlFor, isSubscriptionProvider, studioWatermarkCapability, studioModelForMode, studioModelOptionsForMode, studioProfileConfigured, studioTargetKey, studioWorkflow } from '../shared.js';
import { deleteGalleryItem, getGalleryItems, subscribeGallery, toggleFavoriteGalleryItem, saveFavoritePrompt, getFavoritePrompts, deleteFavoritePrompt, subscribeFavorites, addFavoriteFolder, getFavoriteFolders, deleteFavoriteFolder, moveFavoritePrompt, updateFavoritePrompt } from './gallery-store.js';
import { extensionFor, fetchGalleryItemBlob, persistGalleryRecord } from './gallery-media.js';
import { imageVersionKey } from './image-result-node.js';
import { autoSaveStudioResult, canvasToolbarCenteredGridFitWidth, confirmedProviderSelection, keepSelection, keepStudioComparison, readStudioProviderParams, recreateStudioReferencePreview, rememberStudioProviderParams, resolveStudioProviderPicker, restoreStudioProviderParams, revokeStudioReferencePreviews, saveStudioGalleryEntry, studioDeleteNeedsTombstone, studioDeleteStillOwns, studioFormActionAfterConfigLoad, studioFormReference, studioProviderOutputParamsEqual, studioSession, studioUnmountView, writeStudioProviderParams } from './studio-session.js';
import { copyImageBlob, downloadBlobUrl, formatRelativeTime } from './browser-image-utils.js';
import { pickLocaleText, uiLanguage } from './locale-language.js';
import { studioT } from './studio-i18n.js';
import { buildComparisonTargets, comparisonOptionUnion, comparisonOutputOptions, comparisonReferenceLimit, comparisonReferencesCompatible, comparisonTargetKey, expandComparisonProfiles, initialComparisonProviders, runComparisonJobs } from './multi-model-compare.js';
import { WatermarkControl } from './watermark-control.js';
import { autoLayoutStudioCanvases, clearStudioCanvases, StudioCanvas } from './tl/lazy-studio-canvas.js';
import { pushTlLandings, sendTlLanding } from './tl/tl-canvas-bridge.js';
import { GalleryCanvasButton } from './tl/gallery-canvas-button.js';
import { galleryLanding, startGalleryImageDrag } from './tl/gallery-image-transfer.js';
import { BatchCanvasItem, FavoriteFolderBar, FieldSelect, RecentItem, extension, fileToBase64, hasSubscriptionRatioMismatch, localizeQualityOptions, localizeRatioOptions, localizeResolutionOptions, comfyUIStatusKey, studioProfileLabel, messageOf, useAttachmentImage, useInView, } from './studio-helpers.js';
import { evictAttachmentCache, fetchAttachmentBlob } from './image-cache.js';
import { workbenchGifOutput, PROVIDER_DEFAULT_QUALITY } from '../openai-output.js';
const PAGE_SIZE = 12;
const MODEL_DISCOVERY_POLL_MS = 1_000;
const MODEL_DISCOVERY_WINDOW_MS = 12_000;
/** Below this workbench width the recent-generations rail folds automatically. */
// A laptop's right-sidebar seat (#130) is wider than 560 px yet too narrow for
// three columns: with the rail open the canvas column shrank to ~200 px and its
// toolbar labels wrapped one glyph per line.
const WORKBENCH_NARROW_WIDTH = 760;
function cssPixels(value) {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
}
/** localStorage flag remembering that the one-time infinite-canvas hint was dismissed. */
const INFINITE_CANVAS_HINT_KEY = 'dsh-ig-infinite-canvas-hint-dismissed';
/** Determine whether a studio error message is actionable in plugin settings (missing key, login, base URL, or workflow). */
export function isSettingsActionableError(message) {
    return /API\s*Key|尚未配置|未配置|未登录|插件设置|plugin settings|not configured|base URL|imported workflow/i.test(message);
}
export const StudioView = ({ locale, credentialEvents, workspace, sessionKey, initialPrompt, initialReference, initialReferences, initialCanvasSurface, showInfiniteCanvasHint, onInitialPromptApplied, onInitialReferenceApplied, onInitialReferencesApplied, onOpenInspiration, onOpenSettings, onSendToVideo, onSendFramesToVideo, onOpenVideoInStudio, onSendToStudioEdit }) => {
    const [lang, setLang] = useState(() => uiLanguage(locale?.getSnapshot?.().active));
    const [baseConfig, setConfig] = useState(null);
    const [comfyOnline, setComfyOnline] = useState();
    const hasComfy = baseConfig?.providers.some(row => row.provider === 'comfyui') === true;
    const config = useMemo(() => !baseConfig || !hasComfy || !comfyOnline ? baseConfig : {
        ...baseConfig,
        providers: baseConfig.providers.map(row => row.provider === 'comfyui' ? { ...row, configured: true } : row),
    }, [baseConfig, hasComfy, comfyOnline]);
    // Keep connection checks independent of cloud model-discovery polling.
    useEffect(() => {
        if (!hasComfy) {
            setComfyOnline(undefined);
            return;
        }
        const controller = new AbortController();
        const { signal } = controller;
        const probe = async () => {
            try {
                const response = await fetch(STUDIO_ROUTE + '?probe=comfyui', { signal, credentials: 'same-origin' });
                const online = response.ok && (await response.json()).configured === true;
                if (!signal.aborted)
                    setComfyOnline(online);
            }
            catch {
                if (!signal.aborted)
                    setComfyOnline(false);
            }
        };
        void probe();
        return () => controller.abort();
    }, [hasComfy]);
    const [configLoading, setConfigLoading] = useState(true);
    const [configError, setConfigError] = useState(null);
    const [initialConfigSettled, setInitialConfigSettled] = useState(false);
    void initialConfigSettled;
    const [items, setItems] = useState([]);
    /** Which rail tab is showing: generation history or the favorites rail. */
    const [railTab, setRailTab] = useState('recent');
    const [favPrompts, setFavPrompts] = useState([]);
    const [favFolders, setFavFolders] = useState([]);
    const [activePromptFolder, setActivePromptFolder] = useState('');
    const [folderDraft, setFolderDraft] = useState(null);
    const [folderDraftName, setFolderDraftName] = useState('');
    const [editingPrompt, setEditingPrompt] = useState(null);
    const [editPromptText, setEditPromptText] = useState('');
    const [editPromptFolder, setEditPromptFolder] = useState('');
    const [movingFav, setMovingFav] = useState(null);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [railSlim, setRailSlim] = useState(initialCanvasSurface !== 'infinite');
    /** Manual-only collapse for the right generate form; the form stays put in
     *  narrow seats because it is the primary generation surface. Starts folded
     *  when the studio opens straight into the infinite canvas. */
    // The sidebar variant opens on the infinite canvas; a carried-in prompt draft
    // still needs its generate form visible.
    const [generateCollapsed, setGenerateCollapsed] = useState(initialCanvasSurface === 'infinite' && initialPrompt === undefined);
    /** Workbench root, observed so a narrow column (right sidebar) can fold the recent rail. */
    const workbenchRootRef = useRef(null);
    const canvasColumnRef = useRef(null);
    const canvasToolbarRef = useRef(null);
    const canvasToolbarNaturalWidthRef = useRef(0);
    const [canvasToolbarCompact, setCanvasToolbarCompact] = useState(false);
    /** Set once the user toggles the rail by hand; auto-folding then stands down for this mount. */
    const railToggledByUserRef = useRef(false);
    const [visibleLimit, setVisibleLimit] = useState(30);
    const [favoriteLimit, setFavoriteLimit] = useState(60);
    // Stable dispatchers keep memoized rail tiles from re-rendering on every
    // parent update (prompt typing, selection, tab switches).
    const railActionsRef = useRef(null);
    const railActions = useMemo(() => ({
        select: item => railActionsRef.current?.select(item),
        favorite: item => railActionsRef.current?.favorite(item),
        toast: message => railActionsRef.current?.toast(message),
    }), []);
    // The session outlives this component (#99): a generation keeps running when
    // the user switches views, and the results on screen come back on return.
    const session = useMemo(() => studioSession(sessionKey ?? initialCanvasSurface ?? 'preview'), [sessionKey, initialCanvasSurface]);
    const sessionState = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const restoredView = useMemo(() => session.view(), [session]);
    const restoredForm = useMemo(() => session.form(), [session]);
    const [selected, setSelected] = useState(() => restoredView?.selected ?? null);
    const [mode, setMode] = useState(() => restoredForm?.mode ?? 'generate');
    const [provider, setProvider] = useState(() => restoredForm?.provider ?? 'google');
    const [channel, setChannel] = useState(() => restoredForm?.channel);
    const [model, setModel] = useState(() => restoredForm?.model ?? '');
    const [ratio, setRatio] = useState(() => restoredForm?.ratio ?? '1:1');
    const [quality, setQuality] = useState(() => restoredForm?.quality ?? '1K');
    const [resolution, setResolution] = useState(() => restoredForm?.resolution ?? '1K');
    const [generationQuality, setGenerationQuality] = useState(() => restoredForm?.generationQuality ?? PROVIDER_DEFAULT_QUALITY);
    const [watermark, setWatermark] = useState(() => restoredForm?.watermark ?? 'default');
    const [prompt, setPrompt] = useState(() => restoredForm?.prompt ?? '');
    // Preview URLs are owned by this mount. File bytes come back from the session
    // with a new object URL; attachment previews stay empty until their blob is read.
    const ownedPreviewUrlsRef = useRef(new Set());
    const ownPreview = (url) => {
        if (url.startsWith('blob:'))
            ownedPreviewUrlsRef.current.add(url);
        return url;
    };
    const [references, setReferences] = useState(() => (restoredForm?.references ?? []).map(reference => ({
        ...reference,
        previewUrl: ownPreview(recreateStudioReferencePreview(reference, blob => URL.createObjectURL(blob))),
    })));
    const [requestedCount, setCount] = useState(() => restoredForm?.requestedCount ?? 1);
    const [gifTarget, setGifTarget] = useState(() => restoredForm?.gifTarget ?? '');
    const [frameCount, setFrameCount] = useState(() => restoredForm?.frameCount ?? '');
    const [frameDuration, setFrameDuration] = useState(() => restoredForm?.frameDuration ?? '');
    const [currentBatch, setCurrentBatch] = useState(() => restoredView?.currentBatch ?? null);
    const [selectedBatchIds, setSelectedBatchIds] = useState(() => restoredView?.selectedBatchIds ?? []);
    const [batchKind, setBatchKind] = useState(() => restoredView?.batchKind ?? null);
    const [comparisonEnabled, setComparisonEnabled] = useState(() => restoredForm?.comparisonEnabled ?? false);
    const [comparisonProviderKeys, setComparisonProviderKeys] = useState(() => restoredForm?.comparisonProviderKeys ?? []);
    const [providerConfirmed, setProviderConfirmed] = useState(() => restoredForm?.providerConfirmed === true);
    /** ComfyUI only: a result's seed the next single generation reuses ("re-run with this seed"). */
    const [seedLock, setSeedLock] = useState();
    const [showAllProviders, setShowAllProviders] = useState(() => {
        try {
            return localStorage.getItem('dsh-ig-studio-show-all-providers') === 'true';
        }
        catch {
            return false;
        }
    });
    const [providerParams, setProviderParams] = useState(() => readStudioProviderParams());
    const providerParamsRef = useRef(providerParams);
    providerParamsRef.current = providerParams;
    useEffect(() => {
        try {
            localStorage.setItem('dsh-ig-studio-show-all-providers', String(showAllProviders));
        }
        catch { /* best effort */ }
    }, [showAllProviders]);
    const isGenerating = sessionState.generating;
    const [generateElapsed, setGenerateElapsed] = useState(0);
    useEffect(() => {
        if (!isGenerating) {
            setGenerateElapsed(0);
            return;
        }
        const startedAt = Date.now();
        setGenerateElapsed(0);
        const timer = window.setInterval(() => {
            setGenerateElapsed(Math.floor((Date.now() - startedAt) / 1000));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [isGenerating]);
    const [error, setError] = useState(null);
    const [notice, flash] = useStudioToast();
    // Interactive Pan-Zoom Viewport State
    const [zoom, setZoom] = useState(() => restoredView?.zoom ?? 100);
    const [fit, setFit] = useState(() => restoredView?.fit ?? true);
    const [offset, setOffset] = useState(() => restoredView?.offset ?? { x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef(null);
    const hasDraggedRef = useRef(false);
    // Canvas surface is fixed by the mounting tab ('studio' => 'preview',
    // 'canvas' => 'infinite').
    const canvasSurface = initialCanvasSurface ?? 'preview';
    const effectiveGenerateCollapsed = canvasSurface === 'infinite' || generateCollapsed;
    const isInfinite = canvasSurface === 'infinite';
    const recent = useStudioPanel('bottom-start');
    const picker = useStudioPanel('bottom-start');
    const [showClearCanvasModal, setShowClearCanvasModal] = useState(false);
    useEffect(() => {
        if (!showClearCanvasModal)
            return;
        const close = (event) => {
            if (event.key === 'Escape')
                setShowClearCanvasModal(false);
        };
        window.addEventListener('keydown', close);
        return () => window.removeEventListener('keydown', close);
    }, [showClearCanvasModal]);
    const canvasSurfaceRef = useRef(canvasSurface);
    canvasSurfaceRef.current = canvasSurface;
    /** One-time infinite-canvas entry hint, dismissed per-install (localStorage)
     *  so it educates once instead of nagging on every visit. */
    const [canvasHintDismissed, setCanvasHintDismissed] = useState(() => {
        try {
            return localStorage.getItem(INFINITE_CANVAS_HINT_KEY) === 'true';
        }
        catch {
            return false;
        }
    });
    const dismissCanvasHint = useCallback(() => {
        setCanvasHintDismissed(true);
        try {
            localStorage.setItem(INFINITE_CANVAS_HINT_KEY, 'true');
        }
        catch { /* best effort */ }
    }, []);
    const [dragging, setDragging] = useState(false);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteWorkspaceFiles, setDeleteWorkspaceFiles] = useState(true);
    const canvasRef = useRef(null);
    const fileInputRef = useRef(null);
    const image = useAttachmentImage(selected?.attachment);
    useEffect(() => {
        if (initialPrompt === undefined)
            return;
        setMode('generate');
        setPrompt(initialPrompt);
        onInitialPromptApplied?.();
    }, [initialPrompt, onInitialPromptApplied]);
    // Narrow-column auto-fold: the right-sidebar seat is far narrower than the
    // conversation-view tab, and the form + canvas need the width more than the
    // recent rail does. Auto mode stands down after the first manual toggle.
    useEffect(() => {
        if (isInfinite)
            return;
        const root = workbenchRootRef.current;
        if (root === null || typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver((entries) => {
            if (railToggledByUserRef.current)
                return;
            for (const entry of entries) {
                const narrow = entry.contentRect.width < WORKBENCH_NARROW_WIDTH;
                setSidebarCollapsed(prev => (prev === narrow ? prev : narrow));
            }
        });
        observer.observe(root);
        return () => { observer.disconnect(); };
    }, [isInfinite]);
    const updateCanvasToolbarCompact = useCallback((measureNatural, columnWidth) => {
        const column = canvasColumnRef.current;
        const toolbar = canvasToolbarRef.current;
        if (column === null || toolbar === null)
            return;
        if (measureNatural) {
            const wasCompact = toolbar.classList.contains('is-compact');
            if (wasCompact)
                toolbar.classList.remove('is-compact');
            const toolbarStyle = getComputedStyle(toolbar);
            const groups = ['left', 'center', 'right'].map(position => {
                const group = toolbar.querySelector(`.dsh-ig-canvas-toolbar-${position}`);
                if (group === null)
                    return { gap: 0, childWidths: [] };
                const groupStyle = getComputedStyle(group);
                const childWidths = Array.from(group.children)
                    .filter((child) => child instanceof HTMLElement)
                    .filter(child => {
                    const childPosition = getComputedStyle(child).position;
                    return childPosition !== 'absolute' && childPosition !== 'fixed';
                })
                    .map(child => child.offsetWidth);
                return { gap: cssPixels(groupStyle.columnGap), childWidths };
            });
            const naturalWidth = canvasToolbarCenteredGridFitWidth({
                paddingX: cssPixels(toolbarStyle.paddingLeft) + cssPixels(toolbarStyle.paddingRight),
                gridGap: cssPixels(toolbarStyle.columnGap),
                groups,
            });
            if (naturalWidth > 0)
                canvasToolbarNaturalWidthRef.current = naturalWidth;
            if (wasCompact)
                toolbar.classList.add('is-compact');
        }
        const naturalWidth = canvasToolbarNaturalWidthRef.current;
        if (naturalWidth <= 0)
            return;
        const compact = (columnWidth ?? column.clientWidth) < naturalWidth;
        setCanvasToolbarCompact(previous => previous === compact ? previous : compact);
    }, []);
    // The canvas column is what the toolbar must fit, whatever the panels beside it do.
    useEffect(() => {
        const column = canvasColumnRef.current;
        if (column === null || typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver((entries) => {
            for (const entry of entries)
                updateCanvasToolbarCompact(false, entry.contentRect.width);
        });
        observer.observe(column);
        return () => { observer.disconnect(); };
    }, [updateCanvasToolbarCompact]);
    const activeProfile = useMemo(() => config?.providers.find(item => item.provider === provider && item.channel === channel), [config, provider, channel]);
    const gifAvailable = !comparisonEnabled && (mode === 'edit' ? activeProfile?.supportsGifEditing : activeProfile?.supportsGif);
    const target = studioTargetKey(provider, channel);
    const providerPicker = useMemo(() => resolveStudioProviderPicker(config?.providers ?? [], target, showAllProviders, mode), [config, target, showAllProviders, mode]);
    useEffect(() => {
        if (!providerConfirmed || activeProfile === undefined)
            return;
        const current = { ratio, quality, resolution, generationQuality, watermark };
        if (studioProviderOutputParamsEqual(providerParamsRef.current[target], current))
            return;
        const nextParams = rememberStudioProviderParams(providerParamsRef.current, target, current);
        providerParamsRef.current = nextParams;
        setProviderParams(nextParams);
        writeStudioProviderParams(nextParams);
    }, [target, ratio, quality, resolution, generationQuality, watermark, providerConfirmed, activeProfile]);
    const useGif = gifAvailable === true && gifTarget === target;
    // A ComfyUI workflow runs as a model would; its picker lists the workflows for this mode.
    const workflowModelOptions = activeProfile?.workflows === undefined ? undefined : studioModelOptionsForMode(activeProfile, mode);
    const comfyModel = workflowModelOptions === undefined || activeProfile === undefined ? undefined
        : workflowModelOptions.some(option => option.value === model) ? model : studioModelForMode(activeProfile, mode);
    const activeWorkflow = comfyModel === undefined ? undefined : studioWorkflow(activeProfile, comfyModel);
    const fixedSeed = mode === 'generate' && activeWorkflow?.seed === true && seedLock?.model === activeWorkflow.name
        ? seedLock.seed : undefined;
    const seedLocked = fixedSeed !== undefined && !comparisonEnabled;
    useEffect(() => {
        if (seedLock && fixedSeed === undefined)
            setSeedLock(undefined);
    }, [seedLock, fixedSeed]);
    const count = useGif || seedLocked ? 1 : requestedCount;
    const referencesRef = useRef(references);
    referencesRef.current = references;
    const itemsRef = useRef(items);
    itemsRef.current = items;
    const releasePreviews = (urls) => {
        const dropping = new Set(urls);
        const stillNeeded = new Set(referencesRef.current.map(item => item.previewUrl).filter(url => !dropping.has(url)));
        revokeStudioReferencePreviews(urls, stillNeeded);
        for (const url of urls) {
            if (!stillNeeded.has(url))
                ownedPreviewUrlsRef.current.delete(url);
        }
    };
    const t = useMemo(() => studioT(lang), [lang]);
    const comfyPending = hasComfy && comfyOnline === undefined;
    const comfyStatus = t(comfyUIStatusKey(comfyPending, comfyOnline, mode));
    const waitingForComfy = comfyPending && (comparisonEnabled
        ? comparisonProviderKeys.some(key => key.startsWith('comfyui:')) : provider === 'comfyui');
    /** Parse a studio response body; a gateway HTML error page (502/504 from a
     *  reverse proxy) must surface as a readable message, not a JSON SyntaxError. */
    const readStudioBody = async (response) => {
        try {
            return await response.json();
        }
        catch {
            return { error: response.status === 502 || response.status === 504 ? t('gatewayTimeout') : t('requestFailed', { status: String(response.status) }) };
        }
    };
    useEffect(() => locale?.subscribe?.(() => setLang(uiLanguage(locale.getSnapshot().active))), [locale]);
    // Latest form state for the config load, kept in refs so loadConfig's
    // identity stays stable and a refresh never re-runs the initial load.
    const formStateRef = useRef({ provider, channel, model });
    formStateRef.current = { provider, channel, model };
    const modeRef = useRef(mode);
    modeRef.current = mode;
    // The form captured for this mount. Cleared after the first successful
    // non-silent load so a later manual retry still applies the active provider.
    const restoredFormRef = useRef(restoredForm);
    const loadConfig = useCallback(async (options) => {
        const silent = options?.silent === true;
        const signal = options?.signal;
        if (!silent) {
            setConfigLoading(true);
            setConfigError(null);
        }
        try {
            const response = await fetch(STUDIO_ROUTE, { signal: signal ?? null, credentials: 'same-origin' });
            const payload = await readStudioBody(response);
            if (signal?.aborted)
                return;
            if (!response.ok || !('providers' in payload))
                throw new Error('error' in payload && payload.error ? payload.error : 'Studio unavailable');
            setConfig(payload);
            const decision = studioFormActionAfterConfigLoad({
                silent,
                restored: silent ? undefined : confirmedProviderSelection(restoredFormRef.current ?? undefined),
                current: formStateRef.current,
                payload,
                // Match the previous silent refresh: the model field is the generate
                // model. Edit mode displays the edit model separately.
                mode: formStateRef.current.provider === 'comfyui' ? modeRef.current : 'generate',
            });
            if (!silent) {
                restoredFormRef.current = undefined;
                setProviderConfirmed(true);
            }
            if (decision.kind === 'apply') {
                applyProvider(decision.profile, providerParamsRef.current[studioTargetKey(decision.profile.provider, decision.profile.channel)]);
                if (!silent) {
                    const rows = expandComparisonProfiles(payload.providers, modeRef.current);
                    setComparisonProviderKeys(initialComparisonProviders(rows, decision.profile.provider, decision.profile.channel, modeRef.current, studioModelForMode(decision.profile, modeRef.current)));
                }
            }
            else if (decision.kind === 'retarget-model') {
                setModel(decision.model);
            }
            if (silent) {
                // Drop comparisons that are no longer signed in or configured.
                // Parameters of a provider that is still offered stay as the user left them.
                // Connection status is probed separately. Keep imported workflows across refreshes.
                const usable = ['generate', 'edit'].flatMap(operation => expandComparisonProfiles(payload.providers.filter(item => item.provider === 'comfyui' || studioProfileConfigured(item, operation)), operation));
                setComparisonProviderKeys(current => current.filter(selectedKey => usable.some(item => comparisonTargetKey(item) === selectedKey)));
            }
            return payload;
        }
        catch (fetchError) {
            if (!silent && !signal?.aborted)
                setConfigError(messageOf(fetchError));
        }
        finally {
            if (!silent && !signal?.aborted) {
                setInitialConfigSettled(true);
                setConfigLoading(false);
            }
        }
    }, []);
    useEffect(() => {
        const controller = new AbortController();
        void loadConfig({ signal: controller.signal });
        return () => { controller.abort(); };
    }, [loadConfig]);
    const modelDiscoveryPending = config?.modelDiscoveryPending === true;
    useEffect(() => {
        if (!modelDiscoveryPending)
            return;
        const controller = new AbortController();
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(MODEL_DISCOVERY_WINDOW_MS)]);
        let timer;
        const refresh = async () => {
            if (signal.aborted)
                return;
            const latest = await loadConfig({ silent: true, signal });
            if (!signal.aborted && (latest === undefined || latest.modelDiscoveryPending === true)) {
                timer = window.setTimeout(() => { void refresh(); }, MODEL_DISCOVERY_POLL_MS);
            }
        };
        timer = window.setTimeout(() => { void refresh(); }, MODEL_DISCOVERY_POLL_MS);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [loadConfig, modelDiscoveryPending]);
    // Host credential changes (subscription sign-in/out, API keys) re-read the
    // provider state silently; the workbench refreshes badges and option lists
    // without touching the prompt or parameters the user is working on. The
    // one-second delay lets the host finish persisting the new credential.
    useEffect(() => {
        if (credentialEvents === undefined)
            return;
        return credentialEvents.listen(() => {
            window.setTimeout(() => { void loadConfig({ silent: true }); }, 1_000);
        });
    }, [credentialEvents, loadConfig]);
    useEffect(() => {
        let mounted = true;
        // Gallery ids seen by the previous load: only an item that was in the
        // gallery and is gone now was deleted. An unsaved result was never there,
        // so a gallery refresh (or the first load after a remount, #99) keeps it.
        let known;
        const load = () => void getGalleryItems().then(next => {
            if (!mounted)
                return;
            const previous = known;
            known = new Set(next.map(item => item.id));
            setItems(next);
            setSelected(current => current === null ? null : keepSelection(current, next, previous));
        });
        load();
        const unsubscribe = subscribeGallery(load);
        return () => { mounted = false; unsubscribe(); };
    }, []);
    useEffect(() => {
        let mounted = true;
        const load = () => void Promise.all([getFavoritePrompts(), getFavoriteFolders()]).then(([prompts, folders]) => {
            if (!mounted)
                return;
            setFavPrompts(prompts);
            setFavFolders(folders);
        });
        load();
        const unsubscribe = subscribeFavorites(load);
        return () => { mounted = false; unsubscribe(); };
    }, []);
    // Leaving the workbench no longer aborts the generation (#99): the session
    // keeps the request, and the view on screen is kept for the next mount.
    const viewRef = useRef({ selected, currentBatch, selectedBatchIds, batchKind, canvasSurface, zoom, fit, offset });
    viewRef.current = { selected, currentBatch, selectedBatchIds, batchKind, canvasSurface, zoom, fit, offset };
    const formRef = useRef(null);
    formRef.current = {
        mode,
        provider,
        ...(channel === undefined ? {} : { channel }),
        model,
        ratio,
        quality,
        resolution,
        generationQuality,
        watermark,
        prompt,
        references: references.map(studioFormReference),
        requestedCount,
        gifTarget,
        frameCount,
        frameDuration,
        comparisonEnabled,
        comparisonProviderKeys,
        providerConfirmed,
    };
    // Prompt and references are kept even when configuration has not succeeded.
    // providerConfirmed stays false until then, so the next load can still apply
    // the active provider without dropping the draft.
    useEffect(() => () => {
        session.keepView(studioUnmountView(session.view(), viewRef.current, session.pendingDelete()));
        if (formRef.current === null)
            return;
        session.keepForm(formRef.current);
    }, [session]);
    // This mount's preview URLs. The session keeps the File or attachment, and
    // the next mount creates new URLs. The revoke waits a microtask so a cleanup
    // that is immediately followed by the effect running again (the URLs are
    // still on screen) leaves them in place.
    const aliveRef = useRef(true);
    useEffect(() => () => { aliveRef.current = false; }, []);
    const previewLifetimeRef = useRef(0);
    useEffect(() => {
        const generation = ++previewLifetimeRef.current;
        return () => {
            const generationAtCleanup = generation;
            queueMicrotask(() => {
                if (previewLifetimeRef.current !== generationAtCleanup)
                    return;
                revokeStudioReferencePreviews([...ownedPreviewUrlsRef.current], new Set());
                ownedPreviewUrlsRef.current.clear();
            });
        };
    }, []);
    // Attachment references have no local file. Read the blob and mint a preview
    // URL; if this mount goes away first, revoke only the URLs that never landed
    // on a reference that is still showing.
    useEffect(() => {
        const pending = referencesRef.current.filter(item => item.previewUrl === '' && item.file === undefined && item.attachment !== undefined);
        if (pending.length === 0)
            return;
        let cancelled = false;
        const created = [];
        void (async () => {
            const updates = new Map();
            for (const item of pending) {
                if (cancelled || item.attachment === undefined)
                    break;
                try {
                    const blob = await fetchAttachmentBlob(item.attachment);
                    if (cancelled)
                        break;
                    const url = ownPreview(recreateStudioReferencePreview(item, value => URL.createObjectURL(value), blob));
                    if (url.startsWith('blob:'))
                        created.push(url);
                    updates.set(item.id, url);
                }
                catch {
                    // The attachment stays on the form; generation can still send it.
                }
            }
            const showing = new Set(referencesRef.current.map(item => item.previewUrl));
            if (cancelled) {
                revokeStudioReferencePreviews(created, showing);
                return;
            }
            const applied = new Set();
            const dropped = [];
            for (const [id, url] of updates) {
                const waiting = referencesRef.current.some(item => item.id === id && item.previewUrl === '');
                if (waiting)
                    applied.add(id);
                else
                    dropped.push(url);
            }
            revokeStudioReferencePreviews(dropped, showing);
            if (applied.size === 0)
                return;
            setReferences(current => current.map(item => {
                if (!applied.has(item.id) || item.previewUrl !== '')
                    return item;
                const url = updates.get(item.id);
                return url === undefined ? item : { ...item, previewUrl: url };
            }));
        })();
        return () => { cancelled = true; };
    }, [session]);
    // Support Escape to close Lightbox
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && lightboxOpen) {
                setLightboxOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lightboxOpen]);
    // Non-passive wheel zoom on canvas to prevent page scrolling and provide smooth zooming
    useEffect(() => {
        const canvasEl = canvasRef.current;
        if (!canvasEl)
            return;
        const onWheel = (e) => {
            if (selected === null && (!currentBatch || currentBatch.length === 0))
                return;
            e.preventDefault();
            const delta = e.deltaY < 0 ? 15 : -15;
            setFit(false);
            setZoom(prev => Math.min(500, Math.max(25, prev + delta)));
        };
        canvasEl.addEventListener('wheel', onWheel, { passive: false });
        return () => canvasEl.removeEventListener('wheel', onWheel);
    }, [selected, currentBatch]);
    // Global mousemove and mouseup to handle canvas panning smoothly
    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!dragStartRef.current)
                return;
            const dx = e.clientX - dragStartRef.current.x;
            const dy = e.clientY - dragStartRef.current.y;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                hasDraggedRef.current = true;
                setFit(false);
            }
            setOffset({
                x: dragStartRef.current.startX + dx,
                y: dragStartRef.current.startY + dy,
            });
        };
        const handleMouseUp = () => {
            dragStartRef.current = null;
            setIsDragging(false);
        };
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, []);
    const requestModel = comfyModel ?? (mode === 'edit' && activeProfile?.editModel ? studioModelForMode(activeProfile, mode) : model);
    const configuredCount = config?.providers.filter(item => studioProfileConfigured(item, mode)).length ?? 0;
    // Split badge counts: BYOK keys and subscription sign-ins stay separately
    // visible so a number is never a mixed bag of semantics.
    const apiConfiguredCount = config?.providers.filter(item => studioProfileConfigured(item, mode) && !isSubscriptionProvider(item.provider)).length ?? 0;
    const subscriptionSignedInCount = config?.providers.filter(item => studioProfileConfigured(item, mode) && isSubscriptionProvider(item.provider)).length ?? 0;
    useLayoutEffect(() => {
        updateCanvasToolbarCompact(true);
    }, [updateCanvasToolbarCompact, selected, canvasSurface, generateCollapsed, sidebarCollapsed, lang, fit, zoom, configuredCount, apiConfiguredCount, subscriptionSignedInCount]);
    const displayItems = useMemo(() => items.slice(0, visibleLimit), [items, visibleLimit]);
    const comparisonProfiles = useMemo(() => expandComparisonProfiles((config?.providers ?? []).filter(item => studioProfileConfigured(item, mode)), mode), [config, mode]);
    const selectedComparisonProfiles = useMemo(() => comparisonProfiles.filter(profile => comparisonProviderKeys.includes(comparisonTargetKey(profile))), [comparisonProfiles, comparisonProviderKeys]);
    const maxReferences = useGif ? 1 : comparisonEnabled ? comparisonReferenceLimit(selectedComparisonProfiles)
        : provider === 'dashscope' ? 3 : activeWorkflow?.images || STUDIO_MAX_REFERENCES;
    const comparisonResolutionOpts = useMemo(() => comparisonOutputOptions(selectedComparisonProfiles, ratio, 'resolution', mode), [selectedComparisonProfiles, ratio, mode]);
    const comparisonGenerationQualityOpts = useMemo(() => localizeQualityOptions(comparisonOutputOptions(selectedComparisonProfiles, ratio, 'generationQuality', mode), lang), [selectedComparisonProfiles, ratio, lang, mode]);
    const comparisonResolution = comparisonResolutionOpts.some(option => option.value === resolution) ? resolution : comparisonResolutionOpts[0]?.value ?? 'standard';
    const comparisonGenerationQuality = comparisonGenerationQualityOpts.some(option => option.value === generationQuality) ? generationQuality : comparisonGenerationQualityOpts[0]?.value ?? PROVIDER_DEFAULT_QUALITY;
    const comparisonTargets = useMemo(() => buildComparisonTargets(comparisonProfiles, comparisonProviderKeys, ratio, quality, { resolution: comparisonResolution, generationQuality: comparisonGenerationQuality }, mode), [comparisonProfiles, comparisonProviderKeys, ratio, quality, comparisonResolution, comparisonGenerationQuality, mode]);
    const resolutionOpts = provider === 'openai' ? activeProfile?.resolutionOptions?.[ratio] ?? [] : [];
    const singleQualityOpts = provider === 'openai-compat' ? activeProfile?.resolutionOptions?.[ratio] ?? activeProfile?.qualityOptions ?? [] : activeProfile?.qualityOptions ?? [];
    const selectedQuality = singleQualityOpts.some(option => option.value === quality) ? quality : singleQualityOpts[0]?.value ?? quality;
    const selectedResolution = resolutionOpts.some(option => option.value === resolution) ? resolution : resolutionOpts[0]?.value;
    const selectedGenerationQuality = activeProfile?.generationQualityOptions?.some(option => option.value === generationQuality) ? generationQuality : activeProfile?.defaultGenerationQuality ?? PROVIDER_DEFAULT_QUALITY;
    const canvasEraseTarget = useMemo(() => {
        if (activeProfile === undefined)
            return undefined;
        const editModel = activeProfile.editModel ? studioModelForMode(activeProfile, 'edit') : requestModel;
        return {
            profile: activeProfile,
            form: {
                provider,
                ...(channel === undefined ? {} : { channel }),
                model: editModel,
                quality: selectedQuality,
                resolution: selectedResolution ?? resolution,
                generationQuality: selectedGenerationQuality,
            },
            ...(workspace?.workspaceId ? { workspaceId: workspace.workspaceId } : {}),
            ...(workspace?.path ? { workspacePath: workspace.path } : {}),
        };
    }, [activeProfile, provider, channel, requestModel, selectedQuality, selectedResolution, resolution, selectedGenerationQuality, workspace?.workspaceId, workspace?.path]);
    const watermarkCapability = studioWatermarkCapability(activeProfile, mode);
    const comparisonWatermarkCapabilities = selectedComparisonProfiles.map(profile => studioWatermarkCapability(profile, mode));
    const comparisonWatermarkCapability = comparisonWatermarkCapabilities.find(capability => capability.status === 'supported')
        ?? comparisonWatermarkCapabilities.find(capability => capability.status === 'unknown')
        ?? studioWatermarkCapability(selectedComparisonProfiles[0], mode);
    const comparisonRatioOpts = useMemo(() => localizeRatioOptions(comparisonOptionUnion(comparisonProfiles, 'ratioOptions', mode), lang), [comparisonProfiles, lang, mode]);
    // A restored comparison with fewer than two usable providers cannot run and
    // would hide the single-model control. Drop back to single model once config
    // is known; before that, keep the restored choice.
    useEffect(() => {
        if (hasComfy && comfyOnline === undefined)
            return;
        const next = keepStudioComparison(comparisonEnabled, comparisonProfiles.length, config !== null);
        if (next !== comparisonEnabled)
            setComparisonEnabled(next);
    }, [comparisonEnabled, comparisonProfiles.length, config, hasComfy, comfyOnline]);
    const applyProvider = (profile, remembered) => {
        const output = restoreStudioProviderParams(profile, remembered);
        setProvider(profile.provider);
        setChannel(profile.channel);
        setModel(profile.model);
        setRatio(output.ratio);
        setQuality(output.quality);
        setResolution(output.resolution);
        setGenerationQuality(output.generationQuality);
        setWatermark(output.watermark);
        setError(null);
    };
    // On the standalone infinite canvas, default to the first configured
    // edit-capable channel so Erase / Redraw work without opening the Studio tab.
    useEffect(() => {
        if (canvasSurface !== 'infinite' || config === null || providerConfirmed)
            return;
        if (activeProfile !== undefined && studioProfileConfigured(activeProfile, 'edit'))
            return;
        const firstEditable = config.providers.find(p => studioProfileConfigured(p, 'edit'));
        if (firstEditable === undefined)
            return;
        applyProvider(firstEditable, providerParamsRef.current[studioTargetKey(firstEditable.provider, firstEditable.channel)]);
    }, [canvasSurface, config, activeProfile, providerConfirmed]);
    useEffect(() => {
        if (mode !== 'edit' || activeProfile === undefined || activeProfile.supportsEditing)
            return;
        const fallback = providerPicker.options.find(item => studioProfileConfigured(item, 'edit')) ?? providerPicker.options[0];
        if (fallback !== undefined) {
            applyProvider(fallback, providerParamsRef.current[studioTargetKey(fallback.provider, fallback.channel)]);
        }
    }, [mode, activeProfile, providerPicker.options]);
    const changeProvider = (value, channelId) => {
        const profile = config?.providers.find(item => item.provider === value && (channelId === undefined || item.channel === channelId));
        if (profile !== undefined) {
            const nextParams = rememberStudioProviderParams(providerParamsRef.current, target, { ratio, quality, resolution, generationQuality, watermark });
            providerParamsRef.current = nextParams;
            setProviderParams(nextParams);
            writeStudioProviderParams(nextParams);
            setProviderConfirmed(true);
            applyProvider(profile, nextParams[studioTargetKey(profile.provider, profile.channel)]);
            setSeedLock(undefined);
            const editWorkflow = mode === 'edit' ? studioWorkflow(profile, studioModelForMode(profile, 'edit')) : undefined;
            const providerMax = value === 'dashscope' ? 3 : editWorkflow !== undefined && editWorkflow.images > 0 ? editWorkflow.images : STUDIO_MAX_REFERENCES;
            if (referencesRef.current.length > providerMax) {
                const keep = referencesRef.current.slice(0, providerMax);
                const overflow = referencesRef.current.slice(providerMax);
                releasePreviews(overflow.map(item => item.previewUrl));
                setReferences(keep);
                referencesRef.current = keep;
                setError(t('maxReferencesExceeded', { max: String(providerMax) }));
            }
        }
    };
    const changeProfile = (value) => {
        const profile = config?.providers.find(item => studioTargetKey(item.provider, item.channel) === value);
        if (profile !== undefined)
            changeProvider(profile.provider, profile.channel);
    };
    const resetFit = () => {
        setFit(true);
        setZoom(100);
        setOffset({ x: 0, y: 0 });
    };
    const showView = (next) => {
        const withViewport = { ...next, canvasSurface: canvasSurfaceRef.current, zoom, fit, offset };
        viewRef.current = withViewport;
        session.keepView(withViewport);
        setCurrentBatch(next.currentBatch);
        setSelectedBatchIds(next.selectedBatchIds);
        setBatchKind(next.batchKind);
        setSelected(next.selected);
    };
    const selectItem = (item) => {
        if (canvasSurface === 'infinite') {
            recent.setOpen(false);
            sendTlLanding({ ...galleryLanding(item), focus: true });
            flash(pickLocaleText(lang, {
                zh: '已发送到画布',
                en: 'Sent to canvas',
                fr: 'Envoyé sur le canevas',
                ru: 'Отправлено на холст',
            }));
            return;
        }
        showView({ selected: item, currentBatch: null, selectedBatchIds: [], batchKind: null });
        // No tab switch: the middle canvas shows the selection; the right panel
        // stays on whatever the user is working in (form or chat).
        resetFit();
    };
    const startNew = () => {
        showView({ selected: null, currentBatch: null, selectedBatchIds: [], batchKind: null });
        resetFit();
    };
    const prepareRegeneration = (item) => {
        setSeedLock(undefined);
        setMode('generate');
        setComparisonEnabled(false);
        setPrompt(item.prompt);
        const profile = config?.providers.find(entry => entry.provider === item.provider && (item.channel === undefined || entry.channel === item.channel));
        if (!profile)
            return;
        applyProvider(profile);
        if (studioModelOptionsForMode(profile, 'generate').some(option => option.value === item.model))
            setModel(item.model);
        const nextRatio = profile.ratioOptions.some(option => option.value === item.aspectRatio) ? item.aspectRatio : profile.defaultRatio;
        setRatio(nextRatio);
        if (profile.qualityOptions.some(option => option.value === item.imageSize)) {
            setQuality(item.imageSize);
            if (profile.provider === 'openai')
                setGenerationQuality(item.imageSize);
        }
        if (profile.resolutionOptions?.[nextRatio]?.some(option => option.value === item.resolution))
            setResolution(item.resolution);
        if (profile.generationQualityOptions?.some(option => option.value === item.generationQuality))
            setGenerationQuality(item.generationQuality);
        if (item.watermark && studioWatermarkCapability(profile, 'generate').status === 'supported')
            setWatermark(item.watermark);
    };
    /** A ComfyUI text-to-image result can be re-run with its seed while its workflow is still imported. */
    const canRerunWithSeed = (item) => {
        const profile = config?.providers.find(entry => entry.provider === 'comfyui');
        return profile !== undefined && studioModelOptionsForMode(profile, 'generate').some(option => option.value === item.model)
            && studioWorkflow(profile, item.model)?.seed === true;
    };
    const rerunWithSeed = (item) => {
        if (item.seed === undefined)
            return;
        prepareRegeneration(item);
        setSeedLock({ model: item.model, seed: item.seed });
    };
    const handleCanvasMouseDown = (e) => {
        if (e.button !== 0 && e.button !== 1)
            return;
        if (selected === null && (!currentBatch || currentBatch.length === 0))
            return;
        setIsDragging(true);
        hasDraggedRef.current = false;
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            startX: offset.x,
            startY: offset.y,
        };
    };
    const handleImageClick = () => {
        // Canvas click is for selection, not preview
    };
    /** Keep the current prompt text in the favorites rail. */
    const handleFavoritePrompt = async () => {
        if (prompt.trim().length === 0) {
            setError(t('needPrompt'));
            return;
        }
        if (await saveFavoritePrompt(prompt)) {
            // Narrow seats auto-fold the rail; showing where the favorite landed
            // outranks the fold, so expand it and stop the auto-folding.
            railToggledByUserRef.current = true;
            setSidebarCollapsed(false);
            setRailTab('favorites');
            flash(t('favPromptSaved'));
        }
        else {
            setError(t('favSaveFailed'));
        }
    };
    /** Turn one favorited gallery image back into a live reference (edit mode). */
    const applyFavoriteImage = async (item) => {
        const max = maxReferences;
        if (referencesRef.current.length >= max) {
            setError(t('maxReferencesExceeded', { max: String(max) }));
            return;
        }
        try {
            const blob = await fetchAttachmentBlob(item.attachment);
            const newItem = {
                id: `fav-${item.id}-${Date.now()}`,
                attachment: item.attachment,
                previewUrl: ownPreview(URL.createObjectURL(blob)),
            };
            const next = [...referencesRef.current, newItem];
            setReferences(next);
            referencesRef.current = next;
            setMode('edit');
            setError(null);
            flash(t('favRefApplied'));
        }
        catch {
            setError(t('imageLoadFailed'));
        }
    };
    const createFavFolder = async () => {
        const folder = await addFavoriteFolder('prompt', folderDraftName);
        if (folder === null) {
            flash(t('favSaveFailed'));
            return;
        }
        setFolderDraft(null);
        setFolderDraftName('');
    };
    const openPromptEditor = (fav) => {
        setEditingPrompt(fav);
        setEditPromptText(fav.text);
        setEditPromptFolder(fav.folderId ?? '');
    };
    const doMoveFavorite = (folderId) => {
        if (movingFav === null)
            return;
        void moveFavoritePrompt(movingFav.id, folderId);
    };
    const applyFavoritePrompt = (fav) => {
        setPrompt(fav.text);
        flash(t('favPromptApplied'));
    };
    const addReferenceFiles = async (fileList) => {
        if (!fileList || fileList.length === 0)
            return;
        const files = Array.from(fileList);
        const validFiles = [];
        for (const file of files) {
            if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 10 * 1024 * 1024) {
                setError(t('uploadInvalid'));
                continue;
            }
            validFiles.push(file);
        }
        if (validFiles.length === 0)
            return;
        const currentLen = referencesRef.current.length;
        const available = maxReferences - currentLen;
        if (available <= 0) {
            setError(t('maxReferencesExceeded', { max: String(maxReferences) }));
            return;
        }
        const toAdd = validFiles.slice(0, available);
        if (validFiles.length > available) {
            setError(t('maxReferencesExceeded', { max: String(maxReferences) }));
        }
        else {
            setError(null);
        }
        // Snapshot bytes now: a file picked from a temp path (screenshot, IM
        // download, removable drive) can become unreadable before generation,
        // which would fail the request with a FileReader permission error.
        const snapshotted = [];
        for (const file of toAdd) {
            try {
                const bytes = await file.arrayBuffer();
                snapshotted.push(new File([bytes], file.name, { type: file.type, lastModified: file.lastModified }));
            }
            catch {
                setError(t('uploadUnreadable'));
            }
        }
        const newItems = snapshotted.map((file, idx) => ({
            id: `upload-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
            file,
            previewUrl: ownPreview(URL.createObjectURL(file)),
        }));
        setReferences(prev => [...prev, ...newItems]);
    };
    // Apply an externally supplied reference (inspiration card) exactly once per
    // File identity; addReferenceFiles is re-created per render, so a ref guard
    // replaces it in the dependency list.
    const appliedReferenceRef = useRef(null);
    useEffect(() => {
        if (initialReference === undefined || appliedReferenceRef.current === initialReference)
            return;
        appliedReferenceRef.current = initialReference;
        void addReferenceFiles([initialReference]);
        setMode('edit');
        onInitialReferenceApplied?.();
    }, [initialReference, onInitialReferenceApplied]);
    // A handoff from a recipe is a complete reference set. Replace any
    // references restored from the previous Studio session before adding it,
    // otherwise an earlier generation can silently contaminate the new one.
    const appliedReferencesRef = useRef(null);
    useEffect(() => {
        if (initialReferences === undefined || initialReferences.length === 0 || appliedReferencesRef.current === initialReferences)
            return;
        appliedReferencesRef.current = initialReferences;
        releasePreviews(referencesRef.current.map(item => item.previewUrl));
        referencesRef.current = [];
        setReferences([]);
        void addReferenceFiles(initialReferences);
        setMode('edit');
        onInitialReferencesApplied?.();
    }, [initialReferences, onInitialReferencesApplied]);
    const removeReference = (id) => {
        const target = referencesRef.current.find(item => item.id === id);
        if (target !== undefined)
            releasePreviews([target.previewUrl]);
        setReferences(prev => prev.filter(item => item.id !== id));
    };
    const clearAllReferences = () => {
        releasePreviews(referencesRef.current.map(item => item.previewUrl));
        setReferences([]);
    };
    const continueEdit = async () => {
        if (selected === null)
            return;
        const targetItem = selected;
        const targetAttId = targetItem.attachment.attachmentId;
        const targetMax = targetItem.provider === 'dashscope' ? 3 : STUDIO_MAX_REFERENCES;
        if (referencesRef.current.some(r => r.attachment?.attachmentId === targetAttId)) {
            setMode('edit');
            changeProvider(targetItem.provider, targetItem.channel);
            return;
        }
        if (referencesRef.current.length >= targetMax) {
            setError(t('maxReferencesExceeded', { max: String(targetMax) }));
            return;
        }
        try {
            const blob = image.blob ?? await fetchAttachmentBlob(targetItem.attachment);
            if (referencesRef.current.some(r => r.attachment?.attachmentId === targetAttId)) {
                setMode('edit');
                changeProvider(targetItem.provider, targetItem.channel);
                return;
            }
            if (referencesRef.current.length >= targetMax) {
                setError(t('maxReferencesExceeded', { max: String(targetMax) }));
                return;
            }
            const independentUrl = ownPreview(URL.createObjectURL(blob));
            const newItem = {
                id: `item-${targetItem.id}-${Date.now()}`,
                attachment: targetItem.attachment,
                previewUrl: independentUrl,
            };
            const nextList = [...referencesRef.current, newItem];
            setReferences(nextList);
            referencesRef.current = nextList;
            setError(null);
            setMode('edit');
            changeProvider(targetItem.provider, targetItem.channel);
        }
        catch {
            setError(t('imageLoadFailed'));
        }
    };
    const cancelGeneration = () => { session.cancel(); };
    const toggleComparison = (enabled) => {
        setComparisonEnabled(enabled);
        setError(null);
        if (!enabled) {
            if (activeProfile !== undefined) {
                if (!activeProfile.ratioOptions.some(option => option.value === ratio))
                    setRatio(activeProfile.defaultRatio);
                if (!activeProfile.qualityOptions.some(option => option.value === quality))
                    setQuality(activeProfile.defaultQuality);
            }
            return;
        }
        if (config === null)
            return;
        const eligible = comparisonProfiles.filter(row => mode !== 'edit' || row.provider === 'comfyui' && provider === 'comfyui' && row.model === requestModel
            || referencesRef.current.length <= comparisonReferenceLimit([row]));
        const initial = initialComparisonProviders(eligible, provider, channel, mode, requestModel);
        setComparisonProviderKeys(initial);
        if (!['1:1', '3:2', '2:3', '16:9', '9:16'].includes(ratio))
            setRatio('1:1');
        if (!['standard', '512', '1K', '2K', '4K'].includes(quality))
            setQuality('1K');
    };
    const toggleComparisonProvider = (targetKey) => {
        if (mode === 'edit' && !comparisonProviderKeys.includes(targetKey)) {
            const candidate = comparisonProfiles.find(row => comparisonTargetKey(row) === targetKey);
            if (!candidate)
                return;
            const next = [...selectedComparisonProfiles, candidate];
            if (!comparisonReferencesCompatible(next))
                return setError(t('comfyuiIncompatibleReferences'));
            const max = comparisonReferenceLimit(next);
            if (referencesRef.current.length > max)
                return setError(t('maxReferencesExceeded', { max: String(max) }));
        }
        setComparisonProviderKeys(current => current.includes(targetKey)
            ? current.filter(item => item !== targetKey)
            : [...current, targetKey]);
        setError(null);
    };
    const submit = async () => {
        if (isGenerating || activeProfile === undefined || waitingForComfy)
            return;
        if (prompt.trim().length === 0)
            return setError(t('needPrompt'));
        if (useGif && mode === 'edit' && references.length > 1)
            return setError(t('gifReference'));
        const gifOutput = useGif ? workbenchGifOutput(frameCount, frameDuration) : undefined;
        if (useGif && !gifOutput)
            return setError(t('invalidGif'));
        if (comparisonEnabled && comparisonTargets.length < 2)
            return setError(t('compareNeedTwo'));
        if (!comparisonEnabled && !studioProfileConfigured(activeProfile, mode)) {
            if (provider !== 'comfyui')
                return setError(t('selectConfigured'));
            return setError(activeProfile.configured ? t(mode === 'edit' ? 'comfyuiNoEditWorkflow' : 'comfyuiNoGenerateWorkflow') : t('comfyuiOffline'));
        }
        if (comparisonEnabled && mode === 'edit' && !comparisonReferencesCompatible(selectedComparisonProfiles))
            return setError(t('comfyuiIncompatibleReferences'));
        if (mode === 'edit' && references.length === 0)
            return setError(t('needReference'));
        if (mode === 'edit' && references.length > maxReferences)
            return setError(t('maxReferencesExceeded', { max: String(maxReferences) }));
        // A ComfyUI workflow fills each {{image}} input with one reference, so the count must match exactly.
        const referenceMismatch = mode !== 'edit' ? undefined : comparisonEnabled
            ? comparisonTargets.map(item => studioWorkflow(item.profile, item.profile.model)).find(workflow => workflow !== undefined && workflow.images !== references.length)
            : activeWorkflow !== undefined && activeWorkflow.images !== references.length ? activeWorkflow : undefined;
        if (referenceMismatch !== undefined)
            return setError(t('comfyuiReferencesExact', { count: String(referenceMismatch.images) }));
        // Landing rule: capture the active surface at request start. The user may
        // flip between preview and the infinite canvas while the request is in
        // flight; where they were working when they hit generate decides whether
        // results land on the canvas directly (preview trials wait for a save).
        const startedOnInfinite = canvasSurfaceRef.current === 'infinite';
        const controller = new AbortController();
        if (!session.start(controller))
            return;
        setError(null);
        // Results go through the session, so a workbench mounted when they arrive
        // shows them even if this one was left in the meantime.
        let outcome;
        // Show the batch, and write a lone success into the gallery. Comparisons
        // and multi-image batches stay opt-in via Save. Auto-save does not land
        // a preview-mode result on the infinite canvas; that still follows an
        // explicit save, or a generation that already started on the canvas.
        const publishGenerated = async (galleryEntries, comparison, requested, manyKind, generationNotice) => {
            if (controller.signal.aborted)
                return;
            if (startedOnInfinite && galleryEntries.length > 0) {
                pushTlLandings(galleryEntries.map(entry => ({
                    galleryId: entry.id,
                    attachment: entry.attachment,
                    prompt: entry.prompt,
                    provider: entry.provider,
                    model: entry.model,
                })));
            }
            const baseView = galleryEntries.length > 1
                ? { currentBatch: galleryEntries, selectedBatchIds: [galleryEntries[0].id], batchKind: manyKind, selected: galleryEntries[0] }
                : galleryEntries.length === 1
                    ? { currentBatch: null, selectedBatchIds: [], batchKind: null, selected: galleryEntries[0] }
                    : undefined;
            const view = baseView === undefined ? undefined : {
                ...baseView, canvasSurface: canvasSurfaceRef.current, zoom, fit, offset,
            };
            const resultId = view?.selected?.id;
            // Show the result before the gallery write. Cancel during that write
            // must not drop the image, and a failed write leaves it unsaved.
            const published = session.settle(controller, { view, notice: generationNotice });
            outcome = undefined;
            if (!published || resultId === undefined)
                return;
            const auto = await autoSaveStudioResult({
                comparison,
                requestedCount: requested,
                entries: galleryEntries,
                galleryIds: new Set(itemsRef.current.map(entry => entry.id)),
                save: async (entry) => (await saveGalleryEntry(entry)) ?? entry,
            });
            if (auto.error !== undefined) {
                session.revise(resultId, { error: auto.error });
                return;
            }
            if (!auto.saved)
                return;
            const savedEntry = auto.entries[0];
            const savedView = view === undefined || savedEntry === undefined ? undefined : {
                ...view,
                selected: view.selected?.id === savedEntry.id ? savedEntry : view.selected,
                currentBatch: view.currentBatch?.map(item => item.id === savedEntry.id ? savedEntry : item) ?? null,
            };
            session.revise(resultId, {
                ...(savedView === undefined ? {} : { view: savedView }),
                ...(generationNotice === undefined ? { notice: t('savedToGallery') } : {}),
            });
        };
        try {
            const referencesPayload = mode === 'edit' && references.length > 0
                ? await Promise.all(references.map(async (ref) => {
                    if (ref.attachment !== undefined) {
                        return { attachment: ref.attachment };
                    }
                    if (ref.file !== undefined) {
                        return {
                            mediaType: ref.file.type,
                            data: await fileToBase64(ref.file),
                            ...(ref.file.name ? { name: ref.file.name } : {}),
                        };
                    }
                    throw new Error('无效参考图');
                }))
                : undefined;
            if (comparisonEnabled) {
                // ComfyUI targets share one local queue and run one at a time; cloud targets run concurrently.
                const settled = await runComparisonJobs(comparisonTargets, async (target) => {
                    const response = await fetch(STUDIO_ROUTE, {
                        method: 'POST', credentials: 'same-origin', signal: controller.signal,
                        headers: { 'content-type': 'application/json' },
                        body: JSON.stringify({
                            mode,
                            provider: target.profile.provider,
                            ...(target.profile.channel === undefined ? {} : { channel: target.profile.channel }),
                            model: studioModelForMode(target.profile, mode),
                            prompt: prompt.trim(),
                            ratio: target.ratio,
                            quality: target.quality,
                            ...(target.resolution === undefined ? {} : { resolution: target.resolution }),
                            ...(target.generationQuality === undefined ? {} : { generationQuality: target.generationQuality }),
                            ...(studioWatermarkCapability(target.profile, mode).status === 'supported' ? { watermark } : {}),
                            ...(workspace?.path ? { workspaceRoot: workspace.path } : {}),
                            ...(referencesPayload === undefined ? {} : { references: referencesPayload }),
                        }),
                    });
                    const payload = await readStudioBody(response);
                    if (!response.ok || !('attachment' in payload)) {
                        throw new Error('error' in payload && payload.error ? payload.error : `${studioProfileLabel(target.profile, lang)}: ${t('generationFailed')}`);
                    }
                    return { payload, target };
                });
                if (controller.signal.aborted)
                    return;
                const successes = settled.filter(result => result.status === 'fulfilled');
                const failed = settled.length - successes.length;
                if (successes.length === 0) {
                    const firstFailure = settled.find(result => result.status === 'rejected');
                    throw firstFailure?.status === 'rejected' ? firstFailure.reason : new Error(t('generationFailed'));
                }
                const galleryEntries = successes.map(({ value }, idx) => ({
                    id: value.payload.attachment.attachmentId ? imageVersionKey(String(value.payload.attachment.attachmentId), value.payload.original) : `${value.payload.createdAt}-${idx}`,
                    attachment: value.payload.attachment,
                    prompt: value.payload.prompt,
                    provider: value.payload.provider,
                    ...(value.payload.channel === undefined ? {} : { channel: value.payload.channel }),
                    model: value.payload.model,
                    createdAt: value.payload.createdAt + idx,
                    aspectRatio: value.target.ratio,
                    imageSize: value.target.quality,
                    resolution: value.target.resolution,
                    generationQuality: value.target.generationQuality,
                    watermark: studioWatermarkCapability(value.target.profile, mode).status === 'supported' ? watermark : undefined,
                    output: value.payload.output,
                    ...(value.payload.seed === undefined ? {} : { seed: value.payload.seed }),
                    ...(value.payload.savedTo ? { savedTo: value.payload.savedTo } : {}),
                    ...(value.payload.original === undefined ? {} : { original: value.payload.original }),
                    ...(workspace?.path ? { workspacePath: workspace.path } : {}),
                    ...(workspace?.workspaceId ? { workspaceId: workspace.workspaceId } : {}),
                }));
                await publishGenerated(galleryEntries, true, comparisonTargets.length, 'multi-model', failed > 0
                    ? t('comparePartial', { success: String(successes.length), failed: String(failed) })
                    : galleryEntries.some(hasSubscriptionRatioMismatch) ? t('subscriptionRatioMismatch') : undefined);
                return;
            }
            const response = await fetch(STUDIO_ROUTE, {
                method: 'POST', credentials: 'same-origin', signal: controller.signal,
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    mode, provider, model: requestModel, prompt: prompt.trim(), ratio, quality: selectedQuality,
                    ...(activeProfile.channel === undefined ? {} : { channel: activeProfile.channel }),
                    ...(selectedResolution === undefined ? {} : { resolution: selectedResolution }),
                    ...(provider === 'openai-compat' ? { generationQuality: selectedGenerationQuality } : {}),
                    ...(watermarkCapability.status === 'supported' ? { watermark } : {}),
                    ...(gifOutput ? { output: gifOutput } : {}),
                    ...(count > 1 ? { count } : {}),
                    ...(seedLocked ? { seed: fixedSeed } : {}),
                    ...(workspace?.path ? { workspaceRoot: workspace.path } : {}),
                    ...(referencesPayload === undefined ? {} : {
                        references: referencesPayload,
                    }),
                }),
            });
            const payload = await readStudioBody(response);
            if (!response.ok || !('attachment' in payload))
                throw new Error('error' in payload && payload.error ? payload.error : t('generationFailed'));
            const generatedList = Array.isArray(payload.items) && payload.items.length > 0
                ? payload.items
                : [{
                        attachment: payload.attachment,
                        output: payload.output,
                        ...(payload.seed === undefined ? {} : { seed: payload.seed }),
                        ...(payload.savedTo ? { savedTo: payload.savedTo } : {}),
                        ...(payload.original === undefined ? {} : { original: payload.original }),
                    }];
            const galleryEntries = generatedList.map((gen, idx) => ({
                id: gen.attachment.attachmentId ? imageVersionKey(String(gen.attachment.attachmentId), gen.original) : `${payload.createdAt}-${idx}`,
                attachment: gen.attachment,
                prompt: payload.prompt,
                provider: payload.provider,
                ...(payload.channel === undefined ? {} : { channel: payload.channel }),
                model: payload.model,
                createdAt: payload.createdAt + idx,
                aspectRatio: ratio,
                imageSize: selectedQuality,
                resolution: selectedResolution,
                generationQuality: provider === 'openai-compat' ? selectedGenerationQuality : undefined,
                watermark: watermarkCapability.status === 'supported' ? watermark : undefined,
                output: gen.output,
                ...(gen.seed === undefined ? {} : { seed: gen.seed }),
                ...(gen.savedTo ? { savedTo: gen.savedTo } : {}),
                ...(gen.original === undefined ? {} : { original: gen.original }),
                ...(workspace?.path ? { workspacePath: workspace.path } : {}),
                ...(workspace?.workspaceId ? { workspaceId: workspace.workspaceId } : {}),
            }));
            await publishGenerated(galleryEntries, false, count, 'multi-image', payload.failedCount && payload.failedCount > 0
                ? t('partialSuccess', { success: String(generatedList.length), failed: String(payload.failedCount) })
                : payload.gifReturnedStill || payload.items?.some(item => item.gifReturnedStill) ? t('gifStill')
                    : galleryEntries.some(hasSubscriptionRatioMismatch) ? t('subscriptionRatioMismatch') : undefined);
        }
        catch (submitError) {
            if (controller.signal.aborted)
                return;
            outcome = { error: messageOf(submitError) };
        }
        finally {
            session.settle(controller, outcome);
        }
    };
    // Show each generation outcome once, in whichever workbench is mounted when
    // it arrives or the first one mounted after it.
    useEffect(() => {
        const outcome = sessionState.outcome;
        if (outcome === undefined || session.delivered(outcome.seq))
            return;
        session.markDelivered(outcome.seq);
        if (outcome.view !== undefined) {
            const sameResult = outcome.view.selected?.id !== undefined && outcome.view.selected.id === selected?.id;
            setCurrentBatch(outcome.view.currentBatch);
            setSelectedBatchIds(outcome.view.selectedBatchIds);
            setBatchKind(outcome.view.batchKind);
            setSelected(outcome.view.selected);
            if (!sameResult)
                resetFit();
        }
        if (outcome.error !== undefined)
            setError(outcome.error);
        if (outcome.notice !== undefined)
            flash(outcome.notice);
    }, [session, sessionState.outcome]);
    const isSelectedInGallery = useMemo(() => {
        if (selected === null)
            return false;
        return items.some(item => item.id === selected.id);
    }, [items, selected]);
    const selectedBatchItems = useMemo(() => {
        if (currentBatch === null)
            return [];
        const ids = new Set(selectedBatchIds);
        return currentBatch.filter(item => ids.has(item.id));
    }, [currentBatch, selectedBatchIds]);
    const pendingGalleryItems = useMemo(() => {
        const galleryIds = new Set(items.map(item => item.id));
        const targets = currentBatch === null ? (selected === null ? [] : [selected]) : selectedBatchItems;
        return targets.filter(item => !galleryIds.has(item.id));
    }, [currentBatch, items, selected, selectedBatchItems]);
    const saveButtonLabel = currentBatch !== null
        ? pendingGalleryItems.length > 0
            ? t('saveSelected', { count: String(pendingGalleryItems.length) })
            : selectedBatchItems.length === 0 ? t('saveSelected', { count: '0' }) : t('inGallery')
        : pendingGalleryItems.length > 0 ? t('saveToGallery') : (selected !== null ? t('inGallery') : t('saveToGallery'));
    const saveSelectionComplete = currentBatch === null
        ? pendingGalleryItems.length === 0
        : selectedBatchItems.length > 0 && pendingGalleryItems.length === 0;
    const saveGalleryEntry = async (item) => {
        const workspaceRoot = workspace?.path || config?.workspaceRoot;
        const token = session.beginSave(item.id);
        try {
            const saved = await saveStudioGalleryEntry(item, {
                ...(workspaceRoot ? { workspaceRoot } : {}),
                ...(workspace?.workspaceId ? { workspaceId: workspace.workspaceId } : {}),
                writeWorkspace: async (entry, root) => {
                    const res = await fetch(SAVE_WORKSPACE_ROUTE, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'content-type': 'application/json' },
                        body: JSON.stringify({
                            attachment: entry.attachment,
                            ...(entry.original ? { original: entry.original } : {}),
                            ...(root ? { workspaceRoot: root } : {}),
                        }),
                    });
                    if (!res.ok)
                        return undefined;
                    const data = await res.json();
                    return data.savedTo;
                },
                persist: async (record) => session.resultDropped(token) ? true : persistGalleryRecord(record),
                failureMessage: t('gallerySaveFailed'),
            });
            const dropped = session.resultDropped(token);
            session.endSave(item.id, token, !dropped);
            return dropped ? null : saved;
        }
        catch (error) {
            session.endSave(item.id, token, false);
            throw error;
        }
    };
    const handleSaveToGallery = async () => {
        if (selected === null)
            return;
        if (currentBatch !== null && selectedBatchItems.length === 0)
            return setError(t('needSelectResult'));
        if (pendingGalleryItems.length === 0)
            return;
        const activeId = selected.id;
        const settled = await Promise.allSettled(pendingGalleryItems.map(saveGalleryEntry));
        const saved = settled.flatMap(result => result.status === 'fulfilled' && result.value !== null ? [result.value] : []);
        if (saved.length === 0) {
            const failed = settled.find(result => result.status === 'rejected');
            if (failed === undefined)
                return;
            setError(failed.status === 'rejected' ? messageOf(failed.reason) : t('generationFailed'));
            return;
        }
        const savedById = new Map(saved.map(item => [item.id, item]));
        const live = viewRef.current;
        showView({
            selected: live.selected?.id === activeId ? (savedById.get(activeId) ?? live.selected) : live.selected,
            currentBatch: live.currentBatch?.map(item => savedById.get(item.id) ?? item) ?? null,
            selectedBatchIds: live.selectedBatchIds,
            batchKind: live.batchKind,
        });
        setError(null);
        // Saving is the "keep this" signal: land the saved images on the infinite
        // canvas even if they were generated in preview mode (dedupe keeps
        // already-landed ones from duplicating).
        pushTlLandings(saved.map(item => ({
            galleryId: item.id,
            attachment: item.attachment,
            prompt: item.prompt,
            provider: item.provider,
            model: item.model,
        })));
        flash(saved.length > 1 ? t('savedSelected', { count: String(saved.length) }) : t('savedToGallery'));
    };
    const handleConfirmDelete = async () => {
        if (selected === null)
            return;
        const idToDelete = selected.id;
        const attachmentId = selected.attachment.attachmentId;
        const savedPath = selected.savedTo;
        session.dropResult(idToDelete);
        const tombstone = studioDeleteNeedsTombstone(isSelectedInGallery, session.saveStored(idToDelete));
        const remaining = currentBatch?.filter(item => item.id !== idToDelete) ?? null;
        const previousView = { selected, currentBatch, selectedBatchIds, batchKind, canvasSurface, zoom, fit, offset };
        const nextView = {
            ...(currentBatch === null
                ? { currentBatch: null, selected: null, selectedBatchIds: selectedBatchIds.filter(id => id !== idToDelete), batchKind }
                : remaining !== null && remaining.length > 1
                    ? { currentBatch: remaining, selected: remaining[0], selectedBatchIds: selectedBatchIds.filter(id => id !== idToDelete), batchKind }
                    : remaining !== null && remaining.length === 1
                        ? { currentBatch: null, selected: remaining[0], selectedBatchIds: selectedBatchIds.filter(id => id !== idToDelete), batchKind }
                        : { currentBatch: null, selected: null, selectedBatchIds: [], batchKind }),
            canvasSurface, zoom, fit, offset,
        };
        // Block an in-flight save from putting this image back. The prepared view
        // stays in the session if the workbench unmounts before this finishes.
        session.prepareDelete(nextView);
        setShowDeleteModal(false);
        try {
            if (deleteWorkspaceFiles && typeof savedPath === 'string' && savedPath.trim().length > 0) {
                const res = await fetch(DELETE_ROUTE, {
                    method: 'POST', credentials: 'same-origin',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ paths: [savedPath] }),
                });
                if (!res.ok) {
                    throw new Error(`删除请求网络异常 (${res.status})`);
                }
                const data = await res.json().catch(() => null);
                if (!data || data.ok === false || (Array.isArray(data.failedFiles) && data.failedFiles.length > 0)) {
                    const reason = data?.failedFiles?.[0]?.error || '工作区文件删除失败';
                    throw new Error(reason);
                }
            }
            if (tombstone)
                await deleteGalleryItem(idToDelete);
            evictAttachmentCache(attachmentId);
            const owns = studioDeleteStillOwns(session.view(), nextView);
            if (owns && aliveRef.current) {
                showView(nextView);
                flash(t('deletedToast'));
            }
            session.finishDelete();
        }
        catch (delError) {
            const owns = studioDeleteStillOwns(session.view(), nextView);
            if (owns) {
                session.restoreResult(idToDelete);
                viewRef.current = previousView;
                session.keepView(previousView);
                if (aliveRef.current)
                    setError(messageOf(delError));
            }
            session.finishDelete();
        }
    };
    const copySelected = async () => {
        if (selected === null)
            return;
        const item = selected;
        const fallbackBlob = image.blob;
        const useOriginal = item.original !== undefined && item.original.mediaType !== 'image/gif';
        if (!useOriginal && fallbackBlob === null)
            return;
        const targetOrFallback = (delivered) => {
            const target = delivered ?? fallbackBlob;
            if (target === null)
                throw new Error('No image is available to copy');
            return target;
        };
        const targetPromise = useOriginal
            ? fetchGalleryItemBlob(item).then(targetOrFallback, () => targetOrFallback(null))
            : Promise.resolve(targetOrFallback(null));
        const ok = await copyImageBlob(targetPromise);
        flash(ok ? t('copiedImage') : t('copyFailed'));
    };
    const downloadSelected = () => {
        if (selected === null)
            return;
        const item = selected;
        if (item.original === undefined || item.original.mediaType === 'image/gif') {
            if (image.url === null)
                return;
            downloadBlobUrl(image.url, `dsh-${item.provider}-${item.id.slice(-8)}.${extension(item.attachment.mediaType)}`);
            return;
        }
        const displayBlob = image.blob;
        void (async () => {
            const blob = await fetchGalleryItemBlob(item).catch(() => displayBlob);
            if (blob === null) {
                if (image.url !== null)
                    downloadBlobUrl(image.url, `dsh-${item.provider}-${item.id.slice(-8)}.${extension(item.attachment.mediaType)}`);
                return;
            }
            const url = URL.createObjectURL(blob);
            try {
                downloadBlobUrl(url, `dsh-${item.provider}-${item.id.slice(-8)}.${extensionFor(blob.type || item.attachment.mediaType)}`);
            }
            finally {
                URL.revokeObjectURL(url);
            }
        })();
    };
    const toggleFavorite = async () => {
        if (selected === null)
            return;
        const targetId = selected.id;
        if (isSelectedInGallery) {
            const nextFav = await toggleFavoriteGalleryItem(targetId);
            setSelected(curr => (curr !== null && curr.id === targetId ? { ...curr, isFavorite: nextFav } : curr));
            if (currentBatch) {
                setCurrentBatch(prev => prev ? prev.map(i => i.id === targetId ? { ...i, isFavorite: nextFav } : i) : null);
            }
            flash(nextFav ? t('favoriteAdded') : t('favoriteRemoved'));
        }
        else {
            const nextFav = !selected.isFavorite;
            if (!nextFav) {
                // Un-favoriting an unsaved preview only reverts the in-memory heart.
                setSelected(curr => (curr !== null && curr.id === targetId ? { ...curr, isFavorite: false } : curr));
                if (currentBatch) {
                    setCurrentBatch(prev => prev ? prev.map(i => i.id === targetId ? { ...i, isFavorite: false } : i) : null);
                }
                flash(t('favoriteRemoved'));
                return;
            }
            // Favoriting an unsaved preview must persist it for real: save the
            // record first, and only light the heart after the gallery write
            // succeeded (so a failed write cannot silently drop the favorite).
            try {
                const updated = await saveGalleryEntry({ ...selected, isFavorite: true });
                if (updated === null)
                    return;
                setSelected(curr => (curr !== null && curr.id === targetId ? updated : curr));
                if (currentBatch) {
                    setCurrentBatch(prev => prev ? prev.map(i => i.id === targetId ? updated : i) : prev);
                }
                flash(t('favoriteAdded'));
            }
            catch (err) {
                setError(err instanceof Error ? err.message : t('gallerySaveFailed'));
            }
        }
    };
    const stepLightbox = (delta) => {
        if (!currentBatch || currentBatch.length <= 1 || selected === null)
            return;
        const currIdx = currentBatch.findIndex(i => i.id === selected.id);
        if (currIdx === -1)
            return;
        const nextIdx = (currIdx + delta + currentBatch.length) % currentBatch.length;
        showView({ selected: currentBatch[nextIdx], currentBatch, selectedBatchIds, batchKind });
    };
    useEffect(() => {
        if (!lightboxOpen || !currentBatch || currentBatch.length <= 1)
            return;
        const onKeyDown = (e) => {
            if (e.key === 'ArrowLeft')
                stepLightbox(-1);
            else if (e.key === 'ArrowRight')
                stepLightbox(1);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [lightboxOpen, currentBatch, selected]);
    // After commit: an interrupted render must not expose handlers that close
    // over an uncommitted reference limit to the already-rendered rail.
    useLayoutEffect(() => {
        railActionsRef.current = {
            select: selectItem,
            favorite: item => { void applyFavoriteImage(item); },
            toast: flash,
        };
    });
    return (_jsxs("section", { ref: workbenchRootRef, className: isInfinite ? 'dsh-ig-workbench is-infinite' : 'dsh-ig-workbench', "aria-label": t('title'), children: [_jsxs("div", { className: `dsh-ig-workbench-grid ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''} ${effectiveGenerateCollapsed ? 'is-generate-collapsed' : ''} ${railSlim && !sidebarCollapsed ? 'is-rail-slim' : ''}`, children: [(isInfinite ? recent.open : !sidebarCollapsed) && (_jsx(FloatingFocusManager, { context: recent.context, modal: false, disabled: !isInfinite, children: _jsxs("aside", { ...(isInfinite ? recent.panel : {}), "aria-label": t('recent'), className: "dsh-ig-recent-panel", children: [_jsxs("div", { className: "dsh-ig-panel-title", children: [!railSlim && (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '8px' }, children: [_jsx("span", { children: railTab === 'recent' ? t('recent') : t('railTabFavorites') }), _jsx("span", { className: "dsh-ig-count-badge", children: railTab === 'recent' ? items.length : (items.filter(item => item.isFavorite).length + favPrompts.length) })] })), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '2px' }, children: [_jsx("button", { type: "button", className: "dsh-ig-collapse-btn dsh-ig-slim-toggle", onClick: () => {
                                                        railToggledByUserRef.current = true;
                                                        if (!railSlim && railTab === 'favorites')
                                                            setRailTab('recent');
                                                        setRailSlim(!railSlim);
                                                    }, title: railSlim ? t('expandRail') : t('slimRail'), children: railSlim ? _jsx(ChevronRight, { size: 15 }) : _jsx(ChevronLeft, { size: 15 }) }), isInfinite && _jsx("button", { type: "button", className: "dsh-ig-collapse-btn", "aria-label": t('close'), onClick: () => recent.setOpen(false), children: _jsx(X, { size: 15 }) })] })] }), _jsxs("div", { className: "dsh-ig-rail-tabs", role: "tablist", children: [_jsx("button", { type: "button", role: "tab", "aria-selected": railTab === 'recent', className: `dsh-ig-rail-tab ${railTab === 'recent' ? 'is-active' : ''}`, onClick: () => setRailTab('recent'), children: t('railTabRecent') }), _jsx("button", { type: "button", role: "tab", "aria-selected": railTab === 'favorites', className: `dsh-ig-rail-tab ${railTab === 'favorites' ? 'is-active' : ''}`, onClick: () => { setRailTab('favorites'); setRailSlim(false); }, children: t('railTabFavorites') })] }), railTab === 'recent' && isInfinite && items.length > 0 ? (_jsx(CanvasRecentGrid, { rows: items, children: item => _jsx(RecentItem, { item: item, active: selected?.id === item.id, mode: "select", lang: lang, actions: railActions }, item.id) })) : railTab === 'recent' ? (_jsxs("div", { className: "dsh-ig-recent-scroll", children: [items.length === 0 ? _jsxs("div", { className: "dsh-ig-recent-empty", children: [_jsx(ImagePlus, { size: 22 }), _jsx("span", { children: t('empty') })] }) : displayItems.map(item => _jsx(RecentItem, { item: item, active: selected?.id === item.id, mode: "select", lang: lang, actions: railActions }, item.id)), items.length > visibleLimit && (_jsx("button", { type: "button", className: "dsh-ig-load-more", onClick: () => setVisibleLimit(l => l + 30), children: t('loadMore', { n: String(items.length - visibleLimit) }) }))] })) : (_jsxs("div", { className: "dsh-ig-fav-scroll", children: [_jsx("div", { className: "dsh-ig-fav-section-label", children: _jsx("span", { children: t('favImages') }) }), (() => {
                                            const list = items.filter(item => item.isFavorite);
                                            if (list.length === 0)
                                                return _jsxs("div", { className: "dsh-ig-fav-empty", children: [_jsx(ImagePlus, { size: 18 }), _jsx("span", { children: t('favEmptyImages') })] });
                                            return (_jsxs(_Fragment, { children: [_jsx("div", { className: "dsh-ig-fav-grid", children: list.slice(0, favoriteLimit).map(item => (_jsx(RecentItem, { item: item, active: false, mode: "favorite", lang: lang, actions: railActions }, item.id))) }), list.length > favoriteLimit && (_jsx("button", { type: "button", className: "dsh-ig-load-more", onClick: () => setFavoriteLimit(limit => limit + 60), children: t('loadMore', { n: String(list.length - favoriteLimit) }) }))] }));
                                        })(), _jsxs("div", { className: "dsh-ig-fav-section-label", children: [_jsx("span", { children: t('favPrompts') }), _jsx("button", { type: "button", className: "dsh-ig-fav-folder-add", onClick: () => { setFolderDraft({ kind: 'prompt' }); setFolderDraftName(''); }, title: t('favNewFolder'), children: "\uFF0B" })] }), _jsx(FavoriteFolderBar, { folders: favFolders.filter(folder => folder.kind === 'prompt'), active: activePromptFolder, onSelect: id => setActivePromptFolder(id === activePromptFolder ? '' : id), onDelete: id => void deleteFavoriteFolder(id), deleteLabel: t('favDeleteFolder') }), folderDraft?.kind === 'prompt' && (_jsxs("div", { className: "dsh-ig-fav-folder-draft", children: [_jsx("input", { value: folderDraftName, placeholder: t('favFolderPlaceholder'), onChange: e => setFolderDraftName(e.target.value), onKeyDown: e => { if (e.key === 'Enter')
                                                        void createFavFolder(); } }), _jsx("button", { type: "button", onClick: () => void createFavFolder(), children: t('favCreate') }), _jsx("button", { type: "button", onClick: () => setFolderDraft(null), children: t('favCancel') })] })), (() => {
                                            const list = favPrompts.filter(fav => activePromptFolder === '' || fav.folderId === activePromptFolder);
                                            if (list.length === 0)
                                                return _jsxs("div", { className: "dsh-ig-fav-empty", children: [_jsx(PencilLine, { size: 18 }), _jsx("span", { children: t('favEmptyPrompts') })] });
                                            return _jsx("div", { className: "dsh-ig-fav-prompts", children: list.map(fav => (_jsxs("div", { className: "dsh-ig-fav-prompt", children: [_jsx("button", { type: "button", className: "dsh-ig-fav-prompt-text", title: fav.text, onClick: () => openPromptEditor(fav), children: fav.text }), _jsx("button", { type: "button", className: "dsh-ig-fav-del", title: t('remove'), onClick: () => void deleteFavoritePrompt(fav.id), children: _jsx(X, { size: 11 }) })] }, fav.id))) });
                                        })()] }))] }) })), (editingPrompt !== null || movingFav !== null) && (_jsx("div", { className: "dsh-ig-fav-dialog-wrap", onClick: () => { setEditingPrompt(null); setMovingFav(null); }, children: _jsxs("div", { className: "dsh-ig-fav-dialog", onClick: e => e.stopPropagation(), children: [editingPrompt !== null && (_jsxs(_Fragment, { children: [_jsx("div", { className: "dsh-ig-fav-dialog-title", children: t('favEditPrompt') }), _jsx("textarea", { className: "dsh-ig-fav-dialog-textarea", value: editPromptText, placeholder: t('favEditPromptPlaceholder'), onChange: e => setEditPromptText(e.target.value), rows: 5 }), _jsxs("label", { className: "dsh-ig-fav-dialog-folder-label", children: [t('favFolder'), _jsxs("select", { value: editPromptFolder, onChange: e => setEditPromptFolder(e.target.value), children: [_jsx("option", { value: "", children: t('favNoFolder') }), favFolders.filter(folder => folder.kind === 'prompt').map(folder => _jsx("option", { value: folder.id, children: folder.name }, folder.id))] })] }), _jsxs("div", { className: "dsh-ig-fav-dialog-actions", children: [_jsx("button", { type: "button", className: "is-primary", onClick: () => { void updateFavoritePrompt(editingPrompt.id, editPromptText).then(ok => { if (ok)
                                                        void moveFavoritePrompt(editingPrompt.id, editPromptFolder === '' ? undefined : editPromptFolder); }); setEditingPrompt(null); }, children: t('favSave') }), _jsx("button", { type: "button", onClick: () => { applyFavoritePrompt({ ...editingPrompt, text: editPromptText }); setEditingPrompt(null); }, children: t('favUse') }), _jsx("button", { type: "button", onClick: () => { setMovingFav({ kind: 'prompt', id: editingPrompt.id, folderId: editingPrompt.folderId }); setEditingPrompt(null); }, children: t('favMove') }), _jsx("button", { type: "button", onClick: () => setEditingPrompt(null), children: t('favCancel') })] })] })), editingPrompt === null && movingFav !== null && (_jsxs(_Fragment, { children: [_jsx("div", { className: "dsh-ig-fav-dialog-title", children: t('favMoveTo') }), _jsxs("div", { className: "dsh-ig-fav-dialog-folders", children: [_jsx("button", { type: "button", onClick: () => { void doMoveFavorite(undefined); setMovingFav(null); }, children: t('favNoFolder') }), favFolders.filter(folder => folder.kind === movingFav.kind).map(folder => (_jsx("button", { type: "button", className: movingFav.folderId === folder.id ? 'is-current' : '', onClick: () => { void doMoveFavorite(folder.id); setMovingFav(null); }, children: folder.name }, folder.id)))] }), _jsx("div", { className: "dsh-ig-fav-dialog-actions", children: _jsx("button", { type: "button", onClick: () => setMovingFav(null), children: t('favCancel') }) })] }))] }) })), _jsxs("main", { ref: canvasColumnRef, className: "dsh-ig-canvas-column", children: [canvasSurface === 'infinite' && showInfiniteCanvasHint && !canvasHintDismissed && (_jsxs("div", { className: "dsh-ig-canvas-hint", children: [_jsx(Info, { size: 14 }), _jsx("span", { children: t('infiniteCanvasHint') }), _jsx("button", { type: "button", onClick: dismissCanvasHint, title: t('close'), "aria-label": t('close'), children: _jsx(X, { size: 13 }) })] })), _jsxs("div", { ref: canvasToolbarRef, className: `dsh-ig-canvas-toolbar${canvasToolbarCompact ? ' is-compact' : ''}`, children: [_jsxs("div", { className: "dsh-ig-canvas-toolbar-left", children: [isInfinite ? (_jsxs("button", { type: "button", ...recent.trigger, title: t('expandSidebar'), "aria-label": t('recent'), children: [_jsx(PanelLeft, { size: 15 }), _jsx("span", { children: t('recent') })] })) : sidebarCollapsed && (_jsxs("button", { type: "button", onClick: () => { railToggledByUserRef.current = true; setSidebarCollapsed(false); }, title: t('expandSidebar'), children: [_jsx(PanelLeft, { size: 14 }), _jsx("span", { children: t('recent') })] })), _jsx("div", { className: `dsh-ig-status-badge-wrap${isInfinite ? ' is-click-only' : ''}${picker.open ? ' is-open' : ''}`, children: canvasSurface === 'infinite' ? (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: "dsh-ig-status-badge", ...picker.trigger, disabled: !config, title: pickLocaleText(lang, { zh: '选择擦除 / 局部重绘模型', en: 'Choose erase / redraw model' }), children: [_jsx("span", { className: `dsh-ig-status-dot ${studioProfileConfigured(activeProfile, 'edit') ? 'is-ready' : 'is-muted'}` }), _jsx("span", { className: "dsh-ig-status-text", children: activeProfile && studioProfileConfigured(activeProfile, 'edit')
                                                                        ? studioProfileLabel(activeProfile, lang)
                                                                        : pickLocaleText(lang, { zh: '无可用编辑渠道', en: 'No edit channel' }) }), _jsx(ChevronDown, { size: 11, className: "dsh-ig-status-arrow" })] }), picker.open && config !== null && (() => {
                                                            const editableProviders = config.providers.filter(p => studioProfileConfigured(p, 'edit'));
                                                            return (_jsx(FloatingFocusManager, { context: picker.context, modal: false, children: _jsxs("div", { ...picker.panel, className: "dsh-ig-status-popover is-canvas-picker", "aria-label": pickLocaleText(lang, { zh: '擦除 / 重绘模型', en: 'Erase & Redraw Model' }), children: [_jsxs("div", { className: "dsh-ig-status-popover-title", children: [_jsx("span", { children: pickLocaleText(lang, { zh: '擦除 / 重绘模型', en: 'Erase & Redraw Model' }) }), onOpenSettings !== undefined && (_jsx("button", { type: "button", className: "dsh-ig-status-config-link", onClick: () => {
                                                                                        picker.setOpen(false);
                                                                                        onOpenSettings();
                                                                                    }, children: pickLocaleText(lang, { zh: '去配置模型', en: 'Configure' }) }))] }), editableProviders.length === 0 ? (_jsx("div", { className: "dsh-ig-status-empty", children: pickLocaleText(lang, { zh: '暂无已配置的可编辑模型', en: 'No configured editing models' }) })) : (_jsx("ul", { className: "dsh-ig-status-list", children: editableProviders.map(p => {
                                                                                const key = studioTargetKey(p.provider, p.channel);
                                                                                const isActive = activeProfile !== undefined && studioTargetKey(activeProfile.provider, activeProfile.channel) === key;
                                                                                const tagText = isActive
                                                                                    ? pickLocaleText(lang, { zh: '当前', en: 'Active' })
                                                                                    : isSubscriptionProvider(p.provider) ? t('subSignedIn') : t('configured');
                                                                                return (_jsx("li", { className: "is-picker-item", children: _jsxs("button", { type: "button", "aria-pressed": isActive, className: `dsh-ig-status-item-btn is-configured${isActive ? ' is-active' : ''}`, onClick: () => {
                                                                                            applyProvider(p, providerParamsRef.current[key]);
                                                                                            setProviderConfirmed(true);
                                                                                            picker.setOpen(false);
                                                                                        }, children: [_jsxs("div", { className: "dsh-ig-status-item-name", children: [_jsx("strong", { children: studioProfileLabel(p, lang) }), _jsx("small", { children: studioModelForMode(p, 'edit') })] }), _jsx("span", { className: "dsh-ig-status-item-tag", children: tagText })] }) }, key));
                                                                            }) }))] }) }));
                                                        })()] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "dsh-ig-status-badge", title: configuredCount > 0
                                                                ? (subscriptionSignedInCount > 0
                                                                    ? t('configuredSplit', { api: String(apiConfiguredCount), sub: String(subscriptionSignedInCount) })
                                                                    : t('configuredCount', { count: String(apiConfiguredCount) }))
                                                                : t('unconfiguredStatus'), children: [_jsx("span", { className: `dsh-ig-status-dot ${configuredCount > 0 ? 'is-ready' : 'is-muted'}` }), _jsx("span", { className: "dsh-ig-status-text", children: configuredCount > 0
                                                                        ? (subscriptionSignedInCount > 0
                                                                            ? t('configuredSplit', { api: String(apiConfiguredCount), sub: String(subscriptionSignedInCount) })
                                                                            : t('configuredCount', { count: String(apiConfiguredCount) }))
                                                                        : t('unconfiguredStatus') }), _jsx(ChevronDown, { size: 11, className: "dsh-ig-status-arrow" })] }), config !== null && (_jsxs("div", { className: "dsh-ig-status-popover", children: [_jsx("div", { className: "dsh-ig-status-popover-title", children: t('providerStatus') }), _jsx("ul", { className: "dsh-ig-status-list", children: config.providers.map(p => (_jsxs("li", { className: studioProfileConfigured(p, mode) ? 'is-configured' : 'is-missing', children: [_jsxs("div", { className: "dsh-ig-status-item-name", children: [_jsx("strong", { children: studioProfileLabel(p, lang) }), _jsx("small", { children: studioModelForMode(p, mode) })] }), _jsx("span", { className: "dsh-ig-status-item-tag", children: isSubscriptionProvider(p.provider)
                                                                                    ? (studioProfileConfigured(p, mode) ? t('subSignedIn') : t('subSignedOut'))
                                                                                    : p.provider === 'comfyui' && !studioProfileConfigured(p, mode) ? comfyStatus
                                                                                        : (studioProfileConfigured(p, mode) ? t('configured') : t('unconfigured')) })] }, studioTargetKey(p.provider, p.channel)))) })] }))] })) })] }), _jsx("div", { className: "dsh-ig-canvas-toolbar-center", children: canvasSurface === 'preview' && (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: fit ? 'is-active' : '', onClick: resetFit, children: [t('fit'), " ", _jsx(ChevronDown, { size: 13 })] }), _jsx("button", { type: "button", onClick: () => { setFit(false); setZoom(value => Math.max(25, value - 25)); }, title: "Zoom out", children: _jsx(ZoomOut, { size: 16 }) }), _jsx("span", { className: "dsh-ig-zoom-display", children: fit ? 'AUTO' : `${Math.round(zoom)}%` }), _jsx("button", { type: "button", onClick: () => { setFit(false); setZoom(value => Math.min(500, value + 25)); }, title: "Zoom in", children: _jsx(ZoomIn, { size: 16 }) })] })) }), _jsxs("div", { className: "dsh-ig-canvas-toolbar-right", children: [canvasSurface === 'infinite' && (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", onClick: () => { autoLayoutStudioCanvases(); }, title: pickLocaleText(lang, { zh: '自动整理排版 (L)', en: 'Auto layout (L)' }), children: [_jsx(LayoutGrid, { size: 14 }), _jsx("span", { children: pickLocaleText(lang, { zh: '整理排版', en: 'Auto layout' }) }), _jsx("kbd", { className: "ig-key", "aria-hidden": "true", children: "L" })] }), _jsxs("button", { type: "button", onClick: () => setShowClearCanvasModal(true), title: t('clearCanvas'), children: [_jsx(Trash2, { size: 14 }), _jsx("span", { children: t('clearCanvas') })] })] })), canvasSurface === 'preview' && selected !== null && (_jsxs("button", { type: "button", onClick: startNew, title: t('newGeneration'), children: [_jsx(Plus, { size: 13 }), _jsx("span", { children: t('newGeneration') })] })), canvasSurface === 'preview' && (_jsx("button", { type: "button", onClick: () => setLightboxOpen(true), title: t('fullscreen'), disabled: selected === null, children: _jsx(Expand, { size: 16 }) })), canvasSurface === 'preview' && generateCollapsed && (_jsxs("button", { type: "button", onClick: () => { setGenerateCollapsed(false); }, title: t('expandGenerate'), children: [_jsx(PanelRight, { size: 14 }), _jsx("span", { children: t('generatePanel') })] }))] })] }), canvasSurface === 'infinite' ? (_jsx(StudioCanvas, { lang: lang, editTarget: canvasEraseTarget, studioConfig: config, workspaceId: workspace?.workspaceId, workspaceReady: workspace?.workspaceId !== undefined || !configLoading, workspacePath: workspace?.path, onSendToVideo: onSendToVideo, onSendFramesToVideo: onSendFramesToVideo, onOpenVideoInStudio: onOpenVideoInStudio, onSendToStudioEdit: onSendToStudioEdit, onOpenSettings: onOpenSettings, onToast: flash })) : (_jsx("div", { className: `dsh-ig-canvas ${isDragging ? 'is-dragging' : ''}`, ref: canvasRef, onMouseDown: handleCanvasMouseDown, onDoubleClick: resetFit, children: isGenerating ? (_jsxs("div", { className: "dsh-ig-generating-state", children: [_jsx("div", { className: "dsh-ig-generation-orbit", children: _jsx(Sparkles, { size: 28 }) }), _jsx("strong", { children: comparisonEnabled ? t('comparing', { count: String(comparisonTargets.length) }) : count > 1 ? t('generatingCount', { count: String(count) }) : t('generating') }), _jsx("span", { children: comparisonEnabled ? comparisonTargets.map(target => studioProfileLabel(target.profile, lang)).join(' · ') : `${activeProfile === undefined ? '' : studioProfileLabel(activeProfile, lang)} · ${requestModel}` }), _jsx("span", { className: "dsh-ig-generating-elapsed", children: t('generatingElapsed', { seconds: String(generateElapsed) }) }), generateElapsed >= 15 && _jsx("span", { className: "dsh-ig-generating-hint", children: t('generatingHint') })] })) : currentBatch && currentBatch.length > 1 ? (_jsx("div", { className: "dsh-ig-canvas-cluster", "data-count": currentBatch.length, style: {
                                        transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom / 100})`,
                                        transformOrigin: 'center center',
                                        transition: isDragging ? 'none' : 'transform 0.08s ease-out',
                                    }, children: currentBatch.map((batchItem, index) => (_jsx(BatchCanvasItem, { item: batchItem, index: index, badge: batchKind === 'multi-model' ? batchItem.model : undefined, isActive: selected?.id === batchItem.id, isChecked: selectedBatchIds.includes(batchItem.id), onSelect: () => {
                                            if (hasDraggedRef.current || currentBatch === null)
                                                return;
                                            const nextIds = selectedBatchIds.includes(batchItem.id)
                                                ? selectedBatchIds.filter(id => id !== batchItem.id)
                                                : [...selectedBatchIds, batchItem.id];
                                            showView({ selected: batchItem, currentBatch, selectedBatchIds: nextIds, batchKind });
                                        } }, batchItem.id))) })) : selected === null ? (_jsxs("div", { className: "dsh-ig-canvas-empty", children: [_jsx(ImagePlus, { size: 36 }), _jsx("span", { children: t('selectHistory') }), items.length > 0 && (_jsx("div", { className: "dsh-ig-canvas-quick-row", children: items.slice(0, 4).map(item => (_jsx("button", { type: "button", className: "dsh-ig-canvas-quick", title: item.prompt, onClick: () => selectItem(item), children: _jsx("img", { src: thumbUrlFor(item.attachment), alt: item.prompt, draggable: false }) }, item.id))) }))] })) : image.loading ? (_jsxs(_Fragment, { children: [_jsx("img", { className: "dsh-ig-canvas-thumb", src: thumbUrlFor(selected.attachment), alt: selected.prompt, draggable: false, style: {
                                                ...(selected.attachment.width && selected.attachment.height
                                                    ? { width: String(selected.attachment.width) + 'px', height: String(selected.attachment.height) + 'px' }
                                                    : {}),
                                                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom / 100})`,
                                                transformOrigin: 'center center',
                                                transition: isDragging ? 'none' : 'transform 0.08s ease-out',
                                            } }), _jsxs("div", { className: "dsh-ig-canvas-loading-pill", children: [_jsx(LoaderCircle, { className: "dsh-ig-spin", size: 16 }), _jsx("span", { children: t('loading') })] })] })) : image.url !== null ? (_jsx("img", { src: image.url, alt: selected.prompt, draggable: false, onClick: handleImageClick, style: {
                                        transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom / 100})`,
                                        transformOrigin: 'center center',
                                        transition: isDragging ? 'none' : 'transform 0.08s ease-out',
                                    } }, selected.id)) : (_jsxs("div", { className: "dsh-ig-canvas-empty", children: [_jsx(ImagePlus, { size: 32 }), _jsx("span", { children: t('imageLoadFailed') })] })) })), selected !== null && canvasSurface === 'preview' && _jsxs(_Fragment, { children: [_jsxs("div", { className: "dsh-ig-result-strip", children: [_jsx("span", { children: t('result') }), _jsxs("div", { children: [_jsxs("button", { type: "button", onClick: () => void continueEdit(), children: [_jsx(PencilLine, { size: 15 }), t('continueEdit')] }), _jsxs("button", { type: "button", onClick: () => prepareRegeneration(selected), children: [_jsx(RefreshCw, { size: 15 }), t('regenerate')] })] })] }), _jsxs("div", { className: "dsh-ig-result-actions", children: [_jsx("p", { children: selected.prompt }), _jsxs("div", { children: [_jsxs("button", { type: "button", className: `dsh-ig-save-gallery-btn ${saveSelectionComplete ? 'is-saved' : ''}`, onClick: () => void handleSaveToGallery(), title: saveButtonLabel, "aria-label": saveButtonLabel, disabled: saveSelectionComplete, children: [saveSelectionComplete ? _jsx(Check, { size: 15 }) : _jsx(BookmarkPlus, { size: 15 }), _jsx("span", { children: saveButtonLabel })] }), _jsxs("button", { type: "button", onClick: () => void toggleFavorite(), title: selected.isFavorite ? t('favorited') : t('favorite'), "aria-label": selected.isFavorite ? t('favorited') : t('favorite'), children: [_jsx(Heart, { size: 15, fill: selected.isFavorite ? '#ef4444' : 'none', color: selected.isFavorite ? '#ef4444' : 'currentColor' }), _jsx("span", { children: selected.isFavorite ? t('favorited') : t('favorite') })] }), _jsxs("button", { type: "button", title: t('copy'), "aria-label": t('copy'), onClick: () => void copySelected(), children: [_jsx(Clipboard, { size: 15 }), _jsx("span", { children: t('copy') })] }), _jsxs("button", { type: "button", title: t('download'), "aria-label": t('download'), onClick: downloadSelected, children: [_jsx(Download, { size: 15 }), _jsx("span", { children: t('download') })] }), _jsxs("button", { type: "button", title: t('remove'), "aria-label": t('remove'), onClick: () => setShowDeleteModal(true), children: [_jsx(Trash2, { size: 15 }), _jsx("span", { children: t('remove') })] })] })] }), _jsxs("div", { className: "dsh-ig-result-meta", children: [_jsx("span", { children: formatRelativeTime(selected.createdAt, lang) }), _jsx("span", { children: selected.provider }), _jsx("span", { children: selected.model }), _jsx("span", { children: selected.provider === 'chatgpt-sub' ? selected.output : selected.attachment.width && selected.attachment.height ? `${selected.attachment.width} × ${selected.attachment.height}` : '—' }), hasSubscriptionRatioMismatch(selected) && _jsx("span", { children: t('subscriptionRatioMismatch') }), selected.seed !== undefined && _jsx("span", { children: t('seedLabel', { seed: String(selected.seed) }) }), selected.provider === 'comfyui' && selected.seed !== undefined && canRerunWithSeed(selected) && _jsx("button", { type: "button", className: "dsh-ig-inline-note-action", onClick: () => rerunWithSeed(selected), children: t('rerunWithSeed') })] })] })] }), canvasSurface === 'preview' && !generateCollapsed && (_jsxs("aside", { className: "dsh-ig-generate-panel", children: [_jsxs("div", { className: "dsh-ig-panel-title", children: [_jsx("span", { children: t('generatePanel') }), _jsx("button", { type: "button", className: "dsh-ig-collapse-btn", onClick: () => { setGenerateCollapsed(true); }, title: t('collapseGenerate'), children: _jsx(PanelRightClose, { size: 15 }) })] }), _jsxs("div", { className: "dsh-ig-generator-form", children: [_jsxs("div", { className: "dsh-ig-mode-switch", children: [_jsxs("button", { type: "button", className: mode === 'generate' ? 'is-active' : '', onClick: () => setMode('generate'), children: [_jsx(Sparkles, { size: 15 }), t('generate')] }), _jsxs("button", { type: "button", className: mode === 'edit' ? 'is-active' : '', onClick: () => setMode('edit'), children: [_jsx(ImagePlus, { size: 15 }), t('edit')] })] }), mode === 'edit' && (_jsxs("div", { className: "dsh-ig-field", children: [_jsxs("div", { className: "dsh-ig-field-label", children: [_jsxs("label", { children: [t('referencesCount', { current: String(references.length), max: String(maxReferences) }), " ", _jsx("b", { children: "*" })] }), references.length > 0 && (_jsx("button", { type: "button", onClick: clearAllReferences, children: t('clear') }))] }), references.length === 0 ? (_jsxs("button", { type: "button", className: `dsh-ig-upload ${dragging ? 'is-dragging' : ''}`, onClick: () => fileInputRef.current?.click(), onDragOver: event => { event.preventDefault(); setDragging(true); }, onDragLeave: () => setDragging(false), onDrop: event => {
                                                    event.preventDefault();
                                                    setDragging(false);
                                                    void addReferenceFiles(event.dataTransfer.files);
                                                }, children: [_jsx(Upload, { size: 20 }), _jsx("strong", { children: t('upload') }), _jsx("small", { children: t('uploadHint') })] })) : (_jsxs("div", { className: "dsh-ig-reference-grid", children: [references.map((item, index) => (_jsxs("div", { className: "dsh-ig-reference-card", children: [item.previewUrl !== '' && _jsx("img", { src: item.previewUrl, alt: `Ref ${index + 1}` }), _jsx("button", { type: "button", title: t('closeReference'), onClick: () => removeReference(item.id), children: _jsx(X, { size: 12 }) })] }, item.id))), references.length < maxReferences && (_jsxs("button", { type: "button", className: "dsh-ig-reference-add", onClick: () => fileInputRef.current?.click(), title: t('upload'), children: [_jsx(Upload, { size: 16 }), _jsx("span", { children: t('addMoreRef') })] }))] })), _jsx("input", { ref: fileInputRef, type: "file", multiple: true, accept: "image/png,image/jpeg,image/webp,image/gif", hidden: true, onChange: (event) => {
                                                    void addReferenceFiles(event.target.files);
                                                    event.target.value = '';
                                                } })] })), _jsxs("div", { className: "dsh-ig-field", children: [_jsxs("div", { className: "dsh-ig-field-label", children: [_jsxs("label", { htmlFor: "dsh-ig-prompt", children: [t('prompt'), " ", _jsx("b", { children: "*" })] }), _jsxs("span", { children: [_jsxs("button", { type: "button", className: "dsh-ig-find-inspiration", onClick: onOpenInspiration, children: [_jsx(Sparkles, { size: 11 }), t('findInspiration')] }), _jsxs("button", { type: "button", className: "dsh-ig-fav-save-btn", onClick: () => void handleFavoritePrompt(), title: t('favoritePrompt'), children: [_jsx(Star, { size: 12 }), t('favActionShort')] }), _jsx("button", { type: "button", onClick: () => setPrompt(''), children: t('clear') })] })] }), _jsx("textarea", { id: "dsh-ig-prompt", value: prompt, onChange: event => setPrompt(event.target.value), onKeyDown: event => {
                                                    if (event.nativeEvent.isComposing)
                                                        return;
                                                    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                                                        event.preventDefault();
                                                        if (!isGenerating && config !== null && prompt.trim().length > 0)
                                                            void submit();
                                                    }
                                                }, placeholder: t('promptPlaceholder') }), _jsx("small", { children: prompt.length })] }), config === null ? (configLoading ? (_jsx("div", { className: "dsh-ig-form-loading", children: _jsx(LoaderCircle, { className: "dsh-ig-spin", size: 18 }) })) : (_jsxs("div", { className: "dsh-ig-config-error", children: [_jsx("p", { children: configError ?? t('configLoadFailed') }), _jsxs("button", { type: "button", onClick: () => void loadConfig(), children: [_jsx(RefreshCw, { size: 13 }), _jsx("span", { children: t('retry') })] })] }))) : _jsxs(_Fragment, { children: [(comparisonProfiles.length >= 2 || comparisonEnabled) && (_jsxs("div", { className: "dsh-ig-generation-kind", role: "group", "aria-label": t('compareModels'), children: [_jsx("button", { type: "button", className: !comparisonEnabled ? 'is-active' : '', onClick: () => toggleComparison(false), children: t('singleModel') }), _jsxs("button", { type: "button", className: comparisonEnabled ? 'is-active' : '', onClick: () => toggleComparison(true), children: [_jsx(Copy, { size: 13 }), t('compareModels')] })] })), comparisonEnabled ? _jsxs(_Fragment, { children: [_jsxs("div", { className: "dsh-ig-compare-box", children: [_jsxs("div", { className: "dsh-ig-compare-heading", children: [_jsxs("div", { children: [_jsx("strong", { children: t('compareSelect') }), _jsx("small", { children: t('compareHint') })] }), _jsx("span", { children: t('compareSelected', { count: String(comparisonTargets.length) }) })] }), _jsx("div", { className: "dsh-ig-model-checks", children: comparisonProfiles.map(item => {
                                                                    const targetKey = comparisonTargetKey(item);
                                                                    const target = comparisonTargets.find(candidate => comparisonTargetKey(candidate.profile) === targetKey);
                                                                    const targetWorkflow = studioWorkflow(item, item.model);
                                                                    return (_jsxs("button", { type: "button", className: target ? 'is-selected' : '', "aria-pressed": Boolean(target), onClick: () => toggleComparisonProvider(targetKey), children: [_jsx("span", { className: "dsh-ig-model-checkmark", children: target ? _jsx(Check, { size: 12 }) : null }), _jsxs("span", { className: "dsh-ig-model-copy", children: [_jsx("strong", { children: studioProfileLabel(item, lang) }), _jsx("small", { title: studioModelForMode(item, mode), children: studioModelForMode(item, mode) })] }), target && _jsxs("span", { className: "dsh-ig-model-settings", children: [targetWorkflow !== undefined
                                                                                        ? (targetWorkflow.size ? target.ratio : t('comfyuiWorkflowSize'))
                                                                                        : [target.ratio, target.resolution, target.quality === target.resolution ? undefined : target.quality, target.generationQuality === PROVIDER_DEFAULT_QUALITY ? undefined : target.generationQuality].filter(Boolean).join(' · '), target.adjusted ? _jsx("em", { children: t('compareAdjusted') }) : null] })] }, targetKey));
                                                                }) }), _jsx("p", { children: t('compareParameterHint') }), comparisonTargets.some(item => item.profile.provider === 'comfyui') && _jsx("p", { children: t('comfyuiSequential') })] }), _jsxs("div", { className: "dsh-ig-field-grid is-output-grid", children: [_jsx(FieldSelect, { label: t('ratio'), value: ratio, onChange: setRatio, options: comparisonRatioOpts }), comparisonResolutionOpts.length > 0 ? _jsx(FieldSelect, { label: pickLocaleText(lang, { zh: '分辨率', en: 'Resolution', fr: 'Résolution', ru: 'Разрешение' }), value: comparisonResolution, onChange: setResolution, options: localizeResolutionOptions(comparisonResolutionOpts, lang) }) : null, comparisonGenerationQualityOpts.length > 0 ? _jsx(FieldSelect, { label: pickLocaleText(lang, { zh: '生成质量', en: 'Generation quality', fr: 'Qualité de génération', ru: 'Качество генерации' }), value: comparisonGenerationQuality, onChange: setGenerationQuality, options: comparisonGenerationQualityOpts }) : null, _jsx(WatermarkControl, { capability: comparisonWatermarkCapability, value: watermark, onChange: setWatermark, lang: lang })] }), comparisonWatermarkCapability.status === 'supported' ? _jsx("div", { className: "dsh-ig-inline-note is-info", children: pickLocaleText(lang, { zh: '水印选项仅用于已确认支持当前操作的模型。', en: 'Watermark applies only to models with confirmed support for this operation.', fr: 'Le filigrane s’applique uniquement aux modèles confirmés pour cette opération.', ru: 'Водяной знак применяется только к моделям с подтверждённой поддержкой этой операции.' }) }) : null, comparisonTargets.some(target => target.profile.provider === 'chatgpt-sub') && _jsx("div", { className: "dsh-ig-inline-note is-info", children: t('subscriptionParameterHint') })] }) : _jsxs(_Fragment, { children: [_jsxs("div", { className: "dsh-ig-field-grid", children: [_jsxs("div", { className: "dsh-ig-provider-picker", children: [_jsx(FieldSelect, { label: t('provider'), value: studioTargetKey(provider, channel), onChange: changeProfile, options: providerPicker.options.map(item => ({ value: studioTargetKey(item.provider, item.channel), label: `${studioProfileLabel(item, lang)}${studioProfileConfigured(item, mode) ? '' : ` · ${item.provider === 'comfyui' ? comfyStatus : t('unconfigured')}`}` })) }), providerPicker.showFilter && _jsxs("label", { className: "dsh-ig-provider-filter", children: [_jsx("input", { className: "dsh-ig-workspace-checkbox", type: "checkbox", checked: showAllProviders, onChange: event => setShowAllProviders(event.target.checked) }), _jsx("span", { children: t('showAllProviders') })] })] }), _jsx(FieldSelect, { label: t('model'), value: requestModel, onChange: setModel, options: activeProfile === undefined ? [] : studioModelOptionsForMode(activeProfile, mode) })] }), _jsxs("div", { className: "dsh-ig-field-grid is-output-grid", children: [_jsx(FieldSelect, { label: t('ratio'), value: ratio, onChange: setRatio, options: localizeRatioOptions(activeProfile?.ratioOptions ?? [], lang), disabled: activeWorkflow !== undefined && !activeWorkflow.size, ...(activeWorkflow !== undefined && !activeWorkflow.size ? { title: t('comfyuiRatioIgnored') } : {}) }), resolutionOpts.length > 0 ? _jsx(FieldSelect, { label: pickLocaleText(lang, { zh: '分辨率', en: 'Resolution', fr: 'Résolution', ru: 'Разрешение' }), value: selectedResolution ?? '', onChange: setResolution, options: resolutionOpts }) : null, provider !== 'comfyui' && _jsx(FieldSelect, { label: ['openai', 'chatgpt-sub', 'zhipu'].includes(provider) ? pickLocaleText(lang, { zh: '生成质量', en: 'Generation quality', fr: 'Qualité de génération', ru: 'Качество генерации' }) : pickLocaleText(lang, { zh: '分辨率', en: 'Resolution', fr: 'Résolution', ru: 'Разрешение' }), value: selectedQuality, onChange: value => { setQuality(value); if (provider === 'openai')
                                                                    setGenerationQuality(value);
                                                                else
                                                                    setResolution(value); }, options: provider === 'openai-compat' ? localizeResolutionOptions(singleQualityOpts, lang) : localizeQualityOptions(singleQualityOpts, lang) }), activeProfile?.generationQualityOptions ? _jsx(FieldSelect, { label: pickLocaleText(lang, { zh: '生成质量', en: 'Generation quality', fr: 'Qualité de génération', ru: 'Качество генерации' }), value: selectedGenerationQuality, onChange: setGenerationQuality, options: localizeQualityOptions(activeProfile.generationQualityOptions, lang) }) : null, _jsx(WatermarkControl, { capability: watermarkCapability, value: watermark, onChange: setWatermark, lang: lang })] }), provider === 'chatgpt-sub' && _jsx("div", { className: "dsh-ig-inline-note is-info", children: t('subscriptionParameterHint') }), activeWorkflow !== undefined && !activeWorkflow.size && _jsx("div", { className: "dsh-ig-inline-note is-info", children: t('comfyuiRatioIgnored') }), provider === 'comfyui' && mode === 'edit' && activeWorkflow !== undefined && activeWorkflow.images > 0 && _jsx("div", { className: "dsh-ig-inline-note is-info", children: t('comfyuiReferencesExact', { count: String(activeWorkflow.images) }) }), provider === 'comfyui' && mode === 'generate' && workflowModelOptions?.length === 0 && _jsx("div", { className: "dsh-ig-inline-note", children: t('comfyuiNoGenerateWorkflow') }), provider === 'comfyui' && mode === 'edit' && workflowModelOptions?.length === 0 && _jsx("div", { className: "dsh-ig-inline-note", children: t('comfyuiNoEditWorkflow') }), seedLocked && _jsxs("div", { className: "dsh-ig-inline-note is-info", children: [_jsx("span", { children: t('fixedSeed', { seed: String(fixedSeed) }) }), " ", _jsx("button", { type: "button", className: "dsh-ig-inline-note-action", onClick: () => setSeedLock(undefined), children: t('clearFixedSeed') })] }), gifAvailable && _jsxs("div", { className: "dsh-ig-field", children: [_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: useGif, onChange: event => setGifTarget(event.target.checked ? target : '') }), " ", t('gif')] }), useGif && _jsxs("div", { className: "dsh-ig-field-grid", children: [_jsxs("label", { children: [t('frames'), _jsx("input", { className: "dsh-ig-input", type: "number", min: GIF_FRAME_COUNT_MIN, max: GIF_FRAME_COUNT_MAX, step: 1, placeholder: t('channelDefault'), value: frameCount, onChange: event => setFrameCount(event.target.value) })] }), _jsxs("label", { children: [t('duration'), _jsx("input", { className: "dsh-ig-input", type: "number", min: GIF_FRAME_DURATION_MS_MIN, max: GIF_FRAME_DURATION_MS_MAX, step: 10, placeholder: t('channelDefault'), value: frameDuration, onChange: event => setFrameDuration(event.target.value) })] })] })] }), _jsxs("div", { className: "dsh-ig-field", children: [_jsx("label", { children: t('count') }), _jsx("div", { className: "dsh-ig-count-row", children: [1, 2, 3, 4].map(option => _jsx("button", { type: "button", className: `dsh-ig-count-pill ${count === option ? 'is-active' : ''}`, disabled: (useGif || seedLocked) && option !== 1, onClick: () => setCount(option), children: t('countUnit', { n: String(option) }) }, option)) })] })] })] }), configuredCount === 0 && hasComfy && !comfyOnline && _jsx("div", { className: "dsh-ig-inline-note", children: comfyPending ? comfyStatus : t('comfyuiOffline') }), configuredCount === 0 && config !== null && !hasComfy && (_jsxs("div", { className: onOpenSettings !== undefined ? 'dsh-ig-inline-note dsh-ig-inline-note-actionable' : 'dsh-ig-inline-note', children: [_jsx("span", { children: t('noProvider') }), onOpenSettings !== undefined && (_jsx("button", { type: "button", className: "dsh-ig-inline-note-action", onClick: onOpenSettings, children: pickLocaleText(lang, { zh: '去配置', en: 'Open Settings', fr: 'Configurer', ru: 'Настроить' }) }))] }))] }), _jsxs("div", { className: "dsh-ig-generate-dock", children: [error !== null && (_jsxs("div", { className: "dsh-ig-form-error", role: "alert", children: [_jsx("span", { className: "dsh-ig-form-error-text", children: error }), onOpenSettings !== undefined && isSettingsActionableError(error) && (_jsx("button", { type: "button", className: "dsh-ig-form-error-action", onClick: onOpenSettings, children: pickLocaleText(lang, { zh: '去配置', en: 'Open Settings', fr: 'Configurer', ru: 'Настроить' }) }))] })), isGenerating ? (_jsxs("button", { type: "button", className: "dsh-ig-generate-button is-cancel", onClick: cancelGeneration, children: [_jsx(LoaderCircle, { className: "dsh-ig-spin", size: 17 }), _jsx("span", { children: t('cancelGenerate') })] })) : (_jsxs("button", { type: "button", className: "dsh-ig-generate-button", disabled: config === null || waitingForComfy, onClick: () => void submit(), children: [_jsx(Sparkles, { size: 17 }), _jsx("span", { children: comparisonEnabled ? `${t('compareStart')} (${comparisonTargets.length})` : `${t('start')}${count > 1 ? ` (${count})` : ''}` })] }))] })] }))] }), lightboxOpen && selected !== null && (_jsx(StudioViewer, { lang: lang, close: () => setLightboxOpen(false), prompt: selected.prompt, provider: selected.provider, model: selected.model, size: selected.attachment.width && selected.attachment.height
                    ? selected.attachment.width + ' × ' + selected.attachment.height
                    : '', position: currentBatch ? currentBatch.findIndex((i) => i.id === selected.id) + 1 : 0, total: currentBatch?.length ?? 0, previous: currentBatch && currentBatch.length > 1 ? () => stepLightbox(-1) : undefined, next: currentBatch && currentBatch.length > 1 ? () => stepLightbox(1) : undefined, actions: _jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: "dsh-ig-lightbox-btn", title: t('copy'), onClick: () => void copySelected(), children: [_jsx(Copy, { size: 14 }), _jsx("span", { children: t('copy') })] }), _jsxs("button", { type: "button", className: "dsh-ig-lightbox-btn", title: t('download'), onClick: downloadSelected, children: [_jsx(Download, { size: 14 }), _jsx("span", { children: t('download') })] }), _jsxs("button", { type: "button", className: `dsh-ig-lightbox-btn ${saveSelectionComplete ? 'is-saved' : ''}`, title: saveButtonLabel, onClick: () => void handleSaveToGallery(), disabled: saveSelectionComplete, children: [saveSelectionComplete ? _jsx(Check, { size: 14 }) : _jsx(BookmarkPlus, { size: 14 }), _jsx("span", { children: saveButtonLabel })] }), _jsxs("button", { type: "button", className: "dsh-ig-lightbox-btn", title: selected.isFavorite ? t('favorited') : t('favorite'), onClick: () => void toggleFavorite(), children: [_jsx(Heart, { size: 14, fill: selected.isFavorite ? '#ef4444' : 'none', color: selected.isFavorite ? '#ef4444' : 'currentColor' }), _jsx("span", { children: selected.isFavorite ? t('favorited') : t('favorite') })] })] }), children: _jsx("div", { className: "dsh-ig-lightbox-img-wrap", children: image.url !== null ? (_jsx("img", { className: "dsh-ig-lightbox-img", src: image.url, alt: selected.prompt, onClick: (e) => e.stopPropagation() }, selected.id)) : (_jsx("div", { className: "dsh-ig-lightbox-loading", children: _jsx("div", { className: "dsh-ig-lightbox-spinner" }) })) }) })), showClearCanvasModal && (_jsx("div", { className: "dsh-ig-workbench-modal-backdrop", onClick: () => setShowClearCanvasModal(false), children: _jsxs("div", { className: "dsh-ig-workbench-modal-box", role: "dialog", "aria-modal": "true", "aria-label": t('clearCanvas'), onClick: event => event.stopPropagation(), children: [_jsxs("div", { className: "dsh-ig-workbench-modal-header", children: [_jsx(AlertTriangle, { size: 20, color: "#dc2626" }), _jsx("strong", { children: t('clearCanvas') })] }), _jsx("p", { className: "dsh-ig-workbench-modal-desc", children: t('clearCanvasDescription') }), _jsxs("div", { className: "dsh-ig-workbench-modal-actions", children: [_jsx("button", { autoFocus: true, type: "button", className: "dsh-ig-workbench-modal-cancel", onClick: () => setShowClearCanvasModal(false), children: t('cancel') }), _jsx("button", { type: "button", className: "dsh-ig-workbench-modal-danger", onClick: () => {
                                        try {
                                            if (!clearStudioCanvases(workspace?.workspaceId)) {
                                                flash(t('loading'));
                                                return;
                                            }
                                            setShowClearCanvasModal(false);
                                            flash(t('canvasCleared'));
                                        }
                                        catch (error) {
                                            setError(messageOf(error));
                                            setShowClearCanvasModal(false);
                                        }
                                    }, children: t('clearCanvas') })] })] }) })), showDeleteModal && selected !== null && (_jsx("div", { className: "dsh-ig-workbench-modal-backdrop", onClick: () => setShowDeleteModal(false), children: _jsxs("div", { className: "dsh-ig-workbench-modal-box", onClick: e => e.stopPropagation(), children: [_jsxs("div", { className: "dsh-ig-workbench-modal-header", children: [_jsx(AlertTriangle, { size: 20, color: "#dc2626" }), _jsx("strong", { children: t('deleteModalTitle') })] }), _jsx("p", { className: "dsh-ig-workbench-modal-desc", children: t('deleteModalDesc') }), Boolean(selected.savedTo) && (_jsxs("label", { className: "dsh-ig-workbench-modal-option", children: [_jsx("input", { type: "checkbox", checked: deleteWorkspaceFiles, onChange: e => setDeleteWorkspaceFiles(e.target.checked) }), _jsx("span", { children: t('deleteWorkspaceFilesLabel') })] })), _jsxs("div", { className: "dsh-ig-workbench-modal-actions", children: [_jsx("button", { type: "button", className: "dsh-ig-workbench-modal-cancel", onClick: () => setShowDeleteModal(false), children: t('cancel') }), _jsx("button", { type: "button", className: "dsh-ig-workbench-modal-danger", onClick: () => void handleConfirmDelete(), children: t('confirm') })] })] }) })), _jsx(StudioToast, { message: notice })] }));
};
//# sourceMappingURL=studio-view.js.map