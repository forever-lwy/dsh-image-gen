import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { StudioViewer } from './studio-viewer.js';
import { StudioToast, useStudioToast } from './studio-nav.js';
import { useEffect, useRef, useState } from 'react';
import { ChatContext, ChatDialog, PictureActions } from './chat-create.js';
import { ChatGrid, pictureSlots } from './chat-picture-grid.js';
import { batchFailures } from './image-result-node.js';
import { ImagePending, VersionCompare } from './chat-media.js';
import { ChevronLeft, ChevronRight, Download, Copy, Ellipsis, ExternalLink, Maximize2, RotateCw, Grid2X2, Columns2, Archive } from 'lucide-react';
import { imageRef, toolResultError } from './image-ref.js';
import { imageResultsFromMeta, imageVersionKey, isRasterResult, originalFromMeta, resultIdentity } from './image-result-node.js';
import { appendConversationImageRevision, loadConversationImageRevisionChain, selectConversationImageRevision, } from './conversation-image-revisions.js';
import { saveGalleryItem } from './gallery-store.js';
import { canUseServerZip, extensionFor, fetchGalleryItemBlob, persistGalleryRecord, postZipDownload } from './gallery-media.js';
import { createZipBlob, downloadBlobUrl } from './browser-image-utils.js';
import { copyImageBlob } from './gallery-view.js';
import { fetchAttachmentBlob } from './image-cache.js';
import { pluginT, usePluginLanguage } from './plugin-i18n.js';
import { STUDIO_ROUTE, ZIP_PROGRESS_ROUTE } from '../shared.js';
import { canRegenerateProvider, conversationRegenerateRequest, gifOutputRequest } from './conversation-regenerate.js';
import { GifCardOverlay, GifToolbarDownload, useGifCard } from './gif-card.js';
import { GIF_EDIT_PREFETCH_WAIT_MS, GIF_EDIT_SENT_TOAST_MS, GifCardEditChip, GifEditDoneDock, GifEditLightbox, GifEditNotice, useGifEdit, waitAtMost } from './gif-edit.js';
import { GifStage } from './gif-player.js';
import { startGalleryImageDrag } from './tl/gallery-image-transfer.js';
export function GeneratedImageCard(props) {
    const result = imageResultFromBlock(props.block);
    const failure = toolResultError(props.block);
    if (props.promoted && result !== undefined)
        return null;
    if (result === undefined)
        return _jsx(ImagePending, { locale: props.locale, block: props.block, error: failure });
    return _jsx(ChatContext.Provider, { value: props, children: _jsx(ResultCard, { result: result, locale: props.locale, sessionId: props.sessionId, openFile: props.openFile }) });
}
/** Suppress the folded duplicate on modern hosts; render every image on legacy hosts. */
export function GeneratedImagesCard(props) {
    const block = props.block;
    const failures = batchFailures(block.meta ?? block.resultView?.meta);
    let results = imageResultsFromMeta(block.meta ?? block.resultView?.meta);
    if (results.length === 0 && 'kind' in block) {
        const content = block.resultView?.card === 'generic' ? block.resultView.content : block.content;
        results = (content ?? []).flatMap(item => item.type === 'image' && item.attachment !== undefined
            ? [{ attachment: item.attachment, prompt: 'Generated Image', provider: '', model: '', output: '' }]
            : []);
    }
    if (props.promoted && results.length > 0)
        return null;
    if (results.length === 0) {
        if (!('kind' in block))
            return _jsx(ImagePending, { locale: props.locale, block: props.block });
        return _jsx(ChatContext.Provider, { value: props, children: _jsx(ImagePending, { locale: props.locale, block: props.block, failures: failures, error: toolResultError(block) }) });
    }
    return _jsx(ChatContext.Provider, { value: props, children: _jsx("div", { className: "dsh-ig-promoted-results", children: results.length === 1 && !failures.length
                ? _jsx(ResultCard, { result: results[0], locale: props.locale, sessionId: props.sessionId, openFile: props.openFile })
                : _jsx(ImageCollectionCard, { results: results, failures: failures, locale: props.locale, sessionId: props.sessionId, openFile: props.openFile }) }) });
}
/** Route one result to its card: vector markup has no attachment to render. */
function ResultCard({ result, locale, sessionId, openFile, hidden = false, collection }) {
    if (!isRasterResult(result))
        return _jsx(SvgResultCard, { result: result, locale: locale, openFile: openFile, hidden: hidden });
    return _jsx(ImageResultCard, { result: result, collection: collection, locale: locale, sessionId: sessionId, openFile: openFile, hidden: hidden });
}
/** Render modern image artifacts as final conversation output instead of Tool process content. */
export function PromotedImageResultNode(props) {
    return _jsx(ChatContext.Provider, { value: props, children: _jsx("div", { className: "dsh-ig-promoted-results", children: props.node.data.results.length === 1 && !props.node.data.failures?.length
                ? _jsx(ResultCard, { result: props.node.data.results[0], locale: props.locale, sessionId: props.sessionId, openFile: props.openFile })
                : _jsx(ImageCollectionCard, { results: props.node.data.results, failures: props.node.data.failures, locale: props.locale, sessionId: props.sessionId, openFile: props.openFile }) }) });
}
/**
 * Keep a batch compact while retaining the full result card for the selected
 * image. Every result is still written to Gallery when the collection mounts,
 * including images the user never opens from the strip.
 */
function ImageCollectionCard({ results, locale, sessionId, openFile, failures = [] }) {
    const [selected, setSelected] = useState(0);
    const [focus, setFocus] = useState(false);
    const [versions, setVersions] = useState({});
    const displayed = results.map(r => {
        if (!isRasterResult(r))
            return r;
        const id = String(r.attachment.attachmentId);
        const existing = Object.hasOwn(versions, id) ? undefined : loadConversationImageRevisionChain(id);
        const revision = existing ? existing.revisions[existing.currentIndex - 1] : versions[id];
        if (!revision)
            return r;
        const { original, ...other } = revision;
        return original ? { ...other, original } : other;
    });
    const identities = results.map(resultIdentity);
    const identityKey = identities.join('\u0000');
    const current = Math.min(selected, Math.max(results.length - 1, 0));
    const selectedResult = results[current];
    const slots = pictureSlots(displayed, failures);
    const position = slots.find(s => s.at === current)?.position ?? 1;
    const pictures = slots.flatMap(s => s.result?.attachment && s.result.original?.mediaType !== 'image/gif'
        ? [{ attachment: s.result.attachment, position: s.position }] : []);
    const focused = focus || !!selectedResult?.svg || displayed[current]?.original?.mediaType === 'image/gif';
    const [isDownloadingAll, setIsDownloadingAll] = useState(false);
    const [downloadStatus, setDownloadStatus] = useState('');
    const downloadStatusTimer = useRef();
    const zipEventSourceRef = useRef(null);
    const zipWatchdogRef = useRef(null);
    const lang = usePluginLanguage(locale);
    const zh = lang === 'zh';
    const downloadableCount = results.length;
    useEffect(() => {
        setSelected(previous => Math.min(previous, Math.max(results.length - 1, 0)));
    }, [identityKey, results.length]);
    const closeZipProgress = () => {
        if (zipWatchdogRef.current !== null) {
            window.clearTimeout(zipWatchdogRef.current);
            zipWatchdogRef.current = null;
        }
        zipEventSourceRef.current?.close();
        zipEventSourceRef.current = null;
    };
    useEffect(() => () => {
        if (downloadStatusTimer.current !== undefined)
            window.clearTimeout(downloadStatusTimer.current);
        closeZipProgress();
    }, []);
    const move = (next) => {
        if (next < 0 || next >= results.length)
            return;
        if (next === current)
            setFocus(true);
        else
            setSelected(next);
    };
    const flashDownloadStatus = (message) => {
        setDownloadStatus(message);
        if (downloadStatusTimer.current !== undefined)
            window.clearTimeout(downloadStatusTimer.current);
        downloadStatusTimer.current = window.setTimeout(() => {
            downloadStatusTimer.current = undefined;
            setDownloadStatus('');
        }, 4000);
    };
    const watchServerZip = (token, total) => {
        const source = new EventSource(ZIP_PROGRESS_ROUTE + '?token=' + encodeURIComponent(token));
        zipEventSourceRef.current = source;
        const armWatchdog = () => {
            if (zipWatchdogRef.current !== null)
                window.clearTimeout(zipWatchdogRef.current);
            zipWatchdogRef.current = window.setTimeout(() => {
                closeZipProgress();
                setIsDownloadingAll(false);
                flashDownloadStatus(zh ? '打包下载超时，请稍后重试' : 'Archive download timed out. Please try again.');
            }, 30_000);
        };
        armWatchdog();
        source.addEventListener('progress', event => {
            try {
                const data = JSON.parse(event.data);
                armWatchdog();
                const done = typeof data.done === 'number' ? data.done : 0;
                const count = typeof data.total === 'number' && data.total > 0 ? data.total : total;
                if (data.state === 'done') {
                    closeZipProgress();
                    setIsDownloadingAll(false);
                    const written = typeof data.written === 'number' ? data.written : count;
                    const skipped = typeof data.skipped === 'number' ? data.skipped : 0;
                    flashDownloadStatus(skipped > 0
                        ? (zh ? `已打包 ${written}/${count} 项，跳过 ${skipped} 项` : `Packed ${written}/${count}; skipped ${skipped}`)
                        : (zh ? `已打包 ${count} 张图片` : `Packed ${count} images`));
                }
                else if (data.state === 'cancelled' || data.state === 'error') {
                    closeZipProgress();
                    setIsDownloadingAll(false);
                    flashDownloadStatus(zh ? '打包下载失败，请稍后重试' : 'Archive download failed. Please try again.');
                }
                else {
                    setDownloadStatus(zh ? `正在打包 ${done}/${count}` : `Packing ${done}/${count}`);
                }
            }
            catch {
                // The next progress event carries the complete state.
            }
        });
        source.onerror = () => {
            if (source.readyState === EventSource.CLOSED) {
                closeZipProgress();
                setIsDownloadingAll(false);
                flashDownloadStatus(zh ? '打包下载失败，请稍后重试' : 'Archive download failed. Please try again.');
            }
        };
    };
    const downloadAll = async (event) => {
        event.stopPropagation();
        if (isDownloadingAll || downloadableCount === 0)
            return;
        setIsDownloadingAll(true);
        let awaitingServer = false;
        try {
            const rasterResults = displayed.filter(isRasterResult);
            // The server archive route accepts stored attachments and preserves raw
            // GIF originals. Mixed SVG/raster sets use the browser packer below so
            // the vector files are included as well.
            if (rasterResults.length === results.length && await canUseServerZip()) {
                const items = rasterResults.map(result => ({
                    ...galleryRecordForResult(result, sessionId),
                    createdAt: result.createdAt ?? Date.now(),
                }));
                if (typeof EventSource === 'function' && typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
                    const token = crypto.randomUUID();
                    watchServerZip(token, items.length);
                    postZipDownload(items, token);
                    setDownloadStatus(zh ? `正在打包 0/${items.length}` : `Packing 0/${items.length}`);
                    awaitingServer = true;
                }
                else {
                    postZipDownload(items, '');
                }
            }
            else {
                const files = [];
                for (const [index, result] of displayed.entries()) {
                    const provider = result.provider.replace(/[^a-z0-9_-]+/gi, '-') || 'image';
                    const stem = `dsh-${provider}-${String(index + 1).padStart(2, '0')}`;
                    if (isRasterResult(result)) {
                        const blob = await fetchGalleryItemBlob({ createdAt: 0, ...galleryRecordForResult(result, sessionId) });
                        files.push({ name: `${stem}.${extensionFor(blob.type || result.attachment.mediaType)}`, data: new Uint8Array(await blob.arrayBuffer()) });
                    }
                    else {
                        files.push({ name: `${stem}.svg`, data: new TextEncoder().encode(result.svg ?? '') });
                    }
                }
                const zipUrl = URL.createObjectURL(createZipBlob(files));
                downloadBlobUrl(zipUrl, `dsh-images-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.zip`);
                window.setTimeout(() => URL.revokeObjectURL(zipUrl), 10_000);
            }
            if (!awaitingServer)
                flashDownloadStatus(zh ? `已开始打包 ${results.length} 张图片` : `Started packing ${results.length} images`);
        }
        catch {
            flashDownloadStatus(zh ? '打包下载失败，请稍后重试' : 'Archive download failed. Please try again.');
        }
        finally {
            if (!awaitingServer)
                setIsDownloadingAll(false);
        }
    };
    if (selectedResult === undefined)
        return null;
    const navigation = (_jsxs("div", { className: "ig-chat-collection", children: [_jsx("button", { type: "button", disabled: current === 0, onClick: () => move(current - 1), "aria-label": zh ? '上一张图片' : 'Previous image', children: _jsx(ChevronLeft, { size: 15 }) }), _jsxs("span", { "aria-live": "polite", children: [position, " / ", slots.length] }), _jsx("button", { type: "button", disabled: current >= results.length - 1, onClick: () => move(current + 1), "aria-label": zh ? '下一张图片' : 'Next image', children: _jsx(ChevronRight, { size: 15 }) }), focused && _jsx("button", { className: "ig-grid-back", type: "button", onClick: () => {
                    setFocus(false);
                    if (selectedResult.svg || displayed[current]?.original?.mediaType === 'image/gif') {
                        const first = displayed.findIndex(r => r.attachment && r.original?.mediaType !== 'image/gif');
                        if (first >= 0)
                            setSelected(first);
                    }
                }, disabled: !pictures.length, "aria-label": zh ? '组图' : 'Grid', children: _jsx(Grid2X2, { size: 14 }) })] }));
    const collection = {
        position, pictures, focused, focus: setFocus, navigation,
        downloadAll: (_jsxs("button", { type: "button", onClick: downloadAll, disabled: isDownloadingAll, "aria-label": zh ? '下载全部图片' : 'Download all images', children: [_jsx(Archive, { size: 14 }), zh ? '全部下载' : 'Download all'] })),
        changed(id, revision) { setVersions(all => ({ ...all, [id]: revision })); },
    };
    const grid = _jsx(ChatGrid, { slots: slots, current: current, zh: zh, select: move, compact: focused });
    return _jsxs("div", { className: "dsh-ig-image-collection ig-chat", children: [!focused && grid, results.map((result, index) => _jsx(ResultCard, { result: result, locale: locale, collection: collection, sessionId: sessionId, openFile: openFile, hidden: index !== current }, resultIdentity(result) + ':' + index)), focused && grid, selectedResult.svg && _jsxs("div", { className: "ig-chat-row", children: [navigation, collection.downloadAll] }), downloadStatus && _jsx("div", { className: "ig-chat-note", role: "status", children: downloadStatus })] });
}
function galleryRecordForResult(presentation, sessionId) {
    return {
        id: imageVersionKey(String(presentation.attachment.attachmentId), presentation.original),
        attachment: presentation.attachment,
        ...(presentation.createdAt ? { createdAt: presentation.createdAt } : {}),
        prompt: presentation.prompt,
        provider: presentation.provider,
        ...(presentation.channel === undefined ? {} : { channel: presentation.channel }),
        model: presentation.model,
        output: presentation.output,
        ...(presentation.savedTo ? { savedTo: presentation.savedTo } : {}),
        ...(presentation.seed !== undefined ? { seed: presentation.seed } : {}),
        ...(presentation.sourceAttachmentIds !== undefined && presentation.sourceAttachmentIds.length > 0
            ? { sourceAttachmentIds: [...presentation.sourceAttachmentIds] }
            : {}),
        ...(sessionId ? { sessionId } : {}),
        ...(presentation.original === undefined ? {} : { original: presentation.original }),
    };
}
function ImageResultCard({ result, locale, sessionId, openFile, collection, hidden = false, }) {
    const attachment = result?.attachment;
    const originId = attachment?.attachmentId;
    const [revisionChain, setRevisionChain] = useState(() => loadConversationImageRevisionChain(String(originId ?? '')));
    const originRef = useRef(originId);
    originRef.current = originId;
    const selectedRevision = revisionChain.revisions[revisionChain.currentIndex - 1];
    const activeAttachment = selectedRevision?.attachment ?? attachment;
    // The animation follows the version on display: a still revision of a GIF
    // card must not borrow the base animation.
    const activeOriginal = selectedRevision === undefined ? result?.original : selectedRevision.original;
    const activeResult = selectedRevision !== undefined ? {
        prompt: selectedRevision.prompt,
        provider: selectedRevision.provider,
        ...(selectedRevision.channel === undefined ? {} : { channel: selectedRevision.channel }),
        model: selectedRevision.model,
        output: selectedRevision.output,
        createdAt: selectedRevision.createdAt,
        ...(result?.sourceAttachmentIds !== undefined && result.sourceAttachmentIds.length > 0
            ? { sourceAttachmentIds: result.sourceAttachmentIds }
            : {}),
    } : result;
    const savedTo = selectedRevision === undefined ? result?.savedTo : undefined;
    const [details, showDetails] = useState(false);
    const [compare, setCompare] = useState(false);
    const [attempt, refresh] = useState(0);
    const [loadedId, setLoadedId] = useState();
    const [url, setUrl] = useState();
    const [blob, setBlob] = useState();
    const [error, setError] = useState();
    const [previewOpen, setPreviewOpenState] = useState(false);
    const previewOpenRef = useRef(false);
    const setPreviewOpen = (open) => {
        previewOpenRef.current = open;
        setPreviewOpenState(open);
    };
    const [toast, setToast] = useStudioToast();
    const [regenerateOpen, setRegenerateOpen] = useState(false);
    const [regeneratePrompt, setRegeneratePrompt] = useState('');
    const [useCurrentImage, setUseCurrentImage] = useState(true);
    const [regenerateError, setRegenerateError] = useState();
    // Set when the dialog regenerates from frame notes instead of the plain prompt.
    const [regenerateHint, setRegenerateHint] = useState();
    const [isRegenerating, setIsRegenerating] = useState(false);
    const regenerateControllerRef = useRef();
    const regenerateTextareaRef = useRef(null);
    const lang = usePluginLanguage(locale);
    const t = pluginT(lang);
    const baseGalleryRecord = (presentation) => galleryRecordForResult(presentation, sessionId);
    const revisionGalleryRecord = (revision) => ({
        id: imageVersionKey(String(revision.attachment.attachmentId), revision.original),
        attachment: revision.attachment,
        prompt: revision.prompt,
        provider: revision.provider,
        ...(revision.channel === undefined ? {} : { channel: revision.channel }),
        model: revision.model,
        createdAt: revision.createdAt,
        aspectRatio: revision.ratio,
        imageSize: revision.quality,
        resolution: revision.resolution,
        generationQuality: revision.generationQuality,
        watermark: revision.watermark,
        output: revision.output,
        ...(sessionId ? { sessionId } : {}),
        ...(revision.original === undefined ? {} : { original: revision.original }),
    });
    const currentGalleryRecord = () => selectedRevision !== undefined ? revisionGalleryRecord(selectedRevision) : result === undefined ? undefined : baseGalleryRecord(result);
    const [gifPopupOpen, setGifPopupOpen] = useState(false);
    const gif = useGifCard({
        lang,
        original: activeOriginal,
        attachmentMediaType: activeAttachment?.mediaType,
        attachmentBlob: blob,
        onOriginalGone: () => {
            const record = currentGalleryRecord();
            if (record !== undefined)
                void saveGalleryItem({ ...record, original: undefined });
        },
    });
    const edit = useGifEdit({
        gif,
        image: originId ? activeResult : undefined,
        versionKey: activeAttachment === undefined ? undefined : imageVersionKey(String(activeAttachment.attachmentId), activeOriginal),
        busy: { running: isRegenerating, setRunning: setIsRegenerating, controller: regenerateControllerRef },
        addRevision: async (revision) => {
            // The new version's picture is fetched (and cached) alongside, so a preview still open switches straight to it rather than showing the old one while it loads.
            const [savedOk] = await Promise.all([
                persistGalleryRecord(revisionGalleryRecord(revision)),
                waitAtMost(fetchAttachmentBlob(revision.attachment).catch(() => undefined), GIF_EDIT_PREFETCH_WAIT_MS),
            ]);
            const chain = appendConversationImageRevision(String(originId), revision);
            // Filed under the image it was made from; a card handed another image meanwhile keeps that image's versions.
            if (originRef.current === originId) {
                setRevisionChain(chain);
                collection?.changed(String(originId), revision);
            }
            return savedOk;
        },
        isPreviewOpen: () => originRef.current === originId && previewOpenRef.current,
        onSent: message => {
            // Said of the image the edit was made on; a card handed another image meanwhile has nothing to report.
            if (originRef.current !== originId)
                return;
            setPreviewOpen(false);
            setToast(message, GIF_EDIT_SENT_TOAST_MS);
        },
        onFallback: (prompt, hint) => {
            setPreviewOpen(false);
            setRegeneratePrompt(prompt);
            setRegenerateError(undefined);
            setRegenerateHint(hint);
            setRegenerateOpen(true);
        },
    });
    // Historical cards still populate the gallery. Canvas delivery subscribes
    // to live session events instead, so mounting old cards cannot replay images.
    useEffect(() => {
        if (result === undefined)
            return;
        void persistGalleryRecord(baseGalleryRecord(result));
    }, [result?.attachment.attachmentId, result?.createdAt, sessionId]);
    useEffect(() => {
        if (!originId)
            return;
        regenerateControllerRef.current?.abort();
        regenerateControllerRef.current = undefined;
        setIsRegenerating(false);
        setRegenerateOpen(false);
        setRevisionChain(loadConversationImageRevisionChain(String(originId)));
    }, [originId]);
    useEffect(() => () => { regenerateControllerRef.current?.abort(); }, []);
    useEffect(() => {
        if (!regenerateOpen || isRegenerating)
            return;
        const frame = requestAnimationFrame(() => {
            regenerateTextareaRef.current?.focus();
            regenerateTextareaRef.current?.select();
        });
        return () => cancelAnimationFrame(frame);
    }, [regenerateOpen, isRegenerating]);
    useEffect(() => {
        if (!previewOpen)
            return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape')
                setPreviewOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => { window.removeEventListener('keydown', onKeyDown); };
    }, [previewOpen]);
    // Keep the completion attached to the preview and the original image it came back to.
    useEffect(() => { edit.dismissDone(); }, [previewOpen, originId]);
    const currentUrlRef = useRef();
    useEffect(() => {
        return () => {
            if (currentUrlRef.current !== undefined) {
                URL.revokeObjectURL(currentUrlRef.current);
                currentUrlRef.current = undefined;
            }
        };
    }, []);
    useEffect(() => {
        if (activeAttachment === undefined || hidden)
            return;
        setError(undefined);
        let canceled = false;
        void fetchAttachmentBlob(activeAttachment).then(resBlob => {
            if (canceled)
                return;
            setLoadedId(String(activeAttachment.attachmentId));
            setBlob(resBlob);
            setError(undefined);
            const nextUrl = URL.createObjectURL(resBlob);
            if (currentUrlRef.current !== undefined) {
                URL.revokeObjectURL(currentUrlRef.current);
            }
            currentUrlRef.current = nextUrl;
            setUrl(nextUrl);
        }).catch(cause => {
            if (canceled)
                return;
            setError(cause instanceof Error ? cause.message : String(cause));
        });
        return () => {
            canceled = true;
        };
    }, [activeAttachment?.attachmentId, hidden, attempt]);
    const fetchStillOriginalDelivery = async () => {
        if (activeOriginal === undefined || activeOriginal.mediaType === 'image/gif' || gif.player !== undefined)
            return undefined;
        const record = currentGalleryRecord();
        if (record === undefined)
            return undefined;
        return fetchGalleryItemBlob({ createdAt: 0, ...record }).catch(() => undefined);
    };
    const copy = async (e) => {
        e.stopPropagation();
        if (gif.player !== undefined) {
            const message = await gif.copyFrame();
            if (message === undefined)
                return;
            setToast(message, 3500);
            return;
        }
        const targetPromise = fetchStillOriginalDelivery().then(delivered => {
            const target = delivered ?? blob;
            if (!target)
                throw new Error('No image is available to copy');
            return target;
        });
        const ok = await copyImageBlob(targetPromise);
        setToast(ok ? t('copiedImage') : t('copyFailed'), 2000);
    };
    const download = async (e) => {
        e.stopPropagation();
        const delivered = await fetchStillOriginalDelivery();
        const targetBlob = delivered ?? blob;
        if (targetBlob === undefined)
            return;
        // The displayed URL can be revoked while the original is fetched, so both paths download from their own URL.
        const temporaryUrl = URL.createObjectURL(targetBlob);
        const baseName = activeAttachment?.name?.replace(/\.[^.]+$/, '') || `dsh-image-${Date.now()}`;
        const a = document.createElement('a');
        a.href = temporaryUrl;
        a.download = `${baseName}.${extensionFor(targetBlob.type || activeAttachment?.mediaType || 'image/png')}`;
        document.body.appendChild(a);
        try {
            a.click();
        }
        finally {
            document.body.removeChild(a);
            URL.revokeObjectURL(temporaryUrl);
        }
    };
    // A host that opens files shows the saved one in its sidebar, and cannot open a new tab; only the conversation image has a saved file.
    const opensSavedFile = openFile !== undefined && savedTo !== undefined && selectedRevision === undefined;
    const openNewTab = (e) => {
        e.stopPropagation();
        if (opensSavedFile) {
            openFile(savedTo);
            return;
        }
        const target = gif.player?.url ?? url;
        if (!target)
            return;
        window.open(target, '_blank', 'noopener,noreferrer');
    };
    /** Drag the GIF out as a file, the same bytes a download would give. */
    const onDragStart = (event) => {
        const record = currentGalleryRecord();
        if (record === undefined)
            return;
        startGalleryImageDrag(event, { createdAt: 0, ...record }, gif.file());
    };
    const canRegenerate = activeResult !== undefined
        && canRegenerateProvider(activeResult.provider, gif.animated)
        && activeResult.model.trim().length > 0;
    const openRegenerate = (event) => {
        event.stopPropagation();
        if (!canRegenerate || isRegenerating)
            return;
        setCompare(false);
        collection?.focus(true);
        setRegeneratePrompt(activeResult.prompt);
        setUseCurrentImage(!gif.animated);
        setRegenerateError(undefined);
        setRegenerateHint(undefined);
        setRegenerateOpen(true);
    };
    const cancelRegenerate = () => {
        regenerateControllerRef.current?.abort();
        regenerateControllerRef.current = undefined;
        setIsRegenerating(false);
        setRegenerateOpen(false);
        setRegenerateError(undefined);
    };
    const regenerateRequest = canRegenerate && activeAttachment && regenerateOpen
        ? conversationRegenerateRequest(activeResult, regeneratePrompt, selectedRevision, useCurrentImage && !gif.animated ? activeAttachment : undefined)
        : undefined;
    const regenerate = async () => {
        if (!regenerateRequest || !originId || isRegenerating || regeneratePrompt.trim().length === 0)
            return;
        setIsRegenerating(true);
        setRegenerateError(undefined);
        // Non-blocking: close dialog immediately so user can continue chatting/scrolling!
        setRegenerateOpen(false);
        const controller = new AbortController();
        regenerateControllerRef.current = controller;
        try {
            const base = regenerateRequest;
            // An animated card asks for an animation again, with the frames and frame size it has.
            const request = gif.animated ? { ...base, output: gifOutputRequest(await gif.info()) } : base;
            const response = await fetch(STUDIO_ROUTE, {
                method: 'POST',
                credentials: 'same-origin',
                signal: controller.signal,
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify(request),
            });
            const payload = await response.json().catch(() => null);
            if (!response.ok || payload === null || !('attachment' in payload)) {
                throw new Error(payload && 'error' in payload && payload.error ? payload.error : t('regenerateFailed'));
            }
            const original = originalFromMeta(payload.original);
            const revision = {
                attachment: payload.attachment,
                prompt: payload.prompt,
                provider: payload.provider,
                ...(payload.channel === undefined ? {} : { channel: payload.channel }),
                model: payload.model,
                output: payload.output,
                createdAt: payload.createdAt,
                ratio: request.ratio,
                quality: request.quality,
                ...(request.resolution === undefined ? {} : { resolution: request.resolution }),
                ...(request.generationQuality === undefined ? {} : { generationQuality: request.generationQuality }),
                ...(request.watermark === undefined ? {} : { watermark: request.watermark }),
                ...(original === undefined ? {} : { original }),
            };
            const savedOk = await persistGalleryRecord(revisionGalleryRecord(revision));
            const next = appendConversationImageRevision(String(originId), revision);
            setRevisionChain(next);
            collection?.changed(String(originId), revision);
            setToast(savedOk ? (lang === 'zh' ? '已生成新版本' : 'New version ready') : t('regenerateSaveFailed'), 2000);
        }
        catch (cause) {
            if (!controller.signal.aborted) {
                const errMsg = cause instanceof Error ? cause.message : String(cause);
                setError(errMsg);
                setToast(errMsg, 3500);
            }
        }
        finally {
            if (regenerateControllerRef.current === controller) {
                regenerateControllerRef.current = undefined;
                setIsRegenerating(false);
            }
        }
    };
    const selectVersion = (index) => {
        if (!originId || isRegenerating)
            return;
        const next = selectConversationImageRevision(String(originId), index);
        setRevisionChain(next);
        setCompare(false);
        collection?.changed(String(originId), next.revisions[index - 1]);
    };
    const versionTotal = revisionChain.revisions.length + 1;
    const versionCurrent = revisionChain.currentIndex + 1;
    if (hidden || !attachment || !activeAttachment)
        return null;
    const zh = lang === 'zh';
    const shown = url && blob && loadedId === activeAttachment.attachmentId;
    const single = !collection || collection.focused;
    const expand = zh ? '放大查看' : 'View full size';
    const more = zh ? '更多操作与详情' : 'Actions and details';
    const comparing = compare && single && !!selectedRevision && !gif.animated;
    return _jsxs("section", { className: "dsh-ig-result", "aria-label": t('generatedTitle'), children: [gif.animated && _jsx("span", { className: "dsh-ig-tag dsh-ig-gif-badge", title: gif.t('gifBadge'), children: "GIF" }), error && _jsxs("div", { className: "ig-chat-row ig-chat-error", role: "alert", children: [error, !shown && _jsxs("button", { type: "button", onClick: () => refresh(n => n + 1), children: [_jsx(RotateCw, { size: 14 }), zh ? '重新加载' : 'Reload'] })] }), _jsx(GifEditNotice, { edit: edit }), !shown && collection ? _jsxs("div", { className: "ig-chat-row ig-chat-fetch", children: [collection.navigation, _jsx("span", { role: "status", children: !error && t('loading') }), collection.downloadAll] }) : !shown && !error && _jsx("div", { className: "ig-chat-pending", role: "status", children: t('loading') }), shown && comparing ? _jsx(VersionCompare, { original: attachment, url: url, version: versionCurrent, zh: zh })
                : shown && single ? _jsxs("div", { className: gifPopupOpen ? 'dsh-ig-container is-gif-open' : 'dsh-ig-container', children: [gif.player !== undefined
                            ? _jsx(GifStage, { player: gif.player, stage: "card", className: "dsh-ig-image", alt: activeAttachment?.name ?? 'Generated image', poster: url, onClick: () => { if (!isRegenerating)
                                    setPreviewOpen(true); }, onDragStart: onDragStart })
                            : _jsx("img", { className: "dsh-ig-image", src: url, role: "button", tabIndex: 0, onKeyDown: event => {
                                    if (!isRegenerating && (event.key === 'Enter' || event.key === ' ')) {
                                        event.preventDefault();
                                        setPreviewOpen(true);
                                    }
                                }, alt: activeResult?.prompt || expand, onClick: () => { if (!isRegenerating)
                                    setPreviewOpen(true); } }, url), _jsx(GifCardOverlay, { gif: gif, onOpenChange: setGifPopupOpen }), _jsx(GifCardEditChip, { edit: edit, onOpen: () => { if (!isRegenerating)
                                setPreviewOpen(true); } }), isRegenerating ? (_jsxs("div", { className: "dsh-ig-regenerate-overlay", children: [_jsx("div", { className: "dsh-ig-regenerate-spinner" }), _jsx("span", { className: "dsh-ig-regenerate-overlay-text", children: t('regenerating') }), edit.finishing ? null : _jsx("button", { type: "button", className: "dsh-ig-regenerate-overlay-cancel", onClick: cancelRegenerate, children: t('cancel') })] })) : null] }) : null, !shown && error && collection && _jsx("div", { className: "ig-chat-row", children: collection.downloadAll }), shown && !isRegenerating && _jsxs("div", { className: "ig-chat-row ig-chat-actions", children: [collection?.navigation, !gif.animated && _jsx(PictureActions, { zh: zh, blob: blob, current: { attachment: activeAttachment, position: collection?.position ?? 1 }, pictures: collection?.pictures }, String(activeAttachment.attachmentId)), _jsx("span", { className: "ig-chat-end" }), canRegenerate && _jsx("button", { type: "button", onClick: openRegenerate, "aria-label": t('regenerate'), title: t('regenerate'), children: _jsx(RotateCw, { size: 15 }) }), _jsx("button", { type: "button", className: "ig-chat-zoom", "aria-label": expand, title: expand, onClick: () => setPreviewOpen(true), children: _jsx(Maximize2, { size: 15 }) }), gif.player ? _jsx(GifToolbarDownload, { gif: gif, onOpenChange: setGifPopupOpen }) :
                        _jsx("button", { type: "button", "aria-label": t('download'), title: t('download'), onClick: download, children: _jsx(Download, { size: 16 }) }), _jsx("button", { type: "button", "aria-expanded": details, "aria-label": more, title: more, onClick: () => showDetails(!details), children: _jsx(Ellipsis, { size: 17 }) })] }), toast && _jsx("div", { role: "status", className: "ig-chat-note", children: toast }), versionTotal > 1 && _jsxs("div", { className: "ig-chat-row ig-chat-versions", children: [_jsx("button", { type: "button", title: t('versionPrevious'), disabled: revisionChain.currentIndex === 0 || isRegenerating, onClick: () => selectVersion(revisionChain.currentIndex - 1), children: _jsx(ChevronLeft, { size: 15 }) }), _jsxs("span", { "aria-live": "polite", children: ["V", versionCurrent, " / ", versionTotal] }), _jsx("button", { type: "button", title: t('versionNext'), disabled: versionCurrent === versionTotal || isRegenerating, onClick: () => selectVersion(revisionChain.currentIndex + 1), children: _jsx(ChevronRight, { size: 15 }) }), selectedRevision && !gif.animated && !isRegenerating && _jsxs("button", { type: "button", "aria-pressed": comparing, onClick: () => {
                            collection?.focus(true);
                            setCompare(!comparing);
                        }, children: [_jsx(Columns2, { size: 14 }), zh ? '对比原图' : 'Compare'] }), selectedRevision && _jsx("small", { children: zh ? '原回答对应 V1' : 'Original reply refers to V1' })] }), details && shown && _jsxs("div", { className: "ig-chat-details", children: [_jsxs("div", { className: "ig-chat-row", children: [collection?.downloadAll, _jsxs("button", { type: "button", onClick: copy, children: [_jsx(Copy, { size: 14 }), gif.player ? gif.t('gifCopyFrame') : t('copyImg')] }), (opensSavedFile || !openFile) && _jsxs("button", { type: "button", onClick: openNewTab, children: [_jsx(ExternalLink, { size: 14 }), opensSavedFile ? gif.t('openInSidebar') : t('openNewTab')] }), _jsxs("button", { type: "button", onClick: async () => {
                                    try {
                                        await navigator.clipboard.writeText(activeResult?.prompt ?? '');
                                        setToast(zh ? '已复制提示词' : 'Prompt copied', 1800);
                                    }
                                    catch {
                                        setToast(t('copyFailed'), 1800);
                                    }
                                }, children: [_jsx(Copy, { size: 14 }), zh ? '复制提示词' : 'Copy prompt'] })] }), _jsx("span", { children: [activeResult?.model, activeAttachment.width + ' × ' + activeAttachment.height, selectedRevision === undefined && result?.seed !== undefined ? 'Seed ' + result.seed : ''].filter(Boolean).join(' · ') }), _jsx("p", { children: activeResult?.prompt }), savedTo && _jsxs("div", { className: "dsh-ig-savedto", children: [t('savedToPath'), " ", openFile ? _jsx("button", { type: "button", className: "dsh-ig-savedto-open", onClick: () => openFile(savedTo), children: savedTo }) : savedTo] })] }), previewOpen && shown && gif.player !== undefined
                ? _jsx(GifEditLightbox, { edit: edit, gif: gif, player: gif.player, alt: activeAttachment?.name ?? 'Generated image preview', poster: url, onClose: () => { setPreviewOpen(false); }, onDragStart: onDragStart })
                : null, previewOpen && shown && gif.player === undefined ? _jsxs(StudioViewer, { lang: lang, provider: activeResult?.provider ?? '', model: activeResult?.model ?? '', prompt: activeResult?.prompt ?? '', close: () => setPreviewOpen(false), actions: _jsxs(_Fragment, { children: [_jsx("button", { className: "dsh-ig-lightbox-btn", type: "button", onClick: copy, children: t("copyImg") }), _jsx("button", { className: "dsh-ig-lightbox-btn", type: "button", onClick: download, children: t("download") })] }), children: [_jsx("div", { className: "dsh-ig-lightbox-img-wrap", children: _jsx("img", { className: "dsh-ig-lightbox-img", src: url, alt: activeAttachment?.name ?? 'Generated image preview', onClick: (e) => { e.stopPropagation(); } }) }), _jsx(GifEditDoneDock, { edit: edit, onFinish: () => { setPreviewOpen(false); } })] }) : null, regenerateOpen && canRegenerate ? _jsxs(ChatDialog, { title: t('regenerateTitle'), close: cancelRegenerate, children: [_jsxs("div", { className: "ig-chat-row ig-chat-regen", children: [shown && _jsx("img", { src: url, alt: "" }), _jsxs("div", { children: [_jsx("strong", { children: t('regenerateTitle') }), _jsx("small", { children: activeResult?.model })] })] }), !gif.animated && _jsxs(_Fragment, { children: [_jsxs("div", { className: "ig-chat-switch", "data-redraw": !useCurrentImage, children: [_jsx("button", { type: "button", "aria-pressed": useCurrentImage, onClick: () => setUseCurrentImage(true), children: zh ? '用当前图修改' : 'Edit current image' }), _jsx("button", { type: "button", "aria-pressed": !useCurrentImage, onClick: () => setUseCurrentImage(false), children: zh ? '仅按文字重画' : 'Text only' })] }), _jsx("small", { children: useCurrentImage
                                    ? (zh ? `参考 V${versionCurrent} · 比例 ${regenerateRequest?.ratio === 'auto' ? '自动' : regenerateRequest?.ratio}，写下想改的地方。` : `Use V${versionCurrent} · ${regenerateRequest?.ratio}. Describe your changes.`)
                                    : (zh ? '不使用参考图，主体、构图和比例可能改变。' : 'No reference image. The subject, composition and aspect ratio may change.') })] }), _jsx("div", { className: "ig-chat-brief", children: _jsx("textarea", { "aria-label": t('prompt'), rows: 5, ref: regenerateTextareaRef, value: regeneratePrompt, disabled: isRegenerating, onChange: (event) => setRegeneratePrompt(event.target.value), onKeyDown: (event) => {
                                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                                    event.preventDefault();
                                    void regenerate();
                                }
                            } }) }), regenerateError ? _jsx("span", { className: "ig-chat-error", role: "alert", children: regenerateError }) : null, _jsx("small", { children: regenerateHint ?? t('regenerateHint') }), _jsxs("div", { className: "ig-chat-row", children: [_jsx("button", { type: "button", className: "ig-chat-end", onClick: cancelRegenerate, children: t('cancel') }), _jsxs("button", { type: "button", className: "ig-chat-primary", disabled: isRegenerating || regeneratePrompt.trim().length === 0, onClick: () => { void regenerate(); }, children: [_jsx(RotateCw, { size: 15 }), t('confirmRegenerate')] })] })] }) : null] });
}
/**
 * Card for a vector result. DSH attachments store raster formats only, so the
 * markup the model received is rendered here as a data URL: the picture shows
 * in the conversation exactly like a bitmap card, with vector-only actions
 * (copy markup, download .svg).
 */
function SvgResultCard({ result, locale, openFile, hidden = false }) {
    const lang = usePluginLanguage(locale);
    const t = pluginT(lang);
    const markup = result.svg ?? '';
    const [previewOpen, setPreviewOpen] = useState(false);
    const [toast, setToast] = useStudioToast();
    const savedTo = result.savedTo;
    // A percent-encoded data URL avoids base64 limits for large documents and
    // keeps the markup readable in devtools. <img> never runs scripts.
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
    const copyMarkup = () => {
        const flash = (message) => {
            setToast(message, 2000);
        };
        // navigator.clipboard is missing outside a secure context.
        if (typeof navigator.clipboard?.writeText !== 'function') {
            flash(t('copyFailed'));
            return;
        }
        void navigator.clipboard.writeText(markup).then(() => { flash(t('svgCopy')); }).catch(() => { flash(t('copyFailed')); });
    };
    const download = () => {
        const name = savedTo?.split(/[\\/]/).pop() ?? 'image.svg';
        const blobUrl = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
        const anchor = document.createElement('a');
        anchor.href = blobUrl;
        anchor.download = name.endsWith('.svg') ? name : `${name}.svg`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => { URL.revokeObjectURL(blobUrl); }, 10_000);
    };
    if (hidden)
        return null;
    return _jsxs("section", { className: "dsh-ig-result", "aria-label": t('generatedTitle'), children: [_jsxs("div", { className: "dsh-ig-result-title", children: [t('generatedTitle'), _jsx("span", { className: "dsh-ig-tag dsh-ig-svg-badge", title: t('svgPreviewHint'), children: t('svgBadge') })] }), savedTo !== undefined
                ? _jsxs("div", { className: "dsh-ig-savedto", children: [t('savedToPath'), ": ", openFile === undefined ? savedTo : _jsx("button", { type: "button", className: "dsh-ig-savedto-open", title: savedTo, onClick: () => { openFile(savedTo); }, children: savedTo })] })
                : null, _jsxs("div", { className: "dsh-ig-container", children: [_jsx("img", { className: "dsh-ig-image", src: url, alt: result.prompt || 'Generated SVG', onClick: () => { setPreviewOpen(true); } }), _jsxs("div", { className: toast !== undefined ? 'dsh-ig-toolbar is-pinned' : 'dsh-ig-toolbar', children: [_jsx("button", { type: "button", className: "dsh-ig-tool-btn", title: t('svgCopy'), onClick: copyMarkup, children: _jsxs("svg", { width: "15", height: "15", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M16 18l6-6-6-6" }), _jsx("path", { d: "M8 6l-6 6 6 6" })] }) }), _jsx("button", { type: "button", className: "dsh-ig-tool-btn", title: t('svgDownload'), onClick: download, children: _jsxs("svg", { width: "15", height: "15", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), _jsx("polyline", { points: "7 10 12 15 17 10" }), _jsx("line", { x1: "12", y1: "15", x2: "12", y2: "3" })] }) }), openFile !== undefined && savedTo !== undefined
                                ? _jsx("button", { type: "button", className: "dsh-ig-tool-btn", title: t('openNewTab'), onClick: () => { openFile(savedTo); }, children: _jsxs("svg", { width: "15", height: "15", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }), _jsx("polyline", { points: "15 3 21 3 21 9" }), _jsx("line", { x1: "10", y1: "14", x2: "21", y2: "3" })] }) })
                                : null, toast && _jsx(StudioToast, { message: toast })] })] }), previewOpen ? _jsx(StudioViewer, { lang: lang, provider: "SVG", prompt: result.prompt, close: () => setPreviewOpen(false), actions: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "dsh-ig-lightbox-btn", onClick: copyMarkup, children: t("svgCopy") }), _jsx("button", { type: "button", className: "dsh-ig-lightbox-btn", onClick: download, children: t("svgDownload") })] }), children: _jsx("div", { className: "dsh-ig-lightbox-img-wrap", children: _jsx("img", { className: "dsh-ig-lightbox-img", src: url, alt: result.prompt || 'Generated SVG preview', onClick: (event) => { event.stopPropagation(); } }) }) }) : null] });
}
function imageResultFromBlock(block) {
    const attachment = imageRef(block);
    const blockValue = block;
    const meta = blockValue.meta ?? blockValue.resultView?.meta;
    if (attachment === undefined)
        return imageResultsFromMeta(meta)[0];
    const sourceIds = Array.isArray(blockValue.call?.args?.source_attachment_ids)
        ? blockValue.call?.args?.source_attachment_ids
        : typeof blockValue.call?.args?.source_attachment_id === 'string'
            ? [blockValue.call?.args?.source_attachment_id]
            : undefined;
    const original = originalFromMeta(meta?.original);
    return {
        attachment,
        prompt: typeof meta?.prompt === 'string' ? meta.prompt : blockValue.call?.args?.prompt ?? 'Generated Image',
        provider: typeof meta?.provider === 'string' ? meta.provider : 'google',
        model: typeof meta?.model === 'string' ? meta.model : '',
        output: typeof meta?.output === 'string' ? meta.output : '',
        ...(typeof meta?.savedTo === 'string' ? { savedTo: meta.savedTo } : {}),
        ...(typeof meta?.seed === 'number' ? { seed: meta.seed } : {}),
        ...(sourceIds !== undefined && sourceIds.length > 0 ? { sourceAttachmentIds: sourceIds } : {}),
        ...(original === undefined ? {} : { original }),
    };
}
//# sourceMappingURL=image-result-view.js.map