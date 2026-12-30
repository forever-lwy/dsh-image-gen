import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Context } from '@deepseek-ai/cordis';
import { type Config } from './config.js';
import { type CustomImageProtocol } from './custom-image-protocol.js';
import { type CustomVideoProtocol } from './custom-video-protocol.js';
export declare const CUSTOM_CHANNEL_PROPOSAL_KIND = "dsh-custom-channel-proposal";
export interface CustomChannelProposal {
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
export interface CustomChannelProposalArgs {
    proposal_id?: string | undefined;
    revision?: number | undefined;
    channel_id: string;
    label: string;
    base_url: string;
    model?: string | undefined;
    models?: string[] | undefined;
    edit_model?: string | undefined;
    sizes?: Record<string, Record<string, string>> | undefined;
    api_key_url?: string | undefined;
    custom_protocol?: Record<string, unknown> | undefined;
    video_model?: string | undefined;
    video_base_url?: string | undefined;
    video_protocol?: Record<string, unknown> | undefined;
    notes?: string | undefined;
}
/** Validate tool arguments into a safe, normalized image and/or video channel proposal draft. */
export declare function validateCustomChannelProposalInput(args: CustomChannelProposalArgs): CustomChannelProposal;
/** Register the `propose_custom_channel` tool that renders an in-chat setup card without writing settings. */
export declare function registerCustomChannelTool(ctx: Context): void;
/**
 * Run one billable smoke request (image generation or video task submission)
 * against a saved OpenAI-compatible channel. Never accepts raw keys or URLs.
 */
export declare function handleCustomChannelLiveTest(ctx: Context, current: () => Config, req: IncomingMessage, res: ServerResponse): Promise<void>;
