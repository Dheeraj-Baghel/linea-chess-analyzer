import React from 'react';
import { createRoot } from 'react-dom/client';
// Kept first, in the order the review shell used to contribute them, so splitting
// the shell into its own chunk does not change the cascade.
import './history.css';
import './loading.css';
import './styles.css';
import './review.css';
import './product.css';
import './appearance.css';
import './responsive.css';
import './accessibility.css';
import { registerOfflineReview } from './offline';
import { InsightsEntryLoading } from './LoadingSkeleton.jsx';

// A trailing slash (/insights/, /sample/) is the same page. Normalize it before
// routing and keep the query and hash, so shared and typed links both work.
if (location.pathname.length > 1 && location.pathname.endsWith('/')) {
  history.replaceState(history.state, '', location.pathname.replace(/\/+$/, '') + location.search + location.hash);
}
// A separate project: no dependencies on or changes to the existing chess app.
// DEV-ONLY: /demo-record renders deterministic homepage clip views (tree-shaken from production).
if (import.meta.env.DEV && location.pathname === '/demo-record') {
  Promise.all([import('./DemoRecorder'), import('./demo-recorder.css')]).then(([{ default: DemoRecorder }]) => createRoot(document.getElementById('root')).render(<DemoRecorder />));
} else if (location.pathname === '/insights') {
  const Career = React.lazy(() => import('./Career.jsx'));
  createRoot(document.getElementById('root')).render(<React.Suspense fallback={<InsightsEntryLoading />}><Career /></React.Suspense>);
} else if (location.pathname === '/learn' || location.pathname.startsWith('/learn/')) {
  // Phase 2A: Learn is its own chunk; the review shell and the engine are not loaded for it.
  if (location.pathname === '/learn') history.replaceState(history.state, '', '/learn/gambits' + location.search + location.hash);
  const Learn = React.lazy(() => import('./learn/Learn.jsx'));
  createRoot(document.getElementById('root')).render(<React.Suspense fallback={null}><Learn /></React.Suspense>);
} else {
  // Phase 1F: the review shell is its own chunk, so /insights no longer downloads
  // and parses it. The request starts here, before React renders anything.
  const shell = import('./App');
  const App = React.lazy(() => shell);
  createRoot(document.getElementById('root')).render(<React.Suspense fallback={null}><App /></React.Suspense>);
  // Offline preparation (which caches the engine) waits until the page has
  // loaded and the browser is idle, so it never competes with the first screen.
  const prepare = () => (window.requestIdleCallback ? window.requestIdleCallback(registerOfflineReview, { timeout: 4000 }) : setTimeout(registerOfflineReview, 1200));
  if (document.readyState === 'complete') prepare(); else window.addEventListener('load', prepare, { once: true });
}
