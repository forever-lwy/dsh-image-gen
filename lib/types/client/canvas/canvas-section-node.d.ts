/**
 * Figma-style in-canvas workspace Section node component (`CanvasSectionNode`).
 *
 * Renders a tinted backdrop container (`zIndex: -10`) whose top header bar acts
 * as the drag handle for moving the entire workflow group, renaming inline,
 * cycling color themes, tidying only this section's DAG, triggering scoped
 * batch generation, or dissolving the wrapper without losing member nodes.
 */
import { type FC } from 'react';
import { type NodeProps } from '@xyflow/react';
import type { CanvasSectionNode } from './canvas-types.js';
export declare const SectionNodeComponent: FC<NodeProps<CanvasSectionNode>>;
