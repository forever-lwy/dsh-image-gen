import { jsx as _jsx } from "react/jsx-runtime";
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
const virtualThreshold = 120;
/** Match the square thumbnails in the canvas recent panel, including slim mode. */
export function recentGridMetrics(width) {
    const gap = 6;
    const columns = Math.max(1, Math.floor((width + gap) / (78 + gap)));
    return { columns, gap, estimate: Math.max(1, (width + gap) / columns - gap) };
}
export function CanvasRecentGrid(props) {
    if (props.rows.length <= virtualThreshold || typeof ResizeObserver === 'undefined') {
        return _jsx("div", { className: "dsh-ig-recent-scroll", children: props.rows.map(props.children) });
    }
    return _jsx(VirtualRows, { ...props });
}
function VirtualRows({ rows, children }) {
    const scrollRef = useRef(null);
    const ref = useRef(null);
    const [width, setWidth] = useState(0);
    const { columns, gap, estimate } = recentGridMetrics(width);
    const getItemKey = useCallback((index) => rows[index * columns]?.id ?? index, [rows, columns]);
    const virtual = useVirtualizer({
        count: width > 0 ? Math.ceil(rows.length / columns) : 0,
        getScrollElement: () => scrollRef.current,
        estimateSize: () => estimate,
        getItemKey,
        gap,
        overscan: 3,
    });
    useLayoutEffect(() => {
        const grid = ref.current;
        const observer = new ResizeObserver(() => setWidth(grid.clientWidth));
        observer.observe(grid);
        setWidth(grid.clientWidth);
        return () => observer.disconnect();
    }, []);
    useLayoutEffect(() => { virtual.measure(); }, [virtual, width]);
    return (_jsx("div", { ref: scrollRef, className: "dsh-ig-recent-scroll is-virtual", children: _jsx("div", { ref: ref, style: { position: 'relative', height: virtual.getTotalSize(), overflowAnchor: 'none' }, children: virtual.getVirtualItems().map(line => {
                const start = line.index * columns;
                return (_jsx("div", { style: {
                        position: 'absolute', top: line.start, insetInline: 0, gap, display: 'grid',
                        gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))',
                    }, children: rows.slice(start, start + columns).map((row, i) => children(row, start + i)) }, line.key));
            }) }) }));
}
//# sourceMappingURL=gallery-grid.js.map