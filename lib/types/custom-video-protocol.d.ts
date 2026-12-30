/**
 * Declarative JSON request/response template engine for custom async HTTP video APIs.
 * Browser-safe: must not import Node built-ins because both Host and Client bundles import it.
 */
export interface CustomVideoProtocol {
    submitPath?: string;
    sizeMap?: Record<string, string>;
    submitBody?: Record<string, unknown>;
    taskIdPath?: string;
    pollMethod?: 'GET' | 'POST';
    pollPath?: string;
    pollBody?: Record<string, unknown>;
    statusPath?: string;
    errorPath?: string;
    videoUrlPath?: string;
    downloadPath?: string;
}
export interface CustomVideoTemplateVars {
    model: string;
    prompt: string;
    size?: string;
    ratio?: string;
    width?: number;
    height?: number;
    seconds?: number;
    secondsText?: string;
    firstFrame?: string;
    lastFrame?: string;
    reference?: string;
    images?: readonly string[];
}
/** Validate and normalize a declarative custom async video protocol object. */
export declare function validateCustomVideoProtocol(raw: unknown): CustomVideoProtocol | undefined;
/** Render a validated video submit JSON body template with typed placeholders. */
export declare function renderCustomVideoBody(template: Record<string, unknown>, vars: CustomVideoTemplateVars): Record<string, unknown>;
/** Render a validated video poll POST JSON body template replacing `{{id}}`. */
export declare function renderCustomVideoPollBody(template: Record<string, unknown>, id: string): Record<string, unknown>;
/** Resolve a validated relative video endpoint path against baseURL without leaving its origin. */
export declare function customVideoEndpoint(baseURL: string, relativePath: string, id?: string): string;
/** Walk a dot-separated path safely without accessing prototype properties. */
export declare function readSafeDotPath(root: unknown, dotPath: string): unknown;
/**
 * Derive frame and reference-image capabilities directly from a declarative
 * custom video submit body so the workbench and validation stay in sync.
 */
export declare function customVideoProtocolCapabilities(protocol?: CustomVideoProtocol): {
    frames: 'none' | 'first' | 'first-last';
    reference: boolean;
} | undefined;
