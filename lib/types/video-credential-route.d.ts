import type { Context } from '@deepseek-ai/cordis';
import type { IncomingMessage, ServerResponse } from 'node:http';
export declare function videoCredentialCopyHandler(ctx: Context): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
