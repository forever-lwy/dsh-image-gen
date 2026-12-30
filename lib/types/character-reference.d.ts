import { type CharacterReferenceCatalog, type CharacterReferenceImageVariant, type CharacterReferenceItem, type CharacterReferenceKind, type PublicCharacterReferenceCatalog } from './character-reference-contract.js';
export { CHARACTER_REFERENCE_SOURCE_ID, CHARACTER_REFERENCE_SOURCE_REPOSITORY, CHARACTER_REFERENCE_SOURCE_VERSION, buildCharacterReferencePrompt, } from './character-reference-contract.js';
export type { CharacterRecipeSelection, CharacterReferenceCatalog, CharacterReferenceImageVariant, CharacterReferenceItem, CharacterReferenceKind, PublicCharacterReferenceCatalog, PublicCharacterReferenceItem, } from './character-reference-contract.js';
export declare const CHARACTER_REFERENCE_CATALOG: CharacterReferenceCatalog;
export declare function listCharacterReferences(kind: CharacterReferenceKind, query?: string, includeSensitive?: boolean): CharacterReferenceItem[];
export declare function findCharacterReference(kind: CharacterReferenceKind, id: string): CharacterReferenceItem | undefined;
export declare function characterReferenceImageUrl(kind: CharacterReferenceKind, id: string, variant: CharacterReferenceImageVariant): string | undefined;
export declare function publicCharacterReferenceCatalog(): PublicCharacterReferenceCatalog;
export declare function characterReferenceImageCandidates(kind: CharacterReferenceKind, id: string, variant: CharacterReferenceImageVariant): string[];
