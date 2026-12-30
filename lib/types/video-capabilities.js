import { customVideoProtocolCapabilities } from './custom-video-protocol.js';
const JPEG_PNG = ['image/jpeg', 'image/png'];
const JPEG_PNG_WEBP = ['image/jpeg', 'image/png', 'image/webp'];
/**
 * Declared per channel and model. A model that is absent, or reached through an
 * OpenAI-compatible relay or ComfyUI, has no image-to-video: the same model
 * name can carry a different contract there.
 */
const TABLE = [
    { provider: 'google', match: /^(?:models\/)?gemini-omni-(?:1\.1-flash|1\.2-flash)(?:-preview)?$/,
        duration: { min: 3, max: 15, step: 1 }, frames: 'none', reference: true, imageTypes: JPEG_PNG_WEBP },
    { provider: 'seedream', match: /seedance[-_.]?2[-_.]?[56](?:[-_.]|$)/,
        duration: { min: 4, max: 30, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'seedream', match: /seedance[-_.]?2[-_.]?0(?:[-_.]|$)/,
        duration: { min: 4, max: 15, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'seedream', match: /seedance[-_.]?1[-_.]?5(?:[-_.]|$)/,
        duration: { min: 4, max: 12, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'seedream', match: /seedance[-_.]?1[-_.]?0(?:[-_.]|$)/,
        duration: { min: 2, max: 12, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'dashscope', match: /^wan3\.0-video(?:-prime)?(?:-\d{4}-\d{2}-\d{2})?$/,
        duration: { min: 2, max: 30, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'dashscope', match: /^wan2\.7-i2v(?:-\d{4}-\d{2}-\d{2})?$/,
        duration: { min: 2, max: 15, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'dashscope', match: /^wan2\.[67]-t2v(?:-\d{4}-\d{2}-\d{2})?$/,
        duration: { min: 2, max: 15, step: 1 }, frames: 'none', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'dashscope', match: /^wan2\.5-t2v-preview$/,
        duration: { min: 5, max: 10, step: 5 }, frames: 'none', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'dashscope', match: /^(?:wan2\.2-t2v-plus|wanx2\.1-t2v-(?:plus|turbo))$/,
        duration: { min: 5, max: 5, step: 1 }, frames: 'none', reference: false, imageTypes: JPEG_PNG_WEBP },
    { provider: 'kling', match: /^kling[-_.]?4[-_.]?5(?:[-_.]|$)/,
        duration: { min: 3, max: 45, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG },
    { provider: 'kling', match: /^kling[-_.]?4[-_.]?0(?:[-_.]|$)/,
        duration: { min: 3, max: 30, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG },
    { provider: 'kling', match: /^kling[-_.]?3(?:[-_.]|$)/,
        duration: { min: 3, max: 15, step: 1 }, frames: 'first-last', reference: false, imageTypes: JPEG_PNG },
];
export function videoCapability(provider, model = '', customProtocol) {
    if (provider === 'openai-compat' && customProtocol !== undefined) {
        const derived = customVideoProtocolCapabilities(customProtocol);
        if (derived !== undefined) {
            return {
                duration: { min: 1, max: 99, step: 1 },
                frames: derived.frames,
                reference: derived.reference,
                imageTypes: JPEG_PNG_WEBP,
            };
        }
    }
    const name = model.trim().toLowerCase();
    return TABLE.find(entry => entry.provider === provider && entry.match.test(name));
}
export function supportsVideoReference(provider, model = '', customProtocol) {
    return videoCapability(provider, model, customProtocol)?.reference === true;
}
export function supportsVideoFrames(provider, model = '', customProtocol) {
    return (videoCapability(provider, model, customProtocol)?.frames ?? 'none') !== 'none';
}
/** Why this combination of images cannot be sent, or undefined when it can. */
export function frameProblem(provider, model, selection, customProtocol) {
    const capability = videoCapability(provider, model, customProtocol);
    if (selection.reference && !capability?.reference)
        return 'This video channel does not support reference images.';
    const framed = Boolean(selection.first || selection.last || selection.shotFrames);
    if (!framed)
        return undefined;
    if (selection.reference)
        return 'A first or last frame cannot be combined with a reference image.';
    if (!capability || capability.frames === 'none')
        return 'This video channel does not support first or last frame images.';
    if (selection.last && capability.frames !== 'first-last')
        return 'This video model takes a first frame only, not a last frame.';
    if (selection.last && !selection.first)
        return 'A last frame needs a first frame as well.';
    if (selection.last && (selection.shotCount ?? 1) > 1)
        return 'A last frame needs a single clip. Give each shot its own first frame instead.';
    return undefined;
}
//# sourceMappingURL=video-capabilities.js.map