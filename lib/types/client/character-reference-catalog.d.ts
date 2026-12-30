import type { PublicCharacterReferenceCatalog } from '../character-reference-contract.js';
/** Load the character catalog from the local DSH route instead of bundling it in the browser. */
export declare function fetchCharacterReferenceCatalog(): Promise<PublicCharacterReferenceCatalog>;
