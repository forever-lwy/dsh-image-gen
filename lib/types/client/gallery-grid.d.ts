import { type ReactNode } from 'react';
interface GridProps<T> {
    rows: readonly T[];
    children: (item: T, index: number) => ReactNode;
}
/** Match the square thumbnails in the canvas recent panel, including slim mode. */
export declare function recentGridMetrics(width: number): {
    columns: number;
    gap: number;
    estimate: number;
};
export declare function CanvasRecentGrid<T extends {
    id: string;
}>(props: GridProps<T>): import("react").JSX.Element;
export {};
