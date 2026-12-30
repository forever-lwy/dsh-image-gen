/** Runtime-neutral contracts shared by the DSH route and browser client. */
export declare const CHARACTER_REFERENCE_SOURCE_ID = "character-reference";
export declare const CHARACTER_REFERENCE_SOURCE_VERSION = "72449de0fbc2cf0abec41d1c1adcf91ee59754ba";
export declare const CHARACTER_REFERENCE_SOURCE_REPOSITORY = "https://github.com/anhao/ai-pose-gallery-zh";
export type CharacterReferenceKind = 'portrait' | 'costume' | 'pose';
export type CharacterReferenceImageVariant = 'thumbnail' | 'original' | 'depth-thumbnail' | 'depth-original';
export interface CharacterReferenceItem {
    id: string;
    kind: CharacterReferenceKind;
    title: string;
    subtitle: string;
    category: string;
    tags: string[];
    searchText: string;
    prompt: string;
    thumbnailUrl?: string;
    imageUrl?: string;
    depthThumbnailUrl?: string;
    depthImageUrl?: string;
    sensitive?: boolean;
    source?: string;
}
/** Catalog shape returned to the browser. All image URLs stay server-side. */
export type PublicCharacterReferenceItem = Omit<CharacterReferenceItem, 'thumbnailUrl' | 'imageUrl' | 'depthThumbnailUrl' | 'depthImageUrl'>;
export interface CharacterReferenceCatalog {
    schemaVersion: 1;
    sourceId: typeof CHARACTER_REFERENCE_SOURCE_ID;
    version: string;
    repository: string;
    items: CharacterReferenceItem[];
    counts: Record<CharacterReferenceKind, number>;
}
export interface PublicCharacterReferenceCatalog {
    schemaVersion: 1;
    sourceId: typeof CHARACTER_REFERENCE_SOURCE_ID;
    version: string;
    repository: string;
    items: PublicCharacterReferenceItem[];
    counts: Record<CharacterReferenceKind, number>;
}
export interface CharacterRecipeSelection {
    portrait?: PublicCharacterReferenceItem;
    costume?: PublicCharacterReferenceItem;
    pose?: PublicCharacterReferenceItem;
    poseVariant?: 'standard' | 'depth';
}
export declare function buildCharacterReferencePrompt(selection: CharacterRecipeSelection, extraPrompt?: string): string;
