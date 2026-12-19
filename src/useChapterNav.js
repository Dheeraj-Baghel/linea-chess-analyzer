import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export const sections = ['Overview', 'Performance', 'Openings', 'Records', 'Activity', 'Patterns', 'Chessboard', 'Rivals'];
const destinations = new Map([
  ...sections.map(name => [name, name]),
  ['Accuracy', 'Performance'], ['Time', 'Performance'], ['Results', 'Performance'], ['Replay', 'Performance'],
  ['Pieces', 'Chessboard'], ['Sessions', 'Patterns'], ['Rhythm', 'Patterns'],
]);

const fromHash = () => {
  const target = location.hash.replace(/^#life-/, '');
  return destinations.has(target) ? target : 'Overview';
};

// A hash identifies the section/subheading. The chapter controls switch in
// place; only an explicit jump, deep link or browser history can move the page.
export function useChapterNav(scope, ready) {
  const nav = useRef(null);
  const positions = useRef(new Map());
  const [route, setRoute] = useState(() => ({ target: fromHash(), mode: 'initial' }));
  const section = destinations.get(route.target);
  const origin = useRef(route.target);
  const lastScope = useRef(scope);
  const applied = useRef(null);
  const show = useCallback((target, mode) => {
    const back = mode === 'history';
    if (back && target === origin.current) return; // A games drawer shares its parent's hash.
    positions.current.set(origin.current, window.scrollY);
    const revisit = target !== origin.current;
    origin.current = target;
    setRoute({ target, mode, restore: revisit && (back || (mode === 'jump' && target === destinations.get(target))) });
  }, []);
  useEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const follow = () => show(fromHash(), 'history');
    window.addEventListener('popstate', follow);
    window.addEventListener('hashchange', follow);
    return () => {
      history.scrollRestoration = previous;
      window.removeEventListener('popstate', follow);
      window.removeEventListener('hashchange', follow);
    };
  }, [show]);
  useLayoutEffect(() => {
    if (lastScope.current !== scope) {
      lastScope.current = scope;
      positions.current.clear();
      // Refilling an empty selection is a filter update, not a new hash visit.
      applied.current = route;
    }
    if (!ready || route.mode === 'select' || applied.current === route) return;
    applied.current = route;
    const target = document.getElementById('life-' + route.target) || document.getElementById('life-' + section);
    const saved = route.restore ? positions.current.get(route.target) : undefined;
    if (saved !== undefined || section === 'Overview') {
      window.scrollTo({ top: saved ?? 0, behavior: 'instant' });
    } else {
      target?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    if (route.mode !== 'initial' || section !== 'Overview') {
      const selected = [...nav.current.querySelectorAll('[aria-current="true"], select')]
        .find(control => {
          const box = control.getBoundingClientRect();
          return box.height > 0 && box.top >= 0 && box.bottom <= window.innerHeight;
        });
      const focus = saved === undefined ? target : selected || target;
      (focus || nav.current).focus({ preventScroll: true });
    }
  }, [ready, route, scope, section]);

  const visit = useCallback((target, event, mode) => {
    if (event && (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button > 0)) return false;
    event?.preventDefault();
    if (target !== origin.current) history.pushState(null, '', '#life-' + target);
    show(target, mode);
    return true;
  }, [show]);
  const go = useCallback((target, event) => visit(target, event, 'jump'), [visit]);
  const selectSection = useCallback((target, event) => visit(target, event, 'select'), [visit]);
  return { nav, section, target: route.target, mode: route.mode, go, selectSection };
}
