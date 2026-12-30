/**
 * Declarative JSON request/response template engine for custom HTTP image APIs.
 * Browser-safe: must not import Node built-ins because both Host and Client bundles import it.
 */
export interface CustomImageProtocol {
    generatePath?: string;
    generateBody?: Record<string, unknown>;
    editPath?: string;
    editBody?: Record<string, unknown>;
    responseUrlPath?: string;
    responseB64Path?: string;
}
export interface CustomImageTemplateVars {
    model: string;
    prompt: string;
    size?: string;
    ratio?: string;
    width?: number;
    height?: number;
    quality?: string;
    image?: string;
    images?: readonly string[];
}
/** Validate and normalize a declarative custom image protocol object. */
export declare function validateCustomImageProtocol(raw: unknown): CustomImageProtocol | undefined;
/** Extract integer width, height, and reduced aspect ratio from a size string. */
export declare function parseImageDimensions(size?: string): {
    width?: number;
    height?: number;
    ratio?: string;
};
/** Render a validated JSON body template with typed placeholder substitution. */
export declare function renderCustomImageBody(template: Record<string, unknown>, vars: CustomImageTemplateVars): Record<string, unknown>;
/** Resolve a validated relative endpoint path against baseURL without leaving its origin. */
export declare function customImageEndpoint(baseURL: string, relativePath: string): string;
/** Extract an image url or base64 payload using optional custom dot-paths. */
export declare function extractCustomImage(payload: unknown, protocol?: CustomImageProtocol): {
    url?: string;
    b64_json?: string;
    mime_type?: string;
} | undefined;
/** True when a channel declares at least one non-empty custom image protocol field. */
export declare function hasCustomImageProtocol(protocol?: CustomImageProtocol): protocol is CustomImageProtocol;
/** Check whether a declarative image JSON body template references a placeholder token. */
export declare function customImageProtocolUsesToken(body: Record<string, unknown> | undefined, token: string): boolean;
/** Editing on a custom-protocol image channel requires an explicit `editBody` template. */
export declare function customImageProtocolSupportsEditing(protocol?: CustomImageProtocol): boolean;
