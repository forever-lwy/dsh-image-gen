/**
 * Shared UI language normalization and fallback lookup helpers.
 * Browser-safe: must not import Node built-ins because both Host and Client bundles import it.
 */
export declare const SUPPORTED_UI_LANGUAGES: readonly ["zh", "en", "fr", "ru"];
export type UiLanguage = (typeof SUPPORTED_UI_LANGUAGES)[number];
/**
 * Map a DSH host locale tag to the closest bundled UI language.
 * Keeps the historical Chinese default when older hosts omit the locale service,
 * while explicit unsupported locales fall back to English.
 */
export declare function uiLanguage(active: unknown): UiLanguage;
/** Baseline `zh`/`en` dictionaries plus partial community locale overlays that fall back to `en`. */
export type LocaleDictionary<K extends string> = {
    readonly zh: Readonly<Record<K, string>>;
    readonly en: Readonly<Record<K, string>>;
} & Partial<Record<Exclude<UiLanguage, 'zh' | 'en'>, Readonly<Partial<Record<K, string>>>>>;
/** Look up a dictionary entry with automatic English fallback and `{name}` placeholder substitution. */
export declare function lookupLocaleText<K extends string>(dict: LocaleDictionary<K>, lang: UiLanguage, key: K, values?: Readonly<Record<string, string>>): string;
/** Select inline localized copy with English fallback so community locales never leak Chinese. */
export declare function pickLocaleText(lang: UiLanguage, copy: {
    readonly zh: string;
    readonly en: string;
    readonly fr?: string;
    readonly ru?: string;
}): string;
