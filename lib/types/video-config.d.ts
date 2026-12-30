/** Video settings shared by the settings form and the host. Secrets live in DSH Credentials. */
import type { Config } from './config.js';
import { type VideoProvider, type ComfyUIWorkflowEntry } from './shared.js';
import { type CustomVideoProtocol } from './custom-video-protocol.js';
export { validateCustomVideoProtocol, type CustomVideoProtocol } from './custom-video-protocol.js';
export interface VideoChannelSettings {
    model: string;
    baseURL: string;
    /** A legacy reference stays in use until a video key is entered or explicitly copied. */
    keyRef: string | undefined;
    /** Hide a deleted legacy relay without changing its image channel. */
    removed?: boolean;
    label?: string;
    extraBody?: Record<string, unknown>;
    customProtocol?: CustomVideoProtocol;
    workflows?: ComfyUIWorkflowEntry[];
    timeoutMs?: number;
}
export interface VideoSettings {
    /** Keys are the existing source IDs used by the studio, plans and chat. */
    videoChannels?: Record<string, VideoChannelSettings>;
    videoSource?: string;
    /** Pre-split fields are read only. An explicit videoChannels entry always wins, even if disabled. */
    googleVideoModel?: string;
    seedreamVideoModel?: string;
    dashscopeVideoModel?: string;
    klingBaseURL?: string;
    klingVideoModel?: string;
    openaiCompatVideoModel?: string;
    openaiCompatVideoExtraBody?: Record<string, unknown>;
    comfyuiVideoWorkflow?: string;
    videoExtraBody?: Record<string, Record<string, unknown>>;
}
export declare const VIDEO_ENDPOINTS: Record<VideoProvider, string>;
export declare const DEFAULT_VIDEO_RELAY = "openai-compat:default";
/** Compare the labels users see, including the built-in translated relay names. */
export declare function videoLabelKey(label: string): string;
/** Legacy configurations can have identical labels, even identical models.
 * Number collisions in saved order, without changing the stored label or ID. */
export declare function videoDisplayLabels(rows: readonly Pick<VideoRow, 'id' | 'label'>[]): Map<string, string>;
export interface VideoRow extends VideoChannelSettings {
    id: string;
    provider: VideoProvider;
    channel?: string;
    label: string;
    needsSetup: boolean;
    legacy: boolean;
    keyRef: string | undefined;
}
export declare function videoKeyRef(row: Pick<VideoRow, 'provider' | 'channel' | 'keyRef'>): string | undefined;
export declare function defaultVideoKeyRef(provider: VideoProvider, channel?: string): string | undefined;
/**
 * Allocate a new video-owned slot when replacing an already active video key.
 * Keeping the old slot untouched until the settings row is committed prevents
 * an interrupted save from changing the credential used by the old endpoint.
 */
export declare function videoCredentialRefForWrite(provider: VideoProvider, channel: string | undefined, current: string | undefined, replaceActive: boolean): string | undefined;
/**
 * Whether a credential slot can be cleared: it is owned by the video settings
 * and no video row refers to it. Image-side and environment slots are never
 * released from here.
 */
export declare function releasableVideoSlot(slot: string | undefined, rows: readonly Pick<VideoRow, 'provider' | 'channel' | 'keyRef'>[]): slot is string;
/** Legacy rows are read as a migration fallback until the video row is saved. */
export declare function videoRows(config: Config): VideoRow[];
/** Whether a credential reference still points at the legacy image-side slot. */
export declare function isLegacyVideoKeyRef(provider: VideoProvider, channel: string | undefined, keyRef: string | undefined): boolean;
/**
 * Why a video endpoint cannot be used, checked by the settings form on save
 * and by the host before any credential is sent. A credential-bearing
 * endpoint must use HTTPS unless it is a loopback service.
 * @returns `invalid` for an unparsable or non-HTTP URL, `insecure` for plaintext remote HTTP, otherwise undefined.
 */
export declare function videoEndpointProblem(value: string, credentialBearing: boolean): 'invalid' | 'insecure' | undefined;
type CredentialRow = Pick<VideoRow, 'id' | 'provider' | 'channel' | 'keyRef' | 'model' | 'baseURL'>;
/**
 * Enabled video rows that would charge through one credential slot, keyed by
 * row ID. Each value names the slot and the first other row that uses it.
 */
export declare function videoCredentialConflicts(rows: readonly CredentialRow[]): Map<string, {
    slot: string;
    other: string;
}>;
/** The actionable error for one row reported by {@link videoCredentialConflicts}. */
export declare function videoCredentialConflictMessage(id: string, conflict: {
    slot: string;
    other: string;
}): string;
/** Reject enabled video rows that would charge through one credential slot. */
export declare function assertUniqueVideoCredentialRefs(rows: readonly CredentialRow[]): void;
