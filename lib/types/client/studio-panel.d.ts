import { type CSSProperties, type Dispatch, type SetStateAction } from 'react';
import { type FloatingContext, type Placement } from '@floating-ui/react';
interface StudioPanel {
    open: boolean;
    setOpen: Dispatch<SetStateAction<boolean>>;
    context: FloatingContext;
    root: HTMLElement | null;
    trigger: {
        ref: (element: HTMLElement | null) => void;
    };
    panel: {
        ref: (element: HTMLElement | null) => void;
        style: CSSProperties;
    };
}
/** Keep each panel in the owning workspace even with main and sidebar both open. */
export declare function useStudioPanel(placement: Placement): StudioPanel;
export {};
