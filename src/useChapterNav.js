import { useEffect, useRef, useState } from 'react';

// Insights has two sticky bars: the header and the chapter links. This hook
// stacks the links under the header using the header's measured height (it
// changes with width and text size), keeps anchored chapters clear of both bars,
// and reports which chapter is being read. Presentation only: no data is touched.
export function useChapterNav(ids) {
  const nav = useRef(null);
  const [active, setActive] = useState(null);
  useEffect(() => {
    const bar = nav.current, root = document.documentElement, header = document.querySelector('.career-top');
    if (!bar || !header) return undefined;
    const measure = () => {
      root.style.setProperty('--insights-header', `${Math.round(header.getBoundingClientRect().height)}px`);
      root.style.setProperty('--insights-chapters', `${Math.round(bar.getBoundingClientRect().height)}px`);
    };
    const spy = () => {
      // The chapter whose heading last crossed the line under both bars.
      const line = header.getBoundingClientRect().height + bar.getBoundingClientRect().height + 24;
      let current = null;
      for (const id of ids) { const node = document.getElementById(id); if (node && node.getBoundingClientRect().top <= line) current = id; }
      setActive(current);
    };
    let frame = 0;
    const queue = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; spy(); }); };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { measure(); queue(); });
    observer?.observe(header); observer?.observe(bar);
    measure(); spy();
    window.addEventListener('scroll', queue, { passive: true }); window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame); observer?.disconnect();
      window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue);
      root.style.removeProperty('--insights-header'); root.style.removeProperty('--insights-chapters');
    };
  }, [ids]);
  // On a phone the links overflow sideways: keep the current one in view.
  useEffect(() => {
    const bar = nav.current, link = bar?.querySelector('[aria-current="true"]');
    if (!bar || !link || bar.scrollWidth <= bar.clientWidth) return;
    const left = link.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2;
    bar.scrollTo({ left: Math.max(0, left), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [active]);
  return { nav, active };
}
