import { useEffect, useRef, useState } from 'react';

const visible = selector => [...document.querySelectorAll(selector)].find(node => node.getClientRects().length);

// Moves between the board and the review where they are on two tabs, and between a move and the line that
// is played from it. A line is played on the board, and leaving it goes back to the tab it came from.
export function useReviewLayout({ review, game, guided, phone, tab, setTab, setPlaying }) {
  const { line } = review, from = useRef(null), shownTab = useRef(tab), hadLine = useRef(false), [explained, setExplained] = useState(null);
  const showLine = mode => { if (!review.showLine(mode)) return; from.current = tab; setPlaying(false); setExplained(null); setTab('board'); };
  const closeLine = () => { review.closeLine(); setPlaying(false); if (from.current) setTab(from.current); from.current = null; };
  // The review tab shows the move, not the line, so the line does not go on unseen.
  const showTab = next => { if (line && next !== 'board') { review.closeLine(); setPlaying(false); from.current = null; } setTab(next); };

  // The other tab has another height: it is shown from its top.
  useEffect(() => { if (shownTab.current === tab) return; shownTab.current = tab; if (phone) window.scrollTo(0, 0); }, [tab, phone]);
  // The player had the focus and is gone: the keyboard goes on where the line was opened.
  useEffect(() => {
    if (line) { hadLine.current = true; return; }
    if (!hadLine.current) return; hadLine.current = false;
    if (document.activeElement && document.activeElement !== document.body) return;
    (visible('.explain-toggle:not(:disabled), .variation-explain-toggle, .board-line') ?? document.getElementById('analysis-board'))?.focus({ preventScroll: true });
  }, [line, tab]);

  return { showLine, closeLine, showTab, explain: guided && explained === game, setExplain: open => setExplained(open ? game : null) };
}
