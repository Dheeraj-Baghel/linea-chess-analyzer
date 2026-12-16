import { useEffect, useRef, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { normalizeUsername } from './chesscom.js';
import Report from './CareerReport.jsx';
import { useSmoothWheelScroll } from './useSmoothWheelScroll.js';
import { ReportSkeleton } from './LoadingSkeleton.jsx';
import detective from './assets/chess-detective.webp';
import detectiveSmall from './assets/chess-detective-small.webp';
import './career.css';
import './careerStudio.css';

const reportPreview = [
  ['Opening repertoire', 'The lines you keep coming back to.'],
  ['Playing rhythm', 'Where your time goes, move by move.'],
  ['Results over time', 'Winning streaks and shifts in form.'],
];

function Appearance() {
  const root = document.documentElement;
  const [dark, setDark] = useState(() => root.dataset.theme === 'dark');
  function apply(next) {
    const root = document.documentElement;
    root.dataset.theme = next ? 'dark' : 'light';
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--canvas').trim());
    setDark(next);
  }
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      if (document.documentElement.dataset.appearance === 'system') apply(media.matches);
    };
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return (
    <button
      type="button"
      className="career-theme"
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => {
        root.dataset.appearance = dark ? 'light' : 'dark';
        try {
          localStorage.setItem('linea.appearance', root.dataset.appearance);
        } catch {
          /* Session only */
        }
        apply(!dark);
      }}
    >
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
function lastView() {
  try {
    const view = JSON.parse(sessionStorage.getItem('linea-insights-view'));
    if (view && normalizeUsername(view.name) && Array.isArray(view.formats) &&
        Array.isArray(view.range) && view.range.length === 2 && view.range.every(v => typeof v === 'string') &&
        ['All time', '7 days', '30 days', '90 days', 'This year', 'Last year', 'Custom'].includes(view.preset)) return view;
  } catch { /* Session storage is optional. */ }
}

function archiveMessage(message) {
  return message.replace(/ or import (?:a downloaded|its|the) PGN/i, '').replace('Check the username or month.', 'Check the username.');
}

export default function Career() {
  const worker = useRef(null);
  const dashboard = useRef(null);
  const [user, setUser] = useState('');
  const [report, setReport] = useState(null);
  const [state, set] = useState({});
  const [resume] = useState(lastView);
  const [blocked, block] = useState(false);
  const displayed = report || state.preview;
  const name = displayed?.name || state.name;
  const showEntry = !report && !state.busy;
  useSmoothWheelScroll(dashboard, Boolean(report));
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!state.retryAt) return;
    const timer = setTimeout(() => block(false), Math.max(0, state.retryAt - Date.now()));
    return () => clearTimeout(timer);
  }, [state.retryAt]);

  function load(input, previous, view) {
    if (blocked || state.busy) return;
    const name = input.trim().replace(/^@/, '');
    try { normalizeUsername(input); }
    catch (error) { set({ error: error.message }); return; }
    setUser(name);
    set({ busy: true, name });
    const rows = new Map(previous?.rows.map(row => [row.url, row]));
    let w;
    function fail(error, retryAt) {
      w?.terminate();
      worker.current = null;
      block(Boolean(retryAt));
      set({ name, error: archiveMessage(error), retryAt, retry: () => load(name, previous, view) });
    }
    try {
      w = new Worker(new URL('./careerWorker.js', import.meta.url), { type: 'module' });
    } catch {
      fail('Could not start the import. Please try again.');
      return;
    }
    worker.current = w;
    w.onmessage = ({ data }) => {
      if (worker.current !== w) return;
      if (data.error) { fail(data.error, data.retryAt); return; }
      for (const row of data.rows || []) rows.set(row.url, row);
      if (!data.finished) {
        // Keep a completed dashboard mounted while fetching another player.
        // On the first import, show provisional totals as months arrive.
        const preview = !report && rows.size ? { name, rows: [...rows.values()], view } : null;
        set({ busy: true, name, done: data.done, total: data.total, reused: data.reused, preview });
        return;
      }
      w.terminate();
      worker.current = null;
      const incomplete = data.done < data.total;
      if (!rows.size || (previous && data.done === previous.done && incomplete)) {
        if (incomplete) {
          const details = data.missing.find(m => /rate limiting/.test(m.reason)) || data.missing[0];
          fail('Archive download failed. ' + details.reason, data.retryAt);
        } else set({ error: 'No eligible public games found for ' + name + '.' });
        return;
      }
      block(Boolean(data.retryAt));
      set({ retryAt: data.retryAt });
      setReport({ ...data, name, rows: [...rows.values()], view, skipped: data.skipped + (previous?.skipped || 0) });
    };
    w.onerror = () => {
      if (worker.current === w) fail('Import interrupted. Retry to resume from saved months.');
    };
    w.postMessage({ name, loaded: previous?.loaded });
  }
  const status = (
    <div role="status" className="archive-status">
      {state.busy && <>
        <progress max={state.total || 1} value={state.done} />
        <span>Loading {state.name} · {state.total ? state.done + ' of ' + state.total + ' months loaded · ' + state.reused + ' cached' : 'Finding public archives…'}</span>
      </>}
      {state.error && <span>{state.error} {report && 'Still showing ' + report.name + '’s report.'}</span>}
      {blocked && <span>Chess.com paused requests. Retry after {new Date(state.retryAt).toLocaleTimeString()}.</span>}
      {state.retry && !blocked && <button className="button secondary" onClick={state.retry}>Retry import</button>}
      {showEntry && resume && !blocked && <button className="button secondary" onClick={() => load(resume.name, null, resume)}>Resume last report in this tab</button>}
    </div>
  );
  return (
    <main ref={dashboard} className={showEntry ? 'life' : 'life studio'}>
      <nav className="career-top" aria-label="Insights controls">
        <a href="/" className="life-brand">
          linea<span>.</span> <small>← Home</small>
        </a>
        <Appearance />
      </nav>
      <header className={showEntry ? 'career-entry' : undefined}>
        <div className="career-heading-copy">
          <b>CHESS.COM / CAREER INSIGHTS</b>
          <h1>{showEntry ? <>Your life <em>in chess.</em></> : name + '’s chess life'}</h1>
          {showEntry && (
            <>
              <p className="career-entry-lede">Every game leaves a clue. Trace the patterns in your openings, your clock, and your results.</p>
              <label className="career-field-label" htmlFor="career-username">Chess.com username</label>
            </>
          )}
          <form className="career-lookup" onSubmit={e => { e.preventDefault(); load(user); }}>
            <input
              id="career-username"
              required
              maxLength={31}
              disabled={state.busy}
              aria-label="Chess.com username"
              placeholder={report ? 'Chess.com username' : 'e.g. yourname'}
              value={user}
              onChange={(e) => setUser(e.target.value)}
            />
            {state.busy ? (
              <button
                key="stop"
                type="button"
                className="button secondary"
                onClick={() => {
                  worker.current.terminate();
                  worker.current = null;
                  set({ error: 'Import cancelled.' });
                }}
              >
                Cancel
              </button>
            ) : (
              <button key="go" disabled={blocked} className="button primary">
                {report ? 'Load player' : 'Analyze my chess life'} <span aria-hidden="true">↗</span>
              </button>
            )}
          </form>
          {showEntry && status}
        </div>
        {showEntry && (
          <figure className="career-entry-art">
            <img
              className="career-entry-illustration"
              src={detective}
              srcSet={`${detectiveSmall} 820w, ${detective} 1640w`}
              sizes="(min-width: 821px) min(51vw, 740px), min(92vw, 620px)"
              width={1640}
              height={1246}
              alt=""
              decoding="async"
            />
          </figure>
        )}
      </header>
      {!showEntry && status}
      {report && <div className="archive-status" data-partial={report.done < report.total}>
        <strong>{report.done < report.total ? 'Partial report' : 'Archive coverage'} · {report.done} of {report.total} months loaded</strong>
        {report.skipped > 0 && <span>{report.skipped} games skipped</span>}
        {report.done < report.total && <>
          <span>Totals and trends exclude {report.total - report.done} missing {report.total - report.done === 1 ? 'month' : 'months'}.</span>
          <details><summary>Archive details</summary>
            {report.missing.map(m => <p key={m.month}>{m.month} · {archiveMessage(m.reason)}</p>)}
            {report.retryAt && <p>Import stopped before any remaining months were requested.</p>}
          </details>
          {!state.retry && <button className="button secondary" disabled={state.busy || blocked} onClick={() => load(report.name, report)}>Retry missing months</button>}
        </>}
      </div>}
      {showEntry && (
        <div className="career-preview">
          <h2>Inside your report</h2>
          <ul>
            {reportPreview.map(([title, description], index) => (
              <li key={title}>
                <span className="career-preview-number" aria-hidden="true">0{index + 1}</span>
                <div><b>{title}</b><p>{description}</p></div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {state.busy && !displayed && <ReportSkeleton />}
      {displayed && <Report key={displayed.name} name={displayed.name} all={displayed.rows} stats={displayed.stats}
        view={displayed.view} busy={!report} partial={!report || report.done < report.total} />}
      <footer>Linea is independent and is not affiliated with Chess.com.</footer>
    </main>
  );
}
