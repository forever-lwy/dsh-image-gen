import { type LucideIcon } from 'lucide-react';
import type { TabKey } from './gallery-view.js';
interface NavProps {
    active: TabKey;
    select: (tab: TabKey) => void;
    label: string;
    lang: string;
    tabs: [TabKey, string, LucideIcon][];
}
export declare function StudioNav({ active, select, tabs, label, lang }: NavProps): import("react").JSX.Element;
export declare function useStudioToast(): readonly [string | undefined, (message: string, duration?: number) => void];
export declare function StudioToast({ message }: {
    message: string | undefined;
}): import("react").ReactPortal | null;
export {};
