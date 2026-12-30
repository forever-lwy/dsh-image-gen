import { imageResultsFromMeta } from './image-result-node.js';
import { uiLanguage } from './locale-language.js';
const TEXT = {
    zh: { generate_image: '生成图片', generate_images: '批量生成', edit_image: '编辑图片', decompose_image_layers: '拆分图层', title: '图像生成' },
    en: { generate_image: 'Generate image', generate_images: 'Generate images', edit_image: 'Edit image', decompose_image_layers: 'Split layers', title: 'Image generation' },
    fr: { generate_image: 'Générer une image', generate_images: 'Générer des images', edit_image: 'Modifier l’image', decompose_image_layers: 'Séparer les calques', title: 'Génération d’images' },
    ru: { generate_image: 'Создать изображение', generate_images: 'Создать несколько изображений', edit_image: 'Редактировать изображение', decompose_image_layers: 'Разделить на слои', title: 'Генерация изображений' },
};
export function imageActivityText(lang) {
    return key => TEXT[lang][key];
}
function localeLang(locale) {
    return uiLanguage(locale?.getSnapshot?.().active);
}
const IMAGE_TOOLS = new Set(['generate_image', 'generate_images', 'edit_image', 'decompose_image_layers']);
const EMPTY_ENTRIES = [];
const MAX_ITEMS = 20;
function compact(text) {
    const collapsed = text.replace(/\s+/g, ' ').trim();
    return collapsed.length <= 80 ? collapsed : `${collapsed.slice(0, 79)}…`;
}
function record(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : undefined;
}
function timed(item, event) {
    return event.time === undefined ? item : { ...item, time: event.time };
}
function promptText(name, rawArguments, t) {
    if (name === 'decompose_image_layers')
        return t('decompose_image_layers');
    try {
        if (typeof rawArguments !== 'string')
            return t(name);
        const args = JSON.parse(rawArguments);
        const value = record(args);
        if (name === 'generate_images') {
            const prompts = Array.isArray(value?.prompts) ? value.prompts.filter((prompt) => typeof prompt === 'string' && prompt.trim().length > 0) : [];
            if (prompts.length > 0)
                return compact(`${prompts[0]}${prompts.length > 1 ? ` (+${String(prompts.length - 1)})` : ''}`);
        }
        else {
            const prompt = value?.prompt;
            if (typeof prompt === 'string' && prompt.trim().length > 0)
                return compact(prompt);
        }
    }
    catch { /* malformed model JSON uses the tool fallback below */ }
    return t(name);
}
/** Project image tool calls from session-log entries into session-panel activity rows. */
export function imageGenerationItems(entries, t) {
    const calls = [];
    const results = new Map();
    const turnEnds = new Map();
    for (const entry of entries) {
        if (entry.type !== 'event')
            continue;
        const event = entry.event;
        if (event.type === 'tool/call') {
            const { callId, name, turn } = event.data;
            if (typeof callId === 'string' && typeof name === 'string' && IMAGE_TOOLS.has(name) && typeof turn === 'number') {
                calls.push({ callId, name, turn, event });
            }
            continue;
        }
        if (event.type === 'tool/result') {
            const message = record(event.data.message);
            const source = record(message?.source);
            const callId = source?.callId;
            if (typeof callId === 'string')
                results.set(callId, event);
            continue;
        }
        if (event.type === 'turn/end' && typeof event.data.turn === 'number')
            turnEnds.set(event.data.turn, event);
    }
    return calls.slice(-MAX_ITEMS).map(call => {
        const result = results.get(call.callId);
        const text = promptText(call.name, call.event.data.arguments, t);
        if (result !== undefined) {
            const message = record(result.data.message);
            const item = { id: call.callId, status: message?.isError === true ? 'failed' : 'done', text };
            if (message?.isError !== true) {
                const image = imageResultsFromMeta(result.data.meta).find(candidate => candidate.provider.length > 0 || candidate.model.length > 0);
                if (image !== undefined)
                    item.details = { description: [`${image.provider} · ${image.model}`] };
            }
            return timed(item, result);
        }
        const end = turnEnds.get(call.turn);
        if (end !== undefined && end.seq > call.event.seq)
            return timed({ id: call.callId, status: 'canceled', text }, end);
        return timed({ id: call.callId, status: 'running', text }, call.event);
    });
}
/** Create the optional DSH 0.3 session-panel activity for chat image generation. */
export function createImageGenerationActivity(options) {
    const { sessions, locale } = options;
    return {
        id: 'dsh-image-gen',
        order: 350,
        title: () => imageActivityText(localeLang(locale))('title'),
        observe(sessionId) {
            let cachedEntries;
            let cachedLang;
            let cachedItems = [];
            const currentEntries = () => sessions.binding(sessionId)?.eventSource.getSnapshot().entries ?? EMPTY_ENTRIES;
            return {
                getSnapshot() {
                    const entries = currentEntries();
                    const lang = localeLang(locale);
                    if (cachedEntries !== entries || cachedLang !== lang) {
                        cachedEntries = entries;
                        cachedLang = lang;
                        cachedItems = imageGenerationItems(entries, imageActivityText(lang));
                    }
                    return cachedItems;
                },
                subscribe(listener) {
                    let source;
                    let stopEvents;
                    const followBinding = () => {
                        const next = sessions.binding(sessionId)?.eventSource;
                        if (next === source)
                            return;
                        stopEvents?.();
                        source = next;
                        stopEvents = next?.subscribe(listener);
                        listener();
                    };
                    const stopList = sessions.list.subscribe(followBinding);
                    followBinding();
                    const stopLocale = typeof locale?.subscribe === 'function' ? locale.subscribe(listener) : undefined;
                    return () => {
                        stopList();
                        stopEvents?.();
                        stopLocale?.();
                    };
                },
            };
        },
    };
}
/** Register the activity with a probed optional host service; absent or incompatible services no-op. */
export function registerImageGenerationActivity(service, activity) {
    if (typeof service?.register !== 'function')
        return () => { };
    return service.register(activity);
}
//# sourceMappingURL=session-activity.js.map