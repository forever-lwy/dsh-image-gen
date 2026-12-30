import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/** In-chat interactive confirmation card for AI-proposed custom image and/or video channels. */
import { useEffect, useState } from 'react';
import { Check, ExternalLink, Film, PlugZap, Sparkles, Wrench } from 'lucide-react';
import { CUSTOM_CHANNEL_LIVE_TEST_ROUTE, openAICompatKeyRef, resolveModelExclusions, } from '../shared.js';
import { assertUniqueVideoCredentialRefs, defaultVideoKeyRef, videoRows, } from '../video-config.js';
import { pickLocaleText, uiLanguage } from './locale-language.js';
import { writeSetting } from './settings-write.js';
const CUSTOM_CHANNEL_PROPOSAL_KIND = 'dsh-custom-channel-proposal';
function isProposalData(value) {
    if (typeof value !== 'object' || value === null || Array.isArray(value))
        return false;
    const record = value;
    const hasModel = typeof record.model === 'string' && record.model.length > 0;
    const hasVideoModel = typeof record.videoModel === 'string' && record.videoModel.length > 0;
    return typeof record.proposalId === 'string'
        && typeof record.revision === 'number'
        && typeof record.channelId === 'string'
        && typeof record.label === 'string'
        && typeof record.baseURL === 'string'
        && (hasModel || hasVideoModel);
}
function extractNode(event) {
    if (!['tool/result', 'tool/ptc-dispatch'].includes(event.type) || event.data.isError)
        return undefined;
    const data = event.data;
    const info = data.meta;
    if (info?.kind === CUSTOM_CHANNEL_PROPOSAL_KIND && isProposalData(info.proposal)) {
        return { proposalId: info.proposal.proposalId, revision: info.proposal.revision, seq: event.seq, proposal: info.proposal };
    }
    if (data.name !== 'propose_custom_channel' || !Array.isArray(data.content))
        return undefined;
    try {
        const text = data.content.find(block => block?.type === 'text')?.text;
        if (typeof text !== 'string')
            return undefined;
        const parsed = JSON.parse(text);
        if (isProposalData(parsed.proposal)) {
            return { proposalId: parsed.proposal.proposalId, revision: parsed.proposal.revision, seq: event.seq, proposal: parsed.proposal };
        }
    }
    catch {
        return undefined;
    }
    return undefined;
}
export const customChannelProposalDefinition = {
    kind: CUSTOM_CHANNEL_PROPOSAL_KIND,
    target: 'chat',
    match(event) {
        const parsed = extractNode(event);
        return parsed ? { id: parsed.proposalId, role: 'start' } : null;
    },
    start(_prev, { event }) {
        return extractNode(event);
    },
    update({ state }, { event }) {
        const next = extractNode(event);
        if (!next)
            return state;
        return next.revision >= state.revision ? next : state;
    },
    buildViewNode({ key, id, state }) {
        if (!state)
            return null;
        return {
            key,
            id,
            kind: CUSTOM_CHANNEL_PROPOSAL_KIND,
            target: 'chat',
            location: { kind: 'session' },
            anchorSeq: state.seq,
            visibility: 'visible',
            data: state,
        };
    },
};
function normalizeOriginPath(raw) {
    try {
        const url = new URL(raw.trim());
        return `${url.origin.toLowerCase()}${url.pathname.replace(/\/+$/, '')}`;
    }
    catch {
        return raw.trim().replace(/\/+$/, '');
    }
}
export function CustomChannelProposalCard(props) {
    const zh = uiLanguage(props.locale?.getSnapshot?.().active) === 'zh';
    const proposal = props.node.data.proposal;
    const hasImage = Boolean(proposal.model);
    const hasVideo = Boolean(proposal.videoModel);
    const videoRowId = `openai-compat:${proposal.channelId}`;
    const videoBaseURL = proposal.videoBaseURL ?? proposal.baseURL;
    const imageKeyRef = openAICompatKeyRef(proposal.channelId);
    const videoKeyRef = defaultVideoKeyRef('openai-compat', proposal.channelId);
    const snapshot = props.scope.getSnapshot();
    const writable = snapshot.writable !== false;
    const existingImageChannel = snapshot.value?.openaiCompatChannels?.find(entry => entry.id === proposal.channelId);
    const existingVideoChannel = snapshot.value?.videoChannels?.[videoRowId];
    const imageEndpointChanged = existingImageChannel !== undefined
        && normalizeOriginPath(existingImageChannel.baseURL) !== normalizeOriginPath(proposal.baseURL);
    const videoEndpointChanged = existingVideoChannel !== undefined
        && normalizeOriginPath(existingVideoChannel.baseURL) !== normalizeOriginPath(videoBaseURL);
    const [enableImage, setEnableImage] = useState(hasImage);
    const [enableVideo, setEnableVideo] = useState(hasVideo);
    const [shareKey, setShareKey] = useState(hasImage && hasVideo);
    const [imageKeyInput, setImageKeyInput] = useState('');
    const [videoKeyInput, setVideoKeyInput] = useState('');
    const [hasSavedImageKey, setHasSavedImageKey] = useState(false);
    const [hasSavedVideoKey, setHasSavedVideoKey] = useState(false);
    const [setDefaultImage, setSetDefaultImage] = useState(false);
    const [setDefaultVideo, setSetDefaultVideo] = useState(false);
    const [saving, setSaving] = useState(false);
    const [savedImage, setSavedImage] = useState(existingImageChannel !== undefined);
    const [savedVideo, setSavedVideo] = useState(existingVideoChannel !== undefined && !existingVideoChannel.removed);
    const [saveMessage, setSaveMessage] = useState('');
    const [saveError, setSaveError] = useState('');
    const [testingMode, setTestingMode] = useState(undefined);
    const [testError, setTestError] = useState(undefined);
    const [previewDataUrl, setPreviewDataUrl] = useState('');
    const [videoTestResult, setVideoTestResult] = useState(undefined);
    const [copiedError, setCopiedError] = useState(false);
    useEffect(() => {
        let active = true;
        if (!props.credentialsAvailable())
            return;
        const refs = [imageKeyRef, videoKeyRef];
        void props.credentials.describe(refs).then(res => {
            if (!active || !res.ok)
                return;
            setHasSavedImageKey(res.value?.[imageKeyRef]?.configured === true);
            setHasSavedVideoKey(res.value?.[videoKeyRef]?.configured === true);
        }).catch(() => { });
        return () => { active = false; };
    }, [imageKeyRef, videoKeyRef, props.credentials, props.credentialsAvailable, proposal.revision]);
    const useImage = hasImage && enableImage;
    const useVideo = hasVideo && enableVideo;
    const useSharedInput = useImage && useVideo && shareKey;
    const hasImageCustomProtocol = Boolean(proposal.customProtocol && Object.keys(proposal.customProtocol).length > 0);
    const hasEditCapability = hasImageCustomProtocol
        ? Boolean(proposal.customProtocol?.editBody)
        : Boolean(proposal.editModel);
    const hasVideoCustomProtocol = Boolean(proposal.videoProtocol && Object.keys(proposal.videoProtocol).length > 0);
    const videoPollSummary = hasVideoCustomProtocol
        ? `${proposal.videoProtocol?.pollMethod ?? 'GET'} ${proposal.videoProtocol?.pollPath ?? 'videos/{{id}}'}`
        : 'GET videos/{{id}}';
    const handleSave = async () => {
        if (saving || !writable)
            return;
        if (!useImage && !useVideo) {
            setSaveError(zh ? '请至少勾选一项能力（图片生成或视频生成）。' : 'Select at least one capability (image or video).');
            return;
        }
        const nextImageKey = imageKeyInput.trim();
        const nextVideoKey = useSharedInput ? nextImageKey : videoKeyInput.trim();
        if (useImage && !nextImageKey && (!hasSavedImageKey || imageEndpointChanged)) {
            setSaveError(zh
                ? (imageEndpointChanged ? '图片接口地址已变更，请重新输入 API Key 后再保存。' : '请先填入图片 API Key 再保存。')
                : (imageEndpointChanged ? 'Image endpoint changed. Re-enter the API key before saving.' : 'Enter an image API key before saving.'));
            return;
        }
        if (useVideo && !nextVideoKey && (!hasSavedVideoKey || videoEndpointChanged)) {
            setSaveError(zh
                ? (videoEndpointChanged ? '视频接口地址已变更，请重新输入 API Key 后再保存。' : '请先填入视频 API Key 再保存。')
                : (videoEndpointChanged ? 'Video endpoint changed. Re-enter the API key before saving.' : 'Enter a video API key before saving.'));
            return;
        }
        setSaving(true);
        setSaveError('');
        setSaveMessage('');
        setTestError(undefined);
        setPreviewDataUrl('');
        setVideoTestResult(undefined);
        try {
            const rejected = zh ? '宿主拒绝保存设置。' : 'Host rejected saving settings.';
            const currentSnapshot = props.scope.getSnapshot().value ?? {};
            if (useImage && imageEndpointChanged && hasSavedImageKey) {
                if (!props.credentialsAvailable() || typeof props.credentials.unset !== 'function') {
                    throw new Error(zh ? '无法清理旧图片凭据，请先在设置页更换接口地址。' : 'Cannot clear previous image credential. Update the endpoint in Settings.');
                }
                const unsetResult = await props.credentials.unset(imageKeyRef);
                if (!unsetResult.ok)
                    throw new Error(unsetResult.error?.message ?? (zh ? '清理旧图片 Key 失败' : 'Failed to clear previous image key'));
                setHasSavedImageKey(false);
            }
            if (useVideo && videoEndpointChanged && hasSavedVideoKey) {
                if (!props.credentialsAvailable() || typeof props.credentials.unset !== 'function') {
                    throw new Error(zh ? '无法清理旧视频凭据，请先在设置页更换接口地址。' : 'Cannot clear previous video credential. Update the endpoint in Settings.');
                }
                const unsetResult = await props.credentials.unset(videoKeyRef);
                if (!unsetResult.ok)
                    throw new Error(unsetResult.error?.message ?? (zh ? '清理旧视频 Key 失败' : 'Failed to clear previous video key'));
                setHasSavedVideoKey(false);
            }
            if (useImage && proposal.model) {
                const currentChannels = currentSnapshot.openaiCompatChannels ?? [];
                const previous = currentChannels.find(entry => entry.id === proposal.channelId);
                const proposedDefault = proposal.model.trim();
                // Only the default model is explicitly re-selected by saving this card.
                // Optional recommendations the user already removed stay removed.
                const excludedModels = resolveModelExclusions(previous?.excludedModels, [proposedDefault]);
                const excluded = new Set(excludedModels);
                const models = [...new Set([proposedDefault, ...(proposal.models ?? [])].map(value => value.trim()).filter(Boolean))]
                    .filter(value => !excluded.has(value));
                const updatedChannel = {
                    ...(previous ?? { id: proposal.channelId, label: proposal.label, keyRef: imageKeyRef, baseURL: proposal.baseURL, model: proposal.model }),
                    id: proposal.channelId,
                    label: proposal.label,
                    keyRef: imageKeyRef,
                    baseURL: proposal.baseURL,
                    model: proposedDefault,
                    models,
                    ...(proposal.editModel !== undefined ? { editModel: proposal.editModel } : {}),
                    ...(proposal.sizes !== undefined ? { sizes: proposal.sizes } : {}),
                    ...(proposal.customProtocol !== undefined ? { customProtocol: proposal.customProtocol } : {}),
                };
                if (proposal.customProtocol === undefined)
                    delete updatedChannel.customProtocol;
                if (excludedModels.length > 0)
                    updatedChannel.excludedModels = excludedModels;
                else
                    delete updatedChannel.excludedModels;
                const nextChannels = previous !== undefined
                    ? currentChannels.map(entry => entry.id === proposal.channelId ? updatedChannel : entry)
                    : [...currentChannels, updatedChannel];
                await writeSetting(props.scope, 'openaiCompatChannels', nextChannels, rejected);
                if (nextImageKey.length > 0) {
                    if (!props.credentialsAvailable())
                        throw new Error(zh ? '当前环境不支持保存凭据。' : 'Credential storage is unavailable.');
                    const res = await props.credentials.set(imageKeyRef, nextImageKey);
                    if (!res.ok)
                        throw new Error(res.error?.message ?? (zh ? '保存图片 API Key 失败' : 'Failed to save image API key'));
                    setHasSavedImageKey(true);
                }
                if (setDefaultImage) {
                    await writeSetting(props.scope, 'provider', 'openai-compat', rejected);
                    await writeSetting(props.scope, 'openaiCompatActiveChannel', proposal.channelId, rejected);
                }
                setSavedImage(true);
            }
            if (useVideo && proposal.videoModel) {
                const currentVideoChannels = currentSnapshot.videoChannels ?? {};
                const previous = currentVideoChannels[videoRowId];
                const updatedVideo = {
                    ...(previous ?? { model: proposal.videoModel, baseURL: videoBaseURL, keyRef: videoKeyRef, extraBody: {} }),
                    label: proposal.label,
                    model: proposal.videoModel,
                    baseURL: videoBaseURL,
                    keyRef: videoKeyRef,
                    removed: false,
                    extraBody: previous?.extraBody ?? {},
                    ...(proposal.videoProtocol !== undefined ? { customProtocol: proposal.videoProtocol } : {}),
                };
                if (proposal.videoProtocol === undefined)
                    delete updatedVideo.customProtocol;
                const nextVideoChannels = { ...currentVideoChannels, [videoRowId]: updatedVideo };
                assertUniqueVideoCredentialRefs(videoRows({ ...currentSnapshot, videoChannels: nextVideoChannels }));
                if (nextVideoKey.length > 0) {
                    if (!props.credentialsAvailable())
                        throw new Error(zh ? '当前环境不支持保存凭据。' : 'Credential storage is unavailable.');
                    const res = await props.credentials.set(videoKeyRef, nextVideoKey);
                    if (!res.ok)
                        throw new Error(res.error?.message ?? (zh ? '保存视频 API Key 失败' : 'Failed to save video API key'));
                    setHasSavedVideoKey(true);
                }
                await writeSetting(props.scope, 'videoChannels', nextVideoChannels, rejected);
                if (setDefaultVideo) {
                    await writeSetting(props.scope, 'videoSource', videoRowId, rejected);
                }
                setSavedVideo(true);
            }
            setImageKeyInput('');
            setVideoKeyInput('');
            const savedPlaces = [];
            if (useImage)
                savedPlaces.push(zh ? '图片生成 → OpenAI-compatible 中转' : 'Image generation → OpenAI-compatible relays');
            if (useVideo)
                savedPlaces.push(zh ? '视频生成 → OpenAI-compatible 视频' : 'Video generation → OpenAI-compatible video');
            setSaveMessage(zh ? `已保存到「${savedPlaces.join('、')}」。` : `Saved to ${savedPlaces.join(' and ')}.`);
        }
        catch (cause) {
            setSaveError(cause instanceof Error ? cause.message : String(cause));
        }
        finally {
            setSaving(false);
        }
    };
    const handleLiveTest = async (mode) => {
        if (testingMode !== undefined)
            return;
        if (mode === 'image' && !savedImage)
            return;
        if (mode === 'video' && !savedVideo)
            return;
        setTestingMode(mode);
        setTestError(undefined);
        if (mode === 'image')
            setPreviewDataUrl('');
        else
            setVideoTestResult(undefined);
        setCopiedError(false);
        try {
            const response = await fetch(CUSTOM_CHANNEL_LIVE_TEST_ROUTE, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ channelId: proposal.channelId, mode }),
            });
            const payload = await response.json().catch(() => null);
            if (!response.ok || !payload?.ok) {
                setTestError({ mode, message: payload?.error || `HTTP ${String(response.status)}` });
            }
            else if (mode === 'image' && typeof payload.previewDataUrl === 'string') {
                setPreviewDataUrl(payload.previewDataUrl);
            }
            else if (mode === 'video' && typeof payload.taskId === 'string') {
                setVideoTestResult({ taskId: payload.taskId, status: payload.status ?? 'queued' });
            }
        }
        catch (cause) {
            setTestError({ mode, message: cause instanceof Error ? cause.message : String(cause) });
        }
        finally {
            setTestingMode(undefined);
        }
    };
    const handleCopyError = async () => {
        if (!testError)
            return;
        const modeLabel = testError.mode === 'video' ? (zh ? '视频提交' : 'video submit') : (zh ? '生图' : 'image generation');
        const prompt = zh
            ? `自定义渠道「${proposal.label}」实测${modeLabel}报错，请帮我修正协议并原地更新卡片（proposal_id: ${proposal.proposalId}，revision: ${String(proposal.revision + 1)}，channel_id: ${proposal.channelId}，mode: ${testError.mode}）：\n\n${testError.message}`
            : `Live ${modeLabel} test failed for custom channel "${proposal.label}". Please fix the protocol and update the card in place (proposal_id: ${proposal.proposalId}, revision: ${String(proposal.revision + 1)}, channel_id: ${proposal.channelId}, mode: ${testError.mode}):\n\n${testError.message}`;
        try {
            await navigator.clipboard.writeText(prompt);
            setCopiedError(true);
        }
        catch {
            setCopiedError(false);
        }
    };
    const needsSingleKeyPlaceholder = (() => {
        if (useImage && useVideo && shareKey) {
            return hasSavedImageKey && hasSavedVideoKey && !imageEndpointChanged && !videoEndpointChanged;
        }
        if (useImage)
            return hasSavedImageKey && !imageEndpointChanged;
        if (useVideo)
            return hasSavedVideoKey && !videoEndpointChanged;
        return false;
    })();
    return (_jsxs("section", { className: "dsh-ig-custom-card", "data-custom-channel-card": proposal.channelId, children: [_jsxs("div", { className: "dsh-ig-custom-card-head", children: [_jsxs("span", { className: "dsh-ig-custom-card-title", children: [_jsx(PlugZap, { size: 16, "aria-hidden": "true" }), _jsx("span", { children: zh ? `接入自定义渠道：${proposal.label}` : `Custom channel: ${proposal.label}` }), proposal.revision > 1 ? _jsxs("span", { className: "dsh-ig-badge dsh-ig-badge-neutral", children: ["v", proposal.revision] }) : null] }), _jsx("span", { className: "dsh-ig-custom-card-url", children: proposal.baseURL })] }), _jsxs("div", { className: "dsh-ig-custom-card-badges", children: [hasImage ? _jsx("span", { className: "dsh-ig-badge dsh-ig-badge-ok", children: zh ? '文生图' : 'Text-to-image' }) : null, hasImage && hasEditCapability ? _jsx("span", { className: "dsh-ig-badge dsh-ig-badge-ok", children: zh ? '图生图' : 'Image edit' }) : null, hasVideo ? _jsx("span", { className: "dsh-ig-badge dsh-ig-badge-ok", children: zh ? '视频生成' : 'Video' }) : null, hasImageCustomProtocol || hasVideoCustomProtocol ? _jsx("span", { className: "dsh-ig-badge dsh-ig-badge-neutral", children: zh ? '自定义协议' : 'Custom protocol' }) : null] }), hasImage && hasVideo ? (_jsxs("div", { className: "dsh-ig-row-buttons", children: [_jsxs("label", { className: "dsh-ig-check-row", children: [_jsx("input", { type: "checkbox", checked: enableImage, onChange: event => setEnableImage(event.target.checked), disabled: saving || !writable }), _jsx("span", { children: zh ? '启用图片生成' : 'Enable image' })] }), _jsxs("label", { className: "dsh-ig-check-row", children: [_jsx("input", { type: "checkbox", checked: enableVideo, onChange: event => setEnableVideo(event.target.checked), disabled: saving || !writable }), _jsx("span", { children: zh ? '启用视频生成' : 'Enable video' })] })] })) : null, _jsxs("div", { className: "dsh-ig-custom-card-meta", children: [hasImage ? _jsxs("div", { children: [_jsxs("strong", { children: [zh ? '图片默认模型' : 'Image model', "\uFF1A"] }), _jsx("code", { children: proposal.model })] }) : null, hasImage && proposal.editModel ? _jsxs("div", { children: [_jsxs("strong", { children: [zh ? '图生图模型' : 'Edit model', "\uFF1A"] }), _jsx("code", { children: proposal.editModel })] }) : null, hasImage && proposal.sizes && Object.keys(proposal.sizes).length > 0 ? (_jsxs("div", { children: [_jsxs("strong", { children: [zh ? '支持比例' : 'Supported ratios', "\uFF1A"] }), _jsx("code", { children: Object.keys(proposal.sizes).join(', ') })] })) : null, hasVideo ? (_jsxs("div", { children: [_jsxs("strong", { children: [zh ? '视频默认模型' : 'Video model', "\uFF1A"] }), _jsx("code", { children: proposal.videoModel }), ' · ', _jsx("span", { className: "dsh-ig-hint", children: zh ? `轮询 ${videoPollSummary}` : `Poll ${videoPollSummary}` })] })) : null, hasVideo && proposal.videoBaseURL && proposal.videoBaseURL !== proposal.baseURL ? (_jsxs("div", { className: "dsh-ig-hint", children: [zh ? '视频地址' : 'Video endpoint', ": ", _jsx("code", { children: proposal.videoBaseURL })] })) : null, proposal.notes ? _jsx("div", { className: "dsh-ig-hint", children: proposal.notes }) : null, proposal.apiKeyUrl ? (_jsxs("a", { className: "dsh-ig-link", href: proposal.apiKeyUrl, target: "_blank", rel: "noopener noreferrer", children: [zh ? '去官方获取 Key' : 'Get API key', " ", _jsx(ExternalLink, { size: 12, style: { verticalAlign: 'middle' }, "aria-hidden": "true" })] })) : null] }), hasImageCustomProtocol ? (_jsxs("details", { className: "dsh-ig-custom-card-details", children: [_jsx("summary", { children: zh ? '查看图片协议模板 JSON' : 'View image protocol template JSON' }), _jsx("pre", { children: JSON.stringify(proposal.customProtocol, null, 2) })] })) : null, hasVideoCustomProtocol ? (_jsxs("details", { className: "dsh-ig-custom-card-details", children: [_jsx("summary", { children: zh ? '查看视频协议模板 JSON' : 'View video protocol template JSON' }), _jsx("pre", { children: JSON.stringify(proposal.videoProtocol, null, 2) })] })) : null, useImage && useVideo ? (_jsxs("label", { className: "dsh-ig-check-row", children: [_jsx("input", { type: "checkbox", checked: shareKey, onChange: event => setShareKey(event.target.checked), disabled: saving || !writable }), _jsx("span", { className: "dsh-ig-hint", children: zh ? '图片与视频共用此 API Key（同时写入各自独立凭据槽）' : 'Share one API key for image and video (stored in separate slots)' })] })) : null, useSharedInput || (useImage && !useVideo) ? (_jsxs("label", { className: "dsh-ig-field", children: [_jsx("span", { className: "dsh-ig-label", children: zh ? 'API Key（仅存本机凭据库，不会发给对话 AI）' : 'API key (stored locally, never sent to chat AI)' }), _jsx("input", { className: "dsh-ig-input", type: "password", autoComplete: "off", value: imageKeyInput, onChange: event => setImageKeyInput(event.target.value), placeholder: needsSingleKeyPlaceholder ? (zh ? '已保存（留空保留原 Key）' : 'Saved (leave blank to keep)') : 'sk-...', disabled: saving || !writable || !props.credentialsAvailable() })] })) : null, !useSharedInput && useImage && useVideo ? (_jsxs("label", { className: "dsh-ig-field", children: [_jsx("span", { className: "dsh-ig-label", children: zh ? '图片 API Key' : 'Image API key' }), _jsx("input", { className: "dsh-ig-input", type: "password", autoComplete: "off", value: imageKeyInput, onChange: event => setImageKeyInput(event.target.value), placeholder: hasSavedImageKey && !imageEndpointChanged ? (zh ? '已保存（留空保留原 Key）' : 'Saved (leave blank to keep)') : 'sk-...', disabled: saving || !writable || !props.credentialsAvailable() })] })) : null, useVideo && !useSharedInput ? (_jsxs("label", { className: "dsh-ig-field", children: [_jsx("span", { className: "dsh-ig-label", children: zh ? '视频 API Key（仅存本机凭据库，不会发给对话 AI）' : 'Video API key (stored locally, never sent to chat AI)' }), _jsx("input", { className: "dsh-ig-input", type: "password", autoComplete: "off", value: videoKeyInput, onChange: event => setVideoKeyInput(event.target.value), placeholder: hasSavedVideoKey && !videoEndpointChanged ? (zh ? '已保存（留空保留原 Key）' : 'Saved (leave blank to keep)') : 'sk-...', disabled: saving || !writable || !props.credentialsAvailable() })] })) : null, _jsxs("div", { className: "dsh-ig-row-buttons", children: [useImage ? (_jsxs("label", { className: "dsh-ig-check-row", children: [_jsx("input", { type: "checkbox", checked: setDefaultImage, onChange: event => setSetDefaultImage(event.target.checked), disabled: saving || !writable }), _jsx("span", { className: "dsh-ig-hint", children: zh ? '设为默认生图渠道' : 'Set as default image' })] })) : null, useVideo ? (_jsxs("label", { className: "dsh-ig-check-row", children: [_jsx("input", { type: "checkbox", checked: setDefaultVideo, onChange: event => setSetDefaultVideo(event.target.checked), disabled: saving || !writable }), _jsx("span", { className: "dsh-ig-hint", children: zh ? '设为默认视频渠道' : 'Set as default video' })] })) : null] }), _jsxs("div", { className: "dsh-ig-row-buttons", children: [_jsx("button", { type: "button", className: "dsh-ig-save", disabled: saving || !writable, onClick: () => { void handleSave(); }, children: saving ? (zh ? '保存中…' : 'Saving…') : ((useImage && savedImage) || (useVideo && savedVideo) ? (zh ? '更新渠道' : 'Update channel') : (zh ? '保存渠道' : 'Save channel')) }), useImage ? (_jsxs("button", { type: "button", className: "dsh-ig-btn-secondary", disabled: testingMode !== undefined || saving || !savedImage, onClick: () => { void handleLiveTest('image'); }, children: [_jsx(Sparkles, { size: 13, style: { marginRight: 4, verticalAlign: '-2px' }, "aria-hidden": "true" }), testingMode === 'image' ? (zh ? '实测中…' : 'Testing…') : (zh ? '实测生图（可能计费）' : 'Test image (may bill)')] })) : null, useVideo ? (_jsxs("button", { type: "button", className: "dsh-ig-btn-secondary", disabled: testingMode !== undefined || saving || !savedVideo, onClick: () => { void handleLiveTest('video'); }, children: [_jsx(Film, { size: 13, style: { marginRight: 4, verticalAlign: '-2px' }, "aria-hidden": "true" }), testingMode === 'video' ? (zh ? '提交中…' : 'Submitting…') : (zh ? '实测视频提交（可能计费）' : 'Test video submit (may bill)')] })) : null] }), saveMessage ? _jsxs("p", { className: "dsh-ig-status", role: "status", children: [_jsx(Check, { size: 13, style: { marginRight: 4, verticalAlign: '-2px' }, "aria-hidden": "true" }), saveMessage] }) : null, saveError ? _jsx("p", { className: "dsh-ig-status dsh-ig-status-error", role: "alert", children: saveError }) : null, previewDataUrl ? (_jsxs("div", { className: "dsh-ig-custom-card-preview", children: [_jsx("img", { src: previewDataUrl, alt: zh ? '实测生成预览' : 'Live test preview', width: 96, height: 96 }), _jsx("span", { className: "dsh-ig-badge dsh-ig-badge-ok", children: zh ? '生图实测成功' : 'Image test passed' })] })) : null, videoTestResult ? (_jsxs("p", { className: "dsh-ig-status", role: "status", children: [_jsx("span", { className: "dsh-ig-badge dsh-ig-badge-ok", children: zh ? '视频任务已受理' : 'Video task accepted' }), ' ', _jsx("code", { children: videoTestResult.taskId }), " (", videoTestResult.status, ")"] })) : null, testError ? (_jsxs("div", { className: "dsh-ig-custom-card-error", role: "alert", children: [_jsx("div", { className: "dsh-ig-status dsh-ig-status-error", children: testError.message }), _jsxs("button", { type: "button", className: "dsh-ig-btn-secondary", onClick: () => { void handleCopyError(); }, children: [_jsx(Wrench, { size: 13, style: { marginRight: 4, verticalAlign: '-2px' }, "aria-hidden": "true" }), copiedError ? (zh ? '已复制报错，回对话框粘贴即可' : 'Copied! Paste it in chat') : (zh ? '复制报错发给 AI 自动修正' : 'Copy error for AI fix')] })] })) : null] }));
}
/**
 * Group heading with a self-contained "Ask AI to adapt a new provider" trigger
 * and inline step-by-step callout so clicking gives immediate local feedback.
 */
export function AskAiCompatGroupHeader({ title, count, mode, lang, }) {
    const zh = lang === 'zh';
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [copyFailed, setCopyFailed] = useState(false);
    const [docInput, setDocInput] = useState('');
    useEffect(() => {
        if (!copied)
            return;
        const timer = setTimeout(() => setCopied(false), 2500);
        return () => clearTimeout(timer);
    }, [copied]);
    const basePrompt = zh
        ? (mode === 'video'
            ? '请帮我用 propose_custom_channel 接入一个新的自定义视频生成渠道（video_model + video_protocol）。以下是厂商文档链接或 curl 示例：\n'
            : '请帮我用 propose_custom_channel 接入一个新的自定义生图渠道。以下是厂商文档链接或 curl 示例：\n')
        : (mode === 'video'
            ? 'Please configure a custom video generation provider in dsh-image-gen using propose_custom_channel (video_model + video_protocol). Here is the provider docs URL or curl example:\n'
            : 'Please configure a custom image generation provider in dsh-image-gen using propose_custom_channel. Here is the provider docs URL or curl example:\n');
    const trimmedDoc = docInput.trim();
    const fullPrompt = trimmedDoc.length > 0 ? `${basePrompt}${trimmedDoc}` : basePrompt;
    const copyPrompt = async () => {
        try {
            if (!navigator.clipboard?.writeText)
                throw new Error('clipboard unavailable');
            await navigator.clipboard.writeText(fullPrompt);
            setCopied(true);
            setCopyFailed(false);
        }
        catch {
            setCopied(false);
            setCopyFailed(true);
        }
    };
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "dsh-ig-provider-group-head", children: [_jsx("span", { className: "dsh-ig-section-title", children: title }), _jsx("span", { className: "dsh-ig-count", children: count }), _jsx("button", { type: "button", className: `dsh-ig-btn-secondary dsh-ig-ai-trigger${copied ? ' dsh-ig-ai-trigger-copied' : ''}`, "aria-expanded": open, onClick: () => {
                            setOpen(true);
                            void copyPrompt();
                        }, children: copied ? (_jsxs(_Fragment, { children: [_jsx(Check, { size: 13, "aria-hidden": "true" }), _jsx("span", { children: pickLocaleText(lang, { zh: '已复制，去对话粘贴', en: 'Copied! Paste in chat', fr: 'Copié ! Collez dans le chat', ru: 'Скопировано! Вставьте в чат' }) })] })) : (_jsxs(_Fragment, { children: [_jsx(Sparkles, { size: 13, "aria-hidden": "true" }), _jsx("span", { children: pickLocaleText(lang, { zh: '让 AI 自动适配新渠道', en: 'Ask AI to add provider', fr: "Demander à l'IA d'ajouter un canal", ru: 'Попросить ИИ добавить канал' }) })] })) })] }), open ? (_jsxs("div", { className: "dsh-ig-ai-guide", role: "region", "aria-label": zh ? 'AI 自动适配指引' : 'AI setup guide', children: [_jsxs("div", { className: "dsh-ig-ai-guide-head", children: [_jsx("strong", { children: copied
                                    ? (zh ? '✓ 引导词已复制到剪贴板' : '✓ Prompt copied to clipboard')
                                    : copyFailed
                                        ? (zh ? '无法自动复制，请点击下方文本框手动复制' : 'Auto-copy unavailable — copy the prompt below manually')
                                        : (zh ? '按下面 2 步让 AI 帮你接新渠道' : 'Follow 2 quick steps to connect a provider') }), _jsx("button", { type: "button", className: "dsh-ig-btn-secondary", onClick: () => setOpen(false), children: zh ? '收起' : 'Close' })] }), _jsxs("ol", { className: "dsh-ig-ai-guide-steps", children: [_jsx("li", { children: zh
                                    ? '可选：先在下面贴入厂商文档链接或 curl 示例，一键拼出完整指令。'
                                    : 'Optional: paste the provider docs URL or curl example below to build the full prompt.' }), _jsx("li", { children: zh
                                    ? _jsxs(_Fragment, { children: ["\u70B9\u51FB\u5DE6\u4FA7 ", _jsx("strong", { children: "\u65B0\u4F1A\u8BDD" }), "\uFF08\u6216\u6253\u5F00\u4EFB\u610F\u5BF9\u8BDD\uFF09\uFF0C\u6309 ", _jsx("code", { children: "Ctrl+V" }), " \u7C98\u8D34\u5E76\u53D1\u9001\uFF1BAI \u4F1A\u5F39\u51FA\u63A5\u5165\u5361\u7247\uFF0C\u5728\u5361\u7247\u91CC\u586B Key \u4FDD\u5B58\u5373\u53EF\u3002"] })
                                    : _jsxs(_Fragment, { children: ["Click ", _jsx("strong", { children: "New session" }), " on the left (or open any chat), paste with ", _jsx("code", { children: "Ctrl+V" }), ", and send. Enter your API key inside the setup card."] }) })] }), _jsx("input", { className: "dsh-ig-input", value: docInput, onChange: event => setDocInput(event.target.value), placeholder: zh ? '可选：粘贴文档链接（如 https://...）或 curl 示例' : 'Optional: paste docs URL (https://...) or curl example' }), _jsx("textarea", { className: "dsh-ig-input dsh-ig-ai-guide-preview", "aria-label": zh ? '生成的完整指令预览（只读）' : 'Generated prompt preview (read-only)', disabled: !copyFailed, readOnly: copyFailed, rows: 3, value: fullPrompt, onClick: copyFailed ? event => event.target.select() : undefined }), _jsx("div", { className: "dsh-ig-row-buttons", children: _jsx("button", { type: "button", className: "dsh-ig-save", onClick: () => { void copyPrompt(); }, children: copied
                                ? (zh ? '✓ 已复制' : '✓ Copied')
                                : (trimmedDoc.length > 0 ? (zh ? '复制完整指令' : 'Copy full prompt') : (zh ? '重新复制' : 'Copy again')) }) })] })) : null] }));
}
//# sourceMappingURL=custom-channel-card.js.map