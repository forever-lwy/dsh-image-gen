/**
 * Pure declarative storyboard compiler converting an Agent-authored storyboard
 * plan into ordered, draft-only `CanvasMutationOp[]` commands.
 *
 * Zero billing side effects by construction: emitted operations only create
 * draft character/style cards, draft keyframe image placeholders, draft video
 * shot placeholders (`status: 'idle'` enforced client-side), semantic workflow
 * edges, and topological auto-layout.
 */
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import { type CanvasMutationOp, type CanvasSectionColor } from './shared.js';
export declare const STORYBOARD_MAX_CHARACTERS = 8;
export declare const STORYBOARD_MAX_SHOTS = 12;
export declare const SUPPORTED_STORYBOARD_RATIOS: readonly ["16:9", "9:16", "1:1", "4:3", "3:4"];
export type StoryboardRatio = typeof SUPPORTED_STORYBOARD_RATIOS[number];
export interface StoryboardCharacterInput {
    ref_id: string;
    title: string;
    prompt: string;
    source_attachment_id?: string | undefined;
}
export interface StoryboardShotInput {
    ref_id: string;
    title: string;
    image_prompt?: string | undefined;
    existing_image_node_id?: string | undefined;
    end_image_prompt?: string | undefined;
    video_prompt?: string | undefined;
    seconds?: string | number | undefined;
    ratio?: string | undefined;
    character_refs?: readonly string[] | undefined;
    reference_shot_refs?: readonly string[] | undefined;
    include_video?: boolean | undefined;
}
export interface StoryboardPlanInput {
    title?: string | undefined;
    ratio?: string | undefined;
    auto_layout?: boolean | undefined;
    /** Wrap all newly created storyboard nodes in a dedicated workspace section (default true). */
    wrap_in_section?: boolean | undefined;
    section_color?: CanvasSectionColor | undefined;
    characters?: readonly StoryboardCharacterInput[] | undefined;
    shots: readonly StoryboardShotInput[];
}
export interface StoryboardRefNodeMap {
    promptNodeId?: string;
    firstImageNodeId?: string;
    endImageNodeId?: string;
    videoNodeId?: string;
}
export interface CompiledStoryboardResult {
    ops: CanvasMutationOp[];
    sectionNodeId?: string;
    nodeIdsByRef: Record<string, StoryboardRefNodeMap>;
    createdNodeCount: number;
    createdEdgeCount: number;
    summary: string;
}
export interface CompileStoryboardOptions {
    resolveAttachment?: (attachmentId: string) => ImageAttachmentRef | undefined;
    idPrefix?: string;
}
/**
 * Validate and compile a declarative storyboard into pure graph mutations.
 * Throws a clear Error on any invalid ref, cycle, count limit, or missing
 * `source_attachment_id`.
 */
export declare function compileStoryboardToMutations(input: StoryboardPlanInput, options?: CompileStoryboardOptions): CompiledStoryboardResult;
