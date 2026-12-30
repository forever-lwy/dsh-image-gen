/**
 * Shared UI language normalization and fallback lookup helpers.
 * Browser-safe: must not import Node built-ins because both Host and Client bundles import it.
 */
export const SUPPORTED_UI_LANGUAGES = ['zh', 'en', 'fr', 'ru'];
/**
 * Map a DSH host locale tag to the closest bundled UI language.
 * Keeps the historical Chinese default when older hosts omit the locale service,
 * while explicit unsupported locales fall back to English.
 */
export function uiLanguage(active) {
    if (typeof active !== 'string' || active.trim().length === 0)
        return 'zh';
    const normalized = active.trim().toLowerCase().replaceAll('_', '-');
    if (normalized === 'zh' || normalized.startsWith('zh-'))
        return 'zh';
    if (normalized === 'fr' || normalized.startsWith('fr-'))
        return 'fr';
    if (normalized === 'ru' || normalized.startsWith('ru-'))
        return 'ru';
    return 'en';
}
/** Look up a dictionary entry with automatic English fallback and `{name}` placeholder substitution. */
export function lookupLocaleText(dict, lang, key, values) {
    const overlay = lang !== 'zh' && lang !== 'en' ? dict[lang] : undefined;
    const template = overlay && Object.hasOwn(overlay, key) && overlay[key] !== undefined
        ? overlay[key]
        : lang === 'zh'
            ? dict.zh[key]
            : (dict.en[key] ?? dict.zh[key]);
    if (!values)
        return template;
    return template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, name) => (Object.hasOwn(values, name) ? values[name] : match));
}
/** Select inline localized copy with English fallback so community locales never leak Chinese. */
export function pickLocaleText(lang, copy) {
    if (lang === 'zh')
        return copy.zh;
    if (lang === 'fr')
        return copy.fr ?? copy.en;
    if (lang === 'ru')
        return copy.ru ?? copy.en;
    return copy.en;
}
//# sourceMappingURL=ui-language.js.map