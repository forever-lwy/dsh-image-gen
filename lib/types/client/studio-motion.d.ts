import { motion, AnimatePresence } from 'motion/react';
import { type ReactNode, type RefObject } from 'react';
export { motion, AnimatePresence };
export declare function MotionHome({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
export declare function Pill({ id }: {
    id: string;
}): import("react").JSX.Element;
export declare function useStudioEntrance(scope: RefObject<HTMLElement | null>, ready: boolean): void;
export declare function Overlay({ children, close }: {
    children: ReactNode;
    close: () => void;
}): import("react").JSX.Element;
export declare function useStyleFlight(scope: RefObject<HTMLElement | null>, styleFile: File | undefined): () => void;
