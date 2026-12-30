import type { CharacterReferenceImageVariant, CharacterReferenceKind } from '../character-reference-contract.js';
export declare function characterReferenceImageUrl(kind: CharacterReferenceKind, id: string, variant: CharacterReferenceImageVariant): string;
export declare function fetchCharacterReferenceImage(kind: CharacterReferenceKind, id: string, variant: CharacterReferenceImageVariant, revision: string): Promise<Blob>;
