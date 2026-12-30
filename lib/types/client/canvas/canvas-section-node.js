import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Figma-style in-canvas workspace Section node component (`CanvasSectionNode`).
 *
 * Renders a tinted backdrop container (`zIndex: -10`) whose top header bar acts
 * as the drag handle for moving the entire workflow group, renaming inline,
 * cycling color themes, tidying only this section's DAG, triggering scoped
 * batch generation, or dissolving the wrapper without losing member nodes.
 */
import { memo, useContext, useEffect, useState } from 'react';
import { NodeResizer } from '@xyflow/react';
import { Clapperboard, Film, LayoutGrid, Pencil, Sparkles, Ungroup } from 'lucide-react';
import { pickLocaleText } from '../locale-language.js';
import { CanvasNodeActionsContext } from './canvas-nodes.js';
import { cycleSectionColor, SECTION_MIN_HEIGHT, SECTION_MIN_WIDTH } from './canvas-sections.js';
export const SectionNodeComponent = memo(({ id, data, selected }) => {
    const { lang, getSectionStats, onUpdateSectionNode, onAutoLayoutSection, onOpenSectionBatchModal, onOpenSectionFilmModal, onDissolveSection, } = useContext(CanvasNodeActionsContext);
    const [editingTitle, setEditingTitle] = useState(false);
    const [draftTitle, setDraftTitle] = useState(data.title);
    useEffect(() => {
        if (!editingTitle)
            setDraftTitle(data.title);
    }, [data.title, editingTitle]);
    const stats = getSectionStats(id);
    const color = data.color ?? 'blue';
    const commitTitle = () => {
        setEditingTitle(false);
        const trimmed = draftTitle.trim();
        if (trimmed.length > 0 && trimmed !== data.title) {
            onUpdateSectionNode(id, { title: trimmed.slice(0, 80) });
        }
        else {
            setDraftTitle(data.title);
        }
    };
    return (_jsxs("div", { className: `dsh-ig-rf-node dsh-ig-rf-section-node${selected ? ' is-selected' : ''}`, "data-section-color": color, children: [_jsx(NodeResizer, { isVisible: selected, minWidth: SECTION_MIN_WIDTH, minHeight: SECTION_MIN_HEIGHT, lineClassName: "dsh-ig-rf-resizer-line", handleClassName: "dsh-ig-rf-resizer-handle" }), _jsxs("div", { className: "dsh-ig-rf-section-header", children: [_jsxs("div", { className: "dsh-ig-rf-section-header-left", children: [_jsx("button", { type: "button", className: "dsh-ig-rf-section-color-dot nodrag nopan", title: pickLocaleText(lang, { zh: '切换分区主题色', en: 'Switch section color' }), "aria-label": pickLocaleText(lang, { zh: '切换分区主题色', en: 'Switch section color' }), onPointerDown: e => e.stopPropagation(), onClick: e => {
                                    e.stopPropagation();
                                    onUpdateSectionNode(id, { color: cycleSectionColor(data.color) });
                                } }), editingTitle ? (_jsx("input", { type: "text", className: "dsh-ig-rf-section-title-input nodrag nopan", value: draftTitle, autoFocus: true, maxLength: 80, onPointerDown: e => e.stopPropagation(), onChange: e => setDraftTitle(e.target.value), onBlur: commitTitle, onKeyDown: e => {
                                    e.stopPropagation();
                                    if (e.key === 'Enter')
                                        commitTitle();
                                    else if (e.key === 'Escape') {
                                        setDraftTitle(data.title);
                                        setEditingTitle(false);
                                    }
                                } })) : (_jsxs(_Fragment, { children: [_jsx("span", { className: "dsh-ig-rf-section-title", title: pickLocaleText(lang, { zh: '双击重命名分区，按住拖动整个工作区', en: 'Double-click to rename, drag to move workspace' }), onDoubleClick: e => {
                                            e.stopPropagation();
                                            setDraftTitle(data.title);
                                            setEditingTitle(true);
                                        }, children: data.title }), _jsx("button", { type: "button", className: "dsh-ig-rf-section-rename-btn nodrag nopan", title: pickLocaleText(lang, { zh: '重命名分区', en: 'Rename section' }), "aria-label": pickLocaleText(lang, { zh: '重命名分区', en: 'Rename section' }), onPointerDown: e => e.stopPropagation(), onClick: e => {
                                            e.stopPropagation();
                                            setDraftTitle(data.title);
                                            setEditingTitle(true);
                                        }, children: _jsx(Pencil, { size: 11 }) })] })), _jsx("span", { className: "dsh-ig-rf-section-count", title: pickLocaleText(lang, {
                                    zh: `本区包含 ${stats.memberCount} 个节点`,
                                    en: `${stats.memberCount} nodes in this section`,
                                }), children: stats.memberCount })] }), _jsxs("div", { className: "dsh-ig-rf-section-actions nodrag nopan", onPointerDown: e => e.stopPropagation(), children: [stats.completedVideoCount >= 2 && (_jsxs("button", { type: "button", className: "is-accent is-film", title: pickLocaleText(lang, {
                                    zh: `编排并合成本区已完成的 ${stats.completedVideoCount} 段视频为成片 MP4`,
                                    en: `Assemble ${stats.completedVideoCount} completed clips in this section into an MP4 film`,
                                }), onClick: () => onOpenSectionFilmModal(id), children: [_jsx(Film, { size: 11 }), _jsx("span", { children: pickLocaleText(lang, {
                                            zh: `本区成片 (${stats.completedVideoCount}段)`,
                                            en: `Assemble (${stats.completedVideoCount})`,
                                        }) })] })), stats.draftImageCount > 0 ? (_jsxs("button", { type: "button", className: "is-accent", title: pickLocaleText(lang, {
                                    zh: `仅批量生成本区的 ${stats.draftImageCount} 张首帧草稿`,
                                    en: `Generate ${stats.draftImageCount} draft keyframes in this section`,
                                }), onClick: () => onOpenSectionBatchModal(id, 'images'), children: [_jsx(Sparkles, { size: 11 }), _jsx("span", { children: pickLocaleText(lang, {
                                            zh: `本区首帧 (${stats.draftImageCount})`,
                                            en: `Keyframes (${stats.draftImageCount})`,
                                        }) })] })) : stats.readyVideoCount > 0 ? (_jsxs("button", { type: "button", className: "is-accent", title: pickLocaleText(lang, {
                                    zh: `仅依次生成本区的 ${stats.readyVideoCount} 段视频草稿`,
                                    en: `Generate ${stats.readyVideoCount} draft videos in this section`,
                                }), onClick: () => onOpenSectionBatchModal(id, 'videos'), children: [_jsx(Clapperboard, { size: 11 }), _jsx("span", { children: pickLocaleText(lang, {
                                            zh: `本区视频 (${stats.readyVideoCount})`,
                                            en: `Videos (${stats.readyVideoCount})`,
                                        }) })] })) : null, _jsxs("button", { type: "button", disabled: stats.memberCount === 0, title: pickLocaleText(lang, { zh: '整理本区节点排版并贴合边框', en: 'Tidy this section layout' }), onClick: () => onAutoLayoutSection(id), children: [_jsx(LayoutGrid, { size: 11 }), _jsx("span", { children: pickLocaleText(lang, { zh: '整理本区', en: 'Tidy' }) })] }), _jsxs("button", { type: "button", title: pickLocaleText(lang, { zh: '解散分区边框（保留内部所有节点）', en: 'Ungroup section (keeps all inner nodes)' }), onClick: () => onDissolveSection(id), children: [_jsx(Ungroup, { size: 11 }), _jsx("span", { children: pickLocaleText(lang, { zh: '解散', en: 'Ungroup' }) })] })] })] })] }));
});
//# sourceMappingURL=canvas-section-node.js.map