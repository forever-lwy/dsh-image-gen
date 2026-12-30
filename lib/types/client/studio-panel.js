import { useState } from 'react';
import { autoUpdate, flip, offset, shift, size, useClick, useDismiss, useFloating, useInteractions, useRole } from '@floating-ui/react';
/** Keep each panel in the owning workspace even with main and sidebar both open. */
export function useStudioPanel(placement) {
    const [open, setOpen] = useState(false);
    const { refs, context, floatingStyles, isPositioned, elements } = useFloating({
        open, onOpenChange: setOpen, placement,
        whileElementsMounted: autoUpdate,
        middleware: [
            offset(8), flip({ padding: 8 }), shift({ padding: 8 }),
            size({ padding: 8, apply({ elements, availableHeight, availableWidth }) {
                    elements.floating.style.setProperty('--ig-room-h', Math.max(0, availableHeight) + 'px');
                    elements.floating.style.setProperty('--ig-room-w', Math.max(0, availableWidth) + 'px');
                } }),
        ],
    });
    const { getReferenceProps, getFloatingProps } = useInteractions([
        useClick(context), useDismiss(context), useRole(context, { role: 'dialog' }),
    ]);
    return {
        open, setOpen, context,
        root: elements.domReference?.closest('.dsh-ig-rf-canvas, .dsh-ig-workbench') ?? null,
        trigger: { ref: refs.setReference, ...getReferenceProps() },
        panel: {
            ...getFloatingProps(),
            ref: refs.setFloating,
            style: { ...floatingStyles, visibility: isPositioned ? 'visible' : 'hidden' },
        },
    };
}
//# sourceMappingURL=studio-panel.js.map