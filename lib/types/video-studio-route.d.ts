import type { Context } from '@deepseek-ai/cordis';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Config } from './config.js';
import { type VideoProvider, type VideoStudioInput } from './shared.js';
import { type VideoPlans } from './video-plans.js';
export declare function parseVideoStudioRequest(value: unknown): {
    requestId: string;
    input: VideoStudioInput & {
        provider?: VideoProvider;
    };
};
export declare function videoStudioHandler(ctx: Context, current: () => Config, plans?: VideoPlans): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
