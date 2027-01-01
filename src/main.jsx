import React from 'react';
import { createRoot } from 'react-dom/client';
// Kept first, in the order the board shell used to contribute them, so splitting
// the shell into its own chunk does not change the cascade.
import './history.css';
import './loading.css';
import './styles.css';
import './imports.css';
import './product.css';
import './appearance.css';
import './responsive.css';
import './accessibility.css';
import { registerOfflineAssets } from './offline';
import { InsightsEntryLoading } from './LoadingSkeleton.jsx';

// Normalize old bookmarks once, before choosing an app shell. Keep search and hash.
const url = new URL(location.href);
url.pathname = url.pathname.replace(/\/+$/, '')
  .replace(/^\/index\.html$/, '/')
  .replace(/^\/learn$/, '/gambits')
  .replace(/^\/learn\/words(?=\/|$)/, '/glossary')
  .replace(/^\/learn\/(openings|gambits|glossary)(?=\/|$)/, '/$1');
if (url.pathname === '/' && url.searchParams.get('practice') === '1') {
  url.pathname = '/practice';
  url.searchParams.delete('practice');
}
if (url.href !== location.href) history.replaceState(history.state, '', url);
if (import.meta.env.DEV && location.pathname === '/demo-record' && new URLSearchParams(location.search).get('clip') === 'opening') {
  Promise.all([import('./DemoRecorder'), import('./demo-recorder.css')]).then(([{ default: DemoRecorder }]) => createRoot(document.getElementById('root')).render(<DemoRecorder />));
} else if (location.pathname === '/insights') {
  const Career = React.lazy(() => import('./Career.jsx'));
  createRoot(document.getElementById('root')).render(<React.Suspense fallback={<InsightsEntryLoading />}><Career /></React.Suspense>);
} else if (/^\/(glossary|openings|gambits)(\/|$)/.test(location.pathname)) {
  // Phase 2A: Learn is its own chunk; the board shell and the engine are not loaded for it.
  const Learn = React.lazy(() => import('./learn/Learn.jsx'));
  createRoot(document.getElementById('root')).render(<React.Suspense fallback={null}><Learn /></React.Suspense>);
} else {
  // Phase 1F: the board shell is its own chunk, so /insights no longer downloads
  // and parses it. The request starts here, before React renders anything.
  const shell = import('./App');
  // Start parsing the renderer in parallel with the board workspace.
  if (document.getElementById('linea-hero-preload')) import('./HeroChessScene').catch(() => {});
  const App = React.lazy(() => shell);
  createRoot(document.getElementById('root')).render(<React.Suspense fallback={null}><App /></React.Suspense>);
  if (import.meta.env.PROD) {
    const prepare = () => window.requestIdleCallback
      ? window.requestIdleCallback(registerOfflineAssets, { timeout: 4000 })
      : setTimeout(registerOfflineAssets, 1200);
    const afterLoad = () => {
      if (document.readyState === 'complete') prepare();
      else window.addEventListener('load', prepare, { once: true });
    };
    if (location.pathname !== '/' || matchMedia('(prefers-reduced-motion: reduce)').matches) afterLoad();
    else {
      // Keep the entire board rise and piece drop free of offline downloads.
      const events = new AbortController();
      const release = () => {
        if (events.signal.aborted) return;
        events.abort();
        clearTimeout(deadline);
        afterLoad();
      };
      const deadline = setTimeout(release, 45000);
      window.addEventListener('linea-hero-skipped', release, { signal: events.signal });
      window.addEventListener('linea-entrance-complete', () => {
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(release, 250)));
      }, { once: true, signal: events.signal });
    }
  }
}
