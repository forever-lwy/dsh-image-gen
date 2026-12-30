declare const defaults: {
    activeSourceId: string;
    search: string;
    category: string;
    style: string;
    scene: string;
    filters: boolean;
    onlyFavorites: boolean;
    visibleLimit: number;
    scrollTop: number;
};
export declare function readBrowse(workspace: string, sidebar: boolean): {
    activeSourceId: string;
    search: string;
    category: string;
    style: string;
    scene: string;
    filters: boolean;
    onlyFavorites: boolean;
    visibleLimit: number;
    scrollTop: number;
};
export declare function saveBrowse(workspace: string, sidebar: boolean, state: typeof defaults): void;
export {};
