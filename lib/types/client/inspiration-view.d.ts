import { type HomeBridge } from './creation-home.js';
import { type FC } from 'react';
import { type InspirationCatalog } from '../inspiration.js';
import type { LocaleService } from './gallery-view.js';
import type { CharacterRecipeSelection } from '../character-reference-contract.js';
export declare const InspirationView: FC<{
    workspace?: string;
    sidebar?: boolean;
    home: HomeBridge;
    locale?: LocaleService | undefined;
    onUsePrompt(prompt: string): void;
    onUseReference?: ((file: File, prompt: string) => void) | undefined;
    onSendToCanvas?: ((item: {
        id: string;
        title: string;
        prompt: string;
        file?: File | undefined;
        asStyleCard?: boolean | undefined;
    }) => void) | undefined;
    characterRecipe?: CharacterRecipeSelection | undefined;
    onCharacterRecipeChange?(selection: CharacterRecipeSelection): void;
    onUseCharacterRecipe?(selection: CharacterRecipeSelection, prompt: string): Promise<void>;
    onUseCharacterRecipeToSession?(selection: CharacterRecipeSelection, prompt: string): Promise<void>;
}>;
export declare function resolveActiveCatalog(bundled?: InspirationCatalog, cached?: InspirationCatalog): InspirationCatalog | undefined;
