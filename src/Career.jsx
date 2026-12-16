import { useEffect, useRef, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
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
export default function Career() {
  const worker = useRef(null);
  const dashboard = useRef(null);
  const [user, setUser] = useState(''),
    [name, setName] = useState(''),
    [rows, setRows] = useState([]),
    [state, set] = useState({});
  const showEntry = !rows.length && !state.busy;
  useSmoothWheelScroll(dashboard, rows.length > 0);
  useEffect(() => () => worker.current?.terminate(), []);
  function start(e) {
    e.preventDefault();
    worker.current?.terminate();
    const w = new Worker(new URL('./careerWorker.js', import.meta.url), { type: 'module' });
    worker.current = w;
    setRows([]);
    setName(user.trim());
    set({ busy: true });
    w.onmessage = ({ data }) => {
      if (worker.current !== w) return;
      if (data.rows?.length) setRows((old) => old.concat(data.rows));
      set({ ...data, busy: !data.finished });
      if (data.finished) w.terminate();
    };
    w.onerror = () => {
      set({ error: 'Import interrupted. Retry to resume from saved months.' });
      w.terminate();
    };
    w.postMessage(user);
  }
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
          <form className="career-lookup" onSubmit={start}>
            <input
              id="career-username"
              required
              maxLength={31}
              disabled={state.busy}
              aria-label="Chess.com username"
              placeholder={rows.length ? 'Chess.com username' : 'e.g. yourname'}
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
                  set({ ...state, busy: false, error: 'Stopped. Results are partial.' });
                }}
              >
                Cancel
              </button>
            ) : (
              <button key="go" className="button primary">
                {rows.length ? 'Load player ↗' : 'Analyze my chess life ↗'}
              </button>
            )}
          </form>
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
      <div role="status">
        {state.busy && <progress max={state.total || 1} value={state.done} />}
        {state.busy && !!state.total && (
          <p>
            Importing · {state.done} of {state.total} months processed · {state.reused} cached · {state.skipped} games
            skipped
          </p>
        )}
        {state.error || (state.busy && !state.total ? 'Finding public archives…' : null)}
        {state.finished && !rows.length && !state.error && 'No eligible public games found.'}
      </div>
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
      {state.busy && !rows.length && <ReportSkeleton />}
      {!!rows.length && (
        <Report
          busy={state.busy}
          all={rows}
          name={name}
          stats={state.stats}
          partial={state.busy || state.error || state.missing?.length > 0}
        />
      )}
      <footer>Linea is independent and is not affiliated with Chess.com.</footer>
    </main>
  );
}
