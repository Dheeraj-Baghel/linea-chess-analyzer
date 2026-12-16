import { useEffect, useId, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { IconButton } from './UI';

// One "More" button for secondary header actions on narrow screens. Presentation
// only: every item calls the same handler as its full-width button.
export default function OverflowMenu({ label = 'More actions', items }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null), id = useId();
  useEffect(() => {
    if (!open) return undefined;
    const entries = () => [...root.current.querySelectorAll('[role="menuitem"]')];
    entries()[0]?.focus({ preventScroll: true });
    const away = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    const keydown = event => {
      if (event.key === 'Escape') {
        // Close only the menu; the workspace Escape shortcut must not also run.
        event.preventDefault(); event.stopPropagation(); setOpen(false);
        root.current?.querySelector('button')?.focus({ preventScroll: true });
      } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        const list = entries(), current = list.indexOf(document.activeElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? list.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
        event.preventDefault(); event.stopPropagation(); list[next]?.focus({ preventScroll: true });
      } else if (event.key === 'Tab') setOpen(false);
    };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', keydown, true);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', keydown, true); };
  }, [open]);
  return <div className="overflow-menu" ref={root}>
    <IconButton icon={MoreHorizontal} className="overflow-menu-button" label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(value => !value)} />
    {open && <div id={id} role="menu" aria-label={label} className="overflow-menu-list">
      {items.map(({ key, icon: Icon, label: text, onSelect }) => <button type="button" role="menuitem" key={key || text} onClick={() => { setOpen(false); onSelect(); }}>{Icon && <Icon size={16} aria-hidden="true" />}<span>{text}</span></button>)}
    </div>}
  </div>;
}
