import { useEffect, useRef, useState } from 'react';

const visible = selector => [...document.querySelectorAll(selector)].find(node => node.getClientRects().length);

// Keep the selected move and its explanation when returning from a played line.
export function useReviewLayout({ review, game, guided, setPlaying }) {
  const { line } = review, hadLine = useRef(false), [explained, setExplained] = useState(null);
  const showLine = mode => { if (!review.showLine(mode)) return; setPlaying(false); setExplained(null); };
  const closeLine = () => { review.closeLine(); setPlaying(false); };
  // The player had the focus and is gone: the keyboard goes on where the line was opened.
  useEffect(() => {
    if (line) { hadLine.current = true; return; }
    if (!hadLine.current) return; hadLine.current = false;
    if (document.activeElement && document.activeElement !== document.body) return;
    (visible('.explain-toggle:not(:disabled), .variation-explain-toggle, .board-line') ?? document.getElementById('analysis-board'))?.focus({ preventScroll: true });
  }, [line]);

  return { showLine, closeLine, explain: guided && explained === game, setExplain: open => setExplained(open ? game : null) };
}
