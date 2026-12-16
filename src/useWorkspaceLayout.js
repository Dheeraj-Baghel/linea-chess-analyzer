import { useEffect, useState } from 'react';

// Keep the 1440px shell cap. A fourth report column is allowed only when the
// remaining actual CSS-pixel budget still leaves a 480px board + its eval strip.
//
// `short` is a landscape screen too low for a stacked page (a rotated phone, a
// split-screen tablet, a squat laptop window). Height, not width, limits the
// board there, so the review sits beside it and the board takes the full height.
// A short screen is never `phone`: both the board and the review are visible, so
// the Board/Review tabs and the board-side copies of review cards are not needed.
// `condensed` moves secondary header actions into one overflow menu.
export const SHORT_MAX_HEIGHT = 600, SHORT_MIN_WIDTH = 480, CONDENSED_MAX_WIDTH = 719;
export function workspaceLayout(width, height = Infinity) {
  const content = Math.min(width, 1440) - 48;
  const reportBoardBudget = content - 228 - 260 - 300 - 3 * 16 - 32;
  const short = width > height && height <= SHORT_MAX_HEIGHT && width >= SHORT_MIN_WIDTH;
  return { width, height, short, condensed: width <= CONDENSED_MAX_WIDTH, desktop: width >= 1024, rail: width >= 1280, tablet: width >= 768 && width < 1024, phone: width < 768 && !short, reportColumn: width >= 1600 && reportBoardBudget >= 480, reportBoardBudget };
}
export function useWorkspaceLayout() {
  const [layout, setLayout] = useState(() => workspaceLayout(window.innerWidth, window.innerHeight));
  useEffect(() => {
    // Rotation changes only this presentation state. The game, selected move,
    // review, engine and marks are owned by App and are never remounted.
    const update = () => setLayout(current => {
      const next = workspaceLayout(window.innerWidth, window.innerHeight);
      return next.width === current.width && next.height === current.height ? current : next;
    });
    window.addEventListener('resize', update); window.addEventListener('orientationchange', update);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('orientationchange', update); };
  }, []);
  return layout;
}
