import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

// Native modals keep the page inert, including when the game list is opened
// from another expanded chart. Close before unmounting to return focus.
export function CareerDialog({ title, close, closeLabel, children, className = '' }) {
  const ref = useRef(null);
  const heading = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector('[data-initial-focus]')?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className={`life-dialog ${className}`} aria-labelledby={heading}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === ref.current) close(); }}>
      <div>
        <button type="button" className="life-close" aria-label={closeLabel || `Close ${title}`} onClick={close}>
          <X size={20} aria-hidden="true" />
        </button>
        <h2 id={heading}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

// A disclosure, not an ARIA menu: the contents are regular links, buttons and
// date inputs. Tab works in DOM order and Escape returns to the opener.
export function ReportMenu({ label, title, icon: Icon, children, className = '', current }) {
  const [open, set] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const id = useId();
  const close = () => {
    set(false);
    button.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!root.current?.contains(event.target)) set(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  return (
    <div ref={root} className={`report-menu ${className}`} onKeyDown={event => {
      if (open && event.key === 'Escape') { event.preventDefault(); close(); }
    }}>
      <button ref={button} type="button" className="report-trigger" aria-expanded={open}
        aria-controls={id} aria-label={label} aria-current={current || undefined} onClick={() => set(!open)}>
        {Icon && <Icon size={16} aria-hidden="true" />}{title}<ChevronDown size={14} aria-hidden="true" />
      </button>
      <div id={id} hidden={!open} className="report-menu-body">{open && children(close)}</div>
    </div>
  );
}
