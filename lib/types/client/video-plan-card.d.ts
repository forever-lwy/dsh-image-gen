import { type VideoPlan } from '../video-plan.js';
import type { ConversationNodeDefinitionLike } from './image-result-node.js';
import type { LocaleService } from './gallery-view.js';
interface PlanNode {
    id: string;
    revision: number;
    seq: number;
}
export declare const videoPlanDefinition: ConversationNodeDefinitionLike<PlanNode>;
export declare function StudioDialog({ zh, initialPlan, initialPrompt, close }: {
    zh: boolean;
    initialPlan?: VideoPlan;
    initialPrompt?: string;
    close: (plan?: VideoPlan) => void;
}): import("react").JSX.Element;
export declare function VideoPlanCard({ node, locale, sessionId }: {
    node: {
        data: PlanNode;
    };
    locale?: LocaleService;
    sessionId?: string;
}): import("react").JSX.Element;
export {};
