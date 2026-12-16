import { useEffect } from 'react';

// Ease coarse mouse-wheel steps using native smooth scrolling. Precision
// trackpads, touch, browser zoom, and scrollable charts/dialogs stay native.
export function useSmoothWheelScroll(root, enabled) {
  useEffect(() => {
    if (!enabled) return;
    const dashboard = root.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let previous = null;

    const onWheel = event => {
      if (reduced.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey ||
          Math.abs(event.deltaX) >= Math.abs(event.deltaY) || !(event.target instanceof Element) ||
          event.target.closest('dialog:modal, input, select, textarea, [contenteditable]')) return;
      const mode = event.deltaMode;
      const discrete = mode !== 0 || (Math.abs(event.deltaY) >= 80 && event.wheelDeltaY && event.wheelDeltaY % 120 === 0);
      if (!discrete) { previous = null; return; }
      for (let node = event.target; node && node !== dashboard; node = node.parentElement) {
        if (node.scrollHeight > node.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) {
          previous = null;
          return;
        }
      }

      const page = document.scrollingElement;
      const start = page.scrollTop;
      const delta = event.deltaY * (mode === 1 ? 16 : mode === 2 ? page.clientHeight : 1);
      const base = previous && event.timeStamp - previous.time < 180 ? previous.top : start;
      const top = Math.max(0, Math.min(page.scrollHeight - page.clientHeight, base + delta));
      if (top === start && base === start) return;
      event.preventDefault();
      page.scrollTo({ top, behavior: 'smooth' });
      previous = { top, time: event.timeStamp };
    };
    dashboard.addEventListener('wheel', onWheel, { passive: false });
    return () => dashboard.removeEventListener('wheel', onWheel);
  }, [root, enabled]);
}
