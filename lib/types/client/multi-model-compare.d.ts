import { type StudioOption, type StudioProvider, type StudioProviderProfile } from '../shared.js';
export interface ComparisonTarget {
    profile: StudioProviderProfile;
    ratio: string;
    quality: string;
    adjusted: boolean;
    resolution?: string;
    generationQuality?: string;
}
/** Comparison key: a ComfyUI workflow is picked by name, so each workflow is its own target. */
export declare function comparisonTargetKey(profile: Pick<StudioProviderProfile, 'provider' | 'channel' | 'model'>): string;
/** One comparison row per ComfyUI workflow usable in this mode; every other profile stays as it is. */
export declare function expandComparisonProfiles(profiles: readonly StudioProviderProfile[], mode: 'generate' | 'edit'): StudioProviderProfile[];
/**
 * Reference images every selected target accepts: DashScope takes up to 3,
 * a ComfyUI workflow exactly as many as it has {{image}} inputs.
 */
export declare function comparisonReferenceLimit(profiles: readonly StudioProviderProfile[]): number;
/**
 * All targets share the same references. An exact workflow count must fit
 * every other workflow and every provider's upper limit.
 */
export declare function comparisonReferencesCompatible(profiles: readonly StudioProviderProfile[]): boolean;
/**
 * Start every comparison job. ComfyUI is one local server with a single
 * queue, so its jobs run one after another; cloud jobs all start at once.
 */
export declare function runComparisonJobs<T extends {
    profile: Pick<StudioProviderProfile, 'provider'>;
}, R>(targets: readonly T[], run: (target: T) => Promise<R>): Promise<Array<PromiseSettledResult<R>>>;
/** Map one shared output intent to settings accepted by every target model. */
export declare function buildComparisonTargets(profiles: readonly StudioProviderProfile[], selectedTargets: readonly string[], ratio: string, quality: string, output?: {
    resolution: string;
    generationQuality: string;
}, mode?: 'generate' | 'edit'): ComparisonTarget[];
/** Keep pixel tiers separate from upstream quality values in comparison mode. */
export declare function comparisonOutputOptions(profiles: readonly StudioProviderProfile[], ratio: string, kind: 'resolution' | 'generationQuality', mode?: 'generate' | 'edit'): StudioOption[];
/** Start with two models, not every configured API, to avoid surprise spend. */
export declare function initialComparisonProviders(profiles: readonly StudioProviderProfile[], activeProvider: StudioProvider, activeChannel?: string, mode?: 'generate' | 'edit', activeModel?: string): string[];
/** Union of every configured profile's options, for the shared comparison pickers. */
export declare function comparisonOptionUnion(profiles: readonly StudioProviderProfile[], key: 'ratioOptions' | 'qualityOptions', mode?: 'generate' | 'edit'): StudioOption[];
