/** ComfyUI rows of the browser workbench: imported workflows act as the provider's "models". */
import type { ImageMediaType } from '@deepseek-ai/dsh-attachment';
import type { Context } from '@deepseek-ai/cordis';
import { type Config } from './config.js';
import { type ComfyUISize } from './comfyui-workflow.js';
import { type ProviderTransport } from './provider-transport.js';
import { type StudioGenerateRequest, type StudioGenerateResponse, type StudioProviderProfile, type StudioReference, type StudioWorkflowInfo } from './shared.js';
/** The single quality value a ComfyUI row offers: the workflow decides everything else. */
export declare const COMFYUI_STUDIO_QUALITY = "workflow";
/** How long the workbench waits for ComfyUI's /system_stats before showing it as not connected. */
export declare const COMFYUI_PROBE_TIMEOUT_MS = 2500;
/** Imported workflows that parse, with their placeholder slots; broken entries are left out. */
export declare function studioComfyUIWorkflows(config: Config): StudioWorkflowInfo[];
/**
 * The ComfyUI workbench row, or nothing when no usable workflow is imported
 * (an empty row would only advertise a provider that cannot run).
 * @param configured - whether the ComfyUI server answered the probe.
 */
export declare function comfyUIStudioProfile(config: Config, configured: boolean): StudioProviderProfile | undefined;
/** True when the ComfyUI server answers `/system_stats` within the probe window. */
export declare function probeComfyUI(baseURL: string, transport: ProviderTransport | undefined, timeoutMs?: number): Promise<boolean>;
/** Only the workbench probes the local server, after loading the other providers. */
export declare function comfyUIStudioOnline(config: Config): Promise<boolean>;
/** Route watchdog budget: images run one after another, each under the ComfyUI timeout. */
export declare function comfyUIStudioTimeoutMs(config: Config, input: Pick<StudioGenerateRequest, 'count'>): number;
/** Frame size for the request: the ratio's bucket when the workflow has {{width}}/{{height}}, else none. */
export declare function comfyUIStudioSize(workflow: StudioWorkflowInfo, ratio: string): ComfyUISize | undefined;
/** Validate a workbench request against the ComfyUI row and name the workflow it runs. */
export declare function assertComfyUIStudioRequest(profile: StudioProviderProfile, input: StudioGenerateRequest): StudioWorkflowInfo;
/** Run one workbench request through an imported ComfyUI workflow. Batches run one at a time: ComfyUI has a single local queue. */
export declare function generateComfyUIFromStudio(ctx: Context, config: Config, input: StudioGenerateRequest, signal: AbortSignal, readReference: (reference: StudioReference) => Promise<{
    data: Uint8Array;
    mediaType: ImageMediaType;
}>): Promise<StudioGenerateResponse>;
