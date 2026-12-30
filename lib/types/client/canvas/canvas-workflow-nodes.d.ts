/**
 * Media-first React Flow node components for the canvas video workflow:
 * - VideoNode: unified generation, progress, inline playback, version switching,
 *   stale indicator, and tail/current frame extraction.
 * - PromptNode: reusable amber style/character prompt card connectable downstream.
 */
import { type FC } from 'react';
import { type NodeProps } from '@xyflow/react';
import type { CanvasPromptNode, CanvasVideoNode } from './canvas-types.js';
export declare const VideoNodeComponent: FC<NodeProps<CanvasVideoNode>>;
export declare const PromptNodeComponent: FC<NodeProps<CanvasPromptNode>>;
