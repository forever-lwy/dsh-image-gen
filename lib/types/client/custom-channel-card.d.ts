import { type OpenAICompatChannel, type CustomImageProtocol } from '../shared.js';
import { type CustomVideoProtocol, type VideoChannelSettings } from '../video-config.js';
import type { ConversationNodeDefinitionLike } from './image-result-node.js';
import type { LocaleService } from './gallery-view.js';
import { type UiLanguage } from './locale-language.js';
export interface CustomChannelProposalData {
    proposalId: string;
    revision: number;
    channelId: string;
    label: string;
    baseURL: string;
    model?: string;
    models?: string[];
    editModel?: string;
    sizes?: Record<string, Record<string, string>>;
    apiKeyUrl?: string;
    customProtocol?: CustomImageProtocol;
    videoModel?: string;
    videoBaseURL?: string;
    videoProtocol?: CustomVideoProtocol;
    notes?: string;
}
interface ProposalNode {
    proposalId: string;
    revision: number;
    seq: number;
    proposal: CustomChannelProposalData;
}
interface CardSettingsScope {
    getSnapshot(): {
        writable?: boolean;
        value?: {
            provider?: string;
            openaiCompatActiveChannel?: string;
            openaiCompatChannels?: OpenAICompatChannel[];
            videoSource?: string;
            videoChannels?: Record<string, VideoChannelSettings>;
        };
    };
    set(field: string, value: unknown): Promise<boolean | void>;
}
interface CardCredentials {
    describe(refs: readonly string[]): Promise<{
        ok: boolean;
        value?: Record<string, {
            configured?: boolean;
            writable?: boolean;
        }>;
    }>;
    set(ref: string, value: string): Promise<{
        ok: boolean;
        error?: {
            message?: string;
        };
    }>;
    unset?(ref: string): Promise<{
        ok: boolean;
        error?: {
            message?: string;
        };
    }>;
}
export declare const customChannelProposalDefinition: ConversationNodeDefinitionLike<ProposalNode>;
interface CustomChannelProposalCardProps {
    node: {
        data: ProposalNode;
    };
    scope: CardSettingsScope;
    credentials: CardCredentials;
    credentialsAvailable: () => boolean;
    locale?: LocaleService;
}
export declare function CustomChannelProposalCard(props: CustomChannelProposalCardProps): import("react").JSX.Element;
/**
 * Group heading with a self-contained "Ask AI to adapt a new provider" trigger
 * and inline step-by-step callout so clicking gives immediate local feedback.
 */
export declare function AskAiCompatGroupHeader({ title, count, mode, lang, }: {
    title: string;
    count: number;
    mode: 'image' | 'video';
    lang: UiLanguage;
}): import("react").JSX.Element;
export {};
