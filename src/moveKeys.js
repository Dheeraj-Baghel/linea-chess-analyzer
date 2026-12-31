// Return null for keys owned by the browser or another interactive control.
export function moveKeyTarget(event, current, last) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.isContentEditable || event.target.closest?.('input, select, textarea, [role="tab"], [role="menu"]')) return null;
  switch (event.key) {
    case 'ArrowUp':
    case 'Home': return 0;
    case 'ArrowDown':
    case 'End': return last;
    case 'ArrowLeft': return Math.max(0, current - 1);
    case 'ArrowRight': return Math.min(last, current + 1);
    default: return null;
  }
}
