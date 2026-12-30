/**
 * Same-origin HTTP route for browser canvas mutation long-polling (GET) and
 * execution acknowledgement (POST).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { type CanvasMutationAck } from './shared.js';
import { type CanvasMutationQueue } from './canvas-mutations.js';
import type { CanvasMirror } from './canvas-state.js';
export interface CanvasMutationsRouteDeps {
    mirror: CanvasMirror;
    queue: CanvasMutationQueue;
    maxBodyBytes: number;
}
/** Serve one mutation long-poll GET or ACK POST request. */
export declare function serveCanvasMutations(req: IncomingMessage, res: ServerResponse, deps: CanvasMutationsRouteDeps): Promise<void>;
/** Validate one untrusted mutation ACK payload at the HTTP boundary. */
export declare function parseCanvasMutationAck(value: unknown): CanvasMutationAck | undefined;
