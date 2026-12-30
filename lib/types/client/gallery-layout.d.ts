import { type ReactNode } from 'react';
import { type GalleryMedia, type GalleryItem } from './gallery-store.js';
export declare function Shelf({ fav, empty, zh, compact, toggle, filters, search, advanced, actions, filterCount, reset, library, }: {
    fav: boolean;
    empty: boolean;
    zh: boolean;
    compact: boolean;
    toggle: (compact: boolean) => void;
    filters: ReactNode;
    search: ReactNode;
    advanced: ReactNode;
    actions: ReactNode;
    filterCount: number;
    reset: () => void;
    library: () => void;
}): import("react").JSX.Element;
export declare function usePrintRows(rows: readonly {
    item: GalleryMedia;
}[], fav: boolean, compact: boolean, limit: number): {
    ref: import("react").RefObject<HTMLDivElement>;
    sizes: {
        width: number;
        height: number;
    }[];
};
export declare function Tile({ children, index, size, }: {
    children: ReactNode;
    index: number;
    size: {
        width: number;
        height: number;
    } | undefined;
}): import("react").JSX.Element;
export declare function FirstPicks({ items, zh, toast, library, }: {
    items: GalleryItem[];
    zh: boolean;
    toast: (msg: string) => void;
    library: () => void;
}): import("react").JSX.Element;
export declare const CanvasArt: import("react").Context<GalleryItem[]>;
export declare function StartBoard({ zh, image, video, upload, }: {
    zh: boolean;
    image: () => void;
    video: () => void;
    upload: () => void;
}): import("react").JSX.Element;
export declare function BoardMotion({ tool }: {
    tool: string;
}): import("react").JSX.Element;
