import { type FC } from 'react';
import { type CharacterRecipeSelection } from '../character-reference-contract.js';
import type { LocaleService } from './gallery-view.js';
export interface CharacterReferenceViewProps {
    locale?: LocaleService | undefined;
    selection: CharacterRecipeSelection;
    onSelectionChange(selection: CharacterRecipeSelection): void;
    onUseRecipe(selection: CharacterRecipeSelection, prompt: string): Promise<void>;
    onUseSession?: ((selection: CharacterRecipeSelection, prompt: string) => Promise<void>) | undefined;
}
export declare const CharacterReferenceView: FC<CharacterReferenceViewProps>;
