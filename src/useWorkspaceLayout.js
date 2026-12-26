import { useEffect, useState } from 'react';

// Keep the existing breakpoint contract. On short landscape screens notation
// shares the board row; phones get Board / Moves tabs and a compact overflow menu.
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
    // notation, engine and marks are owned by App and are never remounted.
    const update = () => setLayout(current => {
      const next = workspaceLayout(window.innerWidth, window.innerHeight);
      return next.width === current.width && next.height === current.height ? current : next;
    });
    window.addEventListener('resize', update); window.addEventListener('orientationchange', update);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('orientationchange', update); };
  }, []);
  return layout;
}
