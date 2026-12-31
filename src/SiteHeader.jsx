import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpenText, Ellipsis, History, Keyboard, Moon, Settings2, Sun, Swords, Target, Waypoints } from 'lucide-react';
import './siteHeader.css';

const sections = [
  ['Openings', '/learn/openings', Waypoints],
  ['Gambits', '/learn/gambits', Swords],
  ['Glossary', '/learn/words', BookOpenText],
];

function Tools({ onRecent, onHelp, onSettings }) {
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!container.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  const close = () => { setOpen(false); trigger.current.focus(); };
  return <div className="site-tools" ref={container} onKeyDown={event => {
    if (open && event.key === 'Escape') { event.stopPropagation(); close(); }
  }}>
    <button type="button" className="site-more" ref={trigger} aria-label="More options" title="More options"
      aria-expanded={open} aria-controls="site-tools" onClick={() => setOpen(!open)}><Ellipsis size={21} /></button>
    <div id="site-tools" hidden={!open}>
      {[[History, 'Recent local games', onRecent], [Settings2, 'Display settings', onSettings],
        [Keyboard, 'Keyboard shortcuts and help (?)', onHelp]].filter(([, , action]) => action).map(([Icon, label, action]) =>
        <button key={label} type="button" onClick={() => { close(); action(); }}>
          <Icon size={17} aria-hidden="true" />{label}
        </button>)}
    </div>
  </div>;
}

export function SiteLogo({ onHome, className = '' }) {
  return <a className={'site-logo ' + className} href="/" aria-label="Linea home" onClick={event => {
    if (!onHome || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || event.button) return;
    event.preventDefault();
    onHome();
  }}>
    <img src="/favicon.svg" alt="" width="32" height="32" /><strong>linea<span>.</span></strong>
  </a>;
}

export function ThemeButton({ dark, toggle }) {
  const mode = dark ? 'Switch to light mode' : 'Switch to dark mode';
  const IconMode = dark ? Sun : Moon;
  return <button type="button" className="site-mode" onClick={toggle} aria-label={mode} title={mode}>
    <IconMode size={21} strokeWidth={1.8} aria-hidden="true" />
  </button>;
}

// Learn and Insights run without the analysis workspace.
export function StandaloneHeader(props) {
  const root = document.documentElement;
  const [dark, setDark] = useState(() => root.dataset.theme === 'dark');
  const apply = useCallback(value => {
    root.dataset.theme = value ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--canvas').trim());
    setDark(value);
  }, [root]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => { if (root.dataset.appearance === 'system') apply(media.matches); };
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [apply, root]);
  return <SiteHeader {...props} dark={dark} toggle={() => {
    root.dataset.appearance = dark ? 'light' : 'dark';
    try { localStorage.setItem('linea.appearance', root.dataset.appearance); } catch { /* Session only. */ }
    apply(!dark);
  }} />;
}

export default function SiteHeader({ path = '/', go, onPractice, onHome, tools, dark, toggle, children, label = 'Main navigation' }) {
  return <header className="site-header">
    <div className="site-row">
      <SiteLogo onHome={onHome} />
      <nav aria-label={label} className="site-links">
        {children || sections.map(([label, href, Icon]) => <a key={href} href={href}
          aria-current={path === href ? 'page' : path.startsWith(href + '/') ? 'location' : undefined}
          onClick={event => {
            if (!go || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button) return;
            event.preventDefault();
            go(href);
          }}><Icon size={17} aria-hidden="true" />{label}</a>)}
        {onPractice
          ? <button type="button" onClick={onPractice}><Target size={17} aria-hidden="true" />Practice</button>
          : <a href="/?practice=1" aria-label="Practice" title="Practice"><Target size={17} aria-hidden="true" />Practice</a>}
      </nav>
      <div className="site-utilities">
        {tools && <Tools {...tools} />}
        <ThemeButton dark={dark} toggle={toggle} />
      </div>
    </div>
  </header>;
}
