type ViewArea = {
    left: number;
    right: number;
    top: number;
    bottom: number;
};
export declare const MIN_CANVAS_ZOOM = 0.01;
export declare const NODE_TOOLBAR_OFFSET = 34;
/** Canvas coordinates relative to the visible controls, including the host studio toolbar. */
export declare function canvasArea(canvas: HTMLElement, reserveNodeToolbar?: boolean): ViewArea;
export declare function fitCanvas(rect: {
    x: number;
    y: number;
    width: number;
    height: number;
}, area: ViewArea, maxZoom: number): {
    zoom: number;
    x: number;
    y: number;
};
/** Minimal screen-space pan. Oversized objects stay centred in the usable area. */
export declare function axisShift(start: number, length: number, min: number, max: number): number;
/** Zoom out only when panning alone cannot fit a new card above the composer. */
export declare function revealCard(view: {
    x: number;
    y: number;
    zoom: number;
}, card: {
    position: {
        x: number;
        y: number;
    };
    width?: number;
    height?: number;
}, bounds: ViewArea): {
    x: number;
    y: number;
    zoom: number;
};
export {};
