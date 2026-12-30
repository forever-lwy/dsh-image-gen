import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useRef, useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Info } from 'lucide-react';
export function StudioNav({ active, select, tabs, label, lang }) {
    const id = useId();
    const bar = useRef(null);
    const trigger = useRef(null);
    const mouse = useRef(false);
    const pending = useRef();
    const [open, setOpen] = useState(false);
    const reduce = useReducedMotion();
    const current = tabs.findIndex(([key]) => key === active);
    const [, name, Current] = tabs[current];
    const cancelClose = useCallback(() => clearTimeout(pending.current), []);
    const close = useCallback(() => {
        cancelClose();
        if (bar.current?.querySelector('.ig-nav-track :focus')) {
            trigger.current?.focus({ preventScroll: true });
        }
        setOpen(false);
    }, [cancelClose]);
    useEffect(() => {
        if (!open)
            return;
        const outside = (event) => {
            if (!bar.current?.contains(event.target))
                close();
        };
        const escape = (event) => {
            if (event.key !== 'Escape')
                return;
            const focused = bar.current?.contains(document.activeElement);
            if (focused) {
                event.preventDefault();
                event.stopPropagation();
            }
            close();
        };
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('keydown', escape, true);
        window.addEventListener('blur', close);
        return () => {
            cancelClose();
            document.removeEventListener('pointerdown', outside, true);
            document.removeEventListener('keydown', escape, true);
            window.removeEventListener('blur', close);
        };
    }, [open, close, cancelClose]);
    function focusTab(index) {
        cancelClose();
        setOpen(true);
        requestAnimationFrame(() => {
            if (bar.current?.dataset.open === 'true') {
                bar.current.querySelectorAll('.ig-nav-track button')[index]?.focus({ preventScroll: true });
            }
        });
    }
    return (_jsx(LayoutGroup, { id: id, children: _jsx("nav", { className: "dsh-ig-studio-tabs-bar", ref: bar, "aria-label": label, lang: lang, "data-open": open, onPointerEnter: event => {
                cancelClose();
                if (event.pointerType === 'mouse')
                    setOpen(true);
            }, onPointerDownCapture: event => {
                mouse.current = event.pointerType === 'mouse';
                cancelClose();
            }, onPointerLeave: event => {
                if (!open || event.pointerType !== 'mouse')
                    return;
                cancelClose();
                pending.current = setTimeout(() => {
                    // Escape returns focus to the trigger. Only keyboard navigation inside the track pins it open.
                    if (!bar.current?.querySelector('.ig-nav-track :focus-visible'))
                        close();
                }, 240);
            }, onBlur: event => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    close();
            }, onKeyDown: event => {
                if (event.altKey || event.metaKey || event.ctrlKey)
                    return;
                const buttons = event.currentTarget.querySelectorAll('.ig-nav-track button');
                const index = Array.from(buttons).indexOf(event.target);
                const from = index < 0 ? current : index;
                const n = tabs.length;
                const to = {
                    ArrowRight: (from + 1) % n,
                    ArrowLeft: (from + n - 1) % n,
                    ArrowDown: current,
                    Home: 0,
                    End: n - 1,
                }[event.key];
                if (to === undefined)
                    return;
                event.preventDefault();
                event.stopPropagation();
                focusTab(to);
            }, children: _jsxs("div", { className: "ig-nav-surface", children: [_jsxs("button", { className: "ig-nav-trigger", type: "button", ref: trigger, "aria-expanded": open, "aria-controls": id, "aria-label": label + ' · ' + name, tabIndex: open ? -1 : 0, onClick: () => focusTab(current), children: [_jsx(Current, { size: 16 }), _jsx("span", { children: name }), _jsx(ChevronDown, { size: 14 })] }), _jsx("div", { className: "ig-nav-track", id: id, "aria-hidden": !open, children: tabs.map(([key, text, Icon], index) => (_jsxs("button", { type: "button", title: text, "aria-label": text, tabIndex: open ? 0 : -1, "aria-current": key === active ? 'page' : undefined, className: 'dsh-ig-studio-tab-btn' + (key === active ? ' is-active' : ''), style: {
                                transitionDelay: open && !reduce
                                    ? Math.abs(index - (tabs.length - 1) / 2) * 28 + 'ms, 0s, 0s, 0s'
                                    : undefined,
                            }, onClick: event => {
                                // Touch browsers can keep :hover after a tap. Only a mouse should keep the dock open.
                                if (!mouse.current || event.detail === 0)
                                    close();
                                select(key);
                            }, children: [active === key && (_jsx(motion.i, { "aria-hidden": true, layoutId: "selected", layoutDependency: active, className: "ig-nav-current", initial: false, transition: reduce
                                        ? { duration: 0 }
                                        : { layout: { type: 'spring', stiffness: 490, damping: 38 }, opacity: { duration: 0.14 } } })), _jsx(Icon, { size: 17, strokeWidth: key === active ? 2 : 1.7 }), _jsx("span", { children: text })] }, key))) })] }) }) }));
}
export function useStudioToast() {
    const [toast, setToast] = useState();
    const show = useCallback((message, duration = 2600) => setToast({ message, duration }), []);
    useEffect(() => {
        if (!toast)
            return;
        const timer = setTimeout(() => setToast(undefined), toast.duration);
        return () => clearTimeout(timer);
    }, [toast]);
    return [toast?.message, show];
}
export function StudioToast({ message }) {
    const reduce = useReducedMotion();
    if (typeof document === 'undefined')
        return null;
    return createPortal(_jsx("div", { className: "ig-studio-notifications", role: "status", "aria-live": "polite", "aria-atomic": "true", children: _jsx(AnimatePresence, { mode: "wait", children: message && (_jsxs(motion.div, { className: "ig-studio-notice", initial: reduce ? false : { opacity: 0, y: -14, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: reduce ? {} : { opacity: 0, y: -6, transition: { duration: 0.13 } }, transition: { type: 'spring', stiffness: 430, damping: 29 }, children: [_jsx(Info, { size: 17 }), _jsx("span", { children: message })] }, message)) }) }), document.body);
}
//# sourceMappingURL=studio-nav.js.map