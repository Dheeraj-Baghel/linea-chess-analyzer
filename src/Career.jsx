import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Sun, Moon, UsersRound } from 'lucide-react';
import { normalizeUsername } from './chesscom.js';
import { isCompleteReport, saveCompleteReport } from './careerCache.js';
import { activeArchiveCooldown, archiveCooldownKey, readArchiveCooldown, rememberArchiveCooldown } from './careerRetry.js';
import { CareerDialog } from './CareerControls.jsx';
import { useSmoothWheelScroll } from './useSmoothWheelScroll.js';
import { ReportSkeleton } from './LoadingSkeleton.jsx';
import detective from './assets/chess-detective.webp';
import detectiveSmall from './assets/chess-detective-small.webp';
import './career.css';
import './careerStudio.css';
import './careerHeader.css';

// Fetch the report (including the chart suite) only once there are rows to show.
const Report = lazy(() => import('./CareerReport.jsx'));

const reportPreview = [
  ['Your rating', 'See how your rating changed in each format.'],
  ['Your results', 'Explore wins, losses and personal records.'],
  ['Your openings', 'Find the lines you keep coming back to.'],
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
    if (view && normalizeUsername(view.name) && Array.isArray(view.formats) && view.formats.every(mode => typeof mode === 'string' && mode.length) &&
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
  const [cooldown, setCooldown] = useState(readArchiveCooldown);
  const blocked = cooldown > 0;
  const [changing, changePlayer] = useState(false);
  const [invalid, setInvalid] = useState('');
  const displayed = report || state.preview;
  const showEntry = !report && !state.busy;
  const pending = state.pending || (report && !isCompleteReport(report) ? report : null);
  const keepingComplete = isCompleteReport(report) && (report.restored ||
    (report.name === state.name && (state.busy || state.pending || state.error)));
  const waiting = pending && !state.busy;
  useSmoothWheelScroll(dashboard, Boolean(report));
  useEffect(() => () => {
    worker.current?.terminate();
    worker.current = null;
  }, []);
  const pause = useCallback(value => {
    const until = rememberArchiveCooldown(value);
    if (until) setCooldown(previous => Math.max(previous, until));
  }, []);
  useEffect(() => {
    if (!cooldown) return;
    let timer;
    const expire = () => {
      const remaining = cooldown - Date.now();
      if (remaining <= 0) setCooldown(readArchiveCooldown());
      else timer = setTimeout(expire, Math.min(remaining, 2147000000));
    };
    expire();
    return () => clearTimeout(timer);
  }, [cooldown]);
  useEffect(() => {
    const sync = event => {
      if (event.key === archiveCooldownKey) {
        const until = readArchiveCooldown();
        setCooldown(previous => Math.max(activeArchiveCooldown(previous), until));
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function load(input, previous, view, options = {}) {
    const retryAt = Math.max(activeArchiveCooldown(cooldown), readArchiveCooldown());
    if (worker.current || (retryAt && !options.allowSaved)) return;
    let username;
    try { username = normalizeUsername(input); }
    catch (error) { set({ error: error.message }); return; }
    const samePlayer = report && normalizeUsername(report.name) === username;
    const name = samePlayer ? report.name : input.trim().replace(/^@/, '');
    const forceCurrent = options.forceCurrent ?? previous?.forceCurrent ?? false;
    let visibleName = report?.name;
    let saved = samePlayer && isCompleteReport(report) ? report : null;
    setUser(name);
    set({ busy: true, name, pending: previous });
    const rows = new Map(previous?.rows.map(row => [row.url, row]));
    let w;
    function finish(until) {
      w?.terminate();
      worker.current = null;
      if (until) pause(until);
    }
    function display(next) {
      if (visibleName && visibleName !== name) {
        history.replaceState(null, '', location.pathname + location.search);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      visibleName = name;
      setReport(next);
    }
    function fail(error, until, attempt = previous) {
      finish(until);
      set({ name, error: archiveMessage(error), pending: attempt?.rows.length ? attempt : null,
        retry: { name, attempt, view, forceCurrent } });
    }
    try {
      w = new Worker(new URL('./careerWorker.js', import.meta.url), { type: 'module' });
    } catch {
      fail('Could not start the import. Please try again.');
      return;
    }
    worker.current = w;
    w.onmessage = async ({ data }) => {
      if (worker.current !== w) return;
      if (data.saved) {
        saved = { ...data.saved, name, view, restored: true };
        display(saved);
        return;
      }
      if (data.error) { fail(data.error, data.retryAt); return; }
      for (const row of data.rows || []) rows.set(row.url, row);
      if (!data.finished) {
        // Keep a completed dashboard mounted while fetching another player.
        // On the first import, show provisional totals as months arrive.
        const preview = !visibleName && rows.size ? { name, rows: [...rows.values()], view } : null;
        set({ busy: true, name, done: data.done, total: data.total, reused: data.reused, preview,
          pending: previous, retrying: data.retrying });
        return;
      }
      const incomplete = data.done < data.total;
      const next = { ...data, name, rows: [...rows.values()], view, forceCurrent,
        skipped: data.skipped + (previous?.skipped || 0) };
      if (incomplete && saved) {
        finish(data.retryAt);
        set({ name, pending: next });
        return;
      }
      if (!rows.size) {
        if (incomplete) fail('Archive download failed. ' + (data.missing[0]?.reason || 'Try the missing months again.'), data.retryAt, next);
        else {
          finish(data.retryAt);
          set({ name, error: 'No eligible public games found for ' + name + '.' });
        }
        return;
      }
      if (!incomplete) {
        if (data.retryAt) pause(data.retryAt);
        next.savedAt = Date.now();
        await saveCompleteReport(username, next);
        if (worker.current !== w) return;
      }
      finish(data.retryAt);
      set({ name });
      display(next);
    };
    w.onerror = () => {
      if (worker.current === w) fail('Import interrupted. Retry to resume from saved months.');
    };
    w.postMessage({ name, loaded: previous?.loaded,
      known: [...(previous?.expected || []), ...(saved?.loaded || [])],
      wantSaved: !saved, forceCurrent, retryAt });
  }
  const lookup = (
    <form className="career-lookup" onSubmit={event => {
      event.preventDefault();
      if (changing) {
        // The report behind a modal is inert: explain the problem where the user is.
        try { normalizeUsername(user); }
        catch (error) { setInvalid(error.message); return; }
      }
      if (report) window.scrollTo({ top: 0, behavior: 'instant' });
      changePlayer(false);
      load(user);
    }}>
      <input id="career-username" required maxLength={31} data-initial-focus="true"
        aria-label="Chess.com username" placeholder={report ? 'Chess.com username' : 'e.g. yourname'}
        aria-invalid={changing && invalid ? 'true' : undefined} aria-describedby={changing && invalid ? 'career-username-error' : undefined}
        value={user} onChange={event => { setUser(event.target.value); setInvalid(''); }} />
      <button disabled={blocked} className="button primary">
        {report ? 'Load player' : 'Analyze my chess life'} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
  const status = (
    <div role="status" className="archive-status">
      {state.busy && <>
        <progress aria-label="Archive months loaded" max={state.total || 1} value={state.done} />
        <span>{keepingComplete ? 'Refreshing' : 'Loading'} {state.name} · {state.total ? state.done + ' of ' + state.total + ' months loaded · ' + state.reused + ' cached' : 'Finding public archives…'}</span>
        {state.retrying && <span>Retrying {state.retrying.label} automatically ({state.retrying.attempt} of 2)…</span>}
        <button className="button secondary" onClick={() => {
          worker.current?.terminate();
          worker.current = null;
          set({ name: state.name, pending: state.pending, error: 'Import cancelled.' });
        }}>Cancel</button>
      </>}
      {keepingComplete && <span>Showing the last complete report from <time dateTime={new Date(report.savedAt).toISOString()}>{new Date(report.savedAt).toLocaleString()}</time>.</span>}
      {state.error && <span>{state.error} {report && 'Still showing ' + report.name + '’s report.'}</span>}
      {blocked && <span>Chess.com paused requests. Retry after <time dateTime={new Date(cooldown).toISOString()}>{new Date(cooldown).toLocaleString()}</time>.</span>}
      {state.retry && !blocked && !(waiting && pending.name === state.retry.name) && <button className="button secondary" onClick={() => {
        const { name, attempt, view, forceCurrent } = state.retry;
        load(name, attempt, view, { forceCurrent });
      }}>Retry import</button>}
      {showEntry && resume && <button className="button secondary" onClick={() => load(resume.name, null, resume, { allowSaved: true })}>Resume last report in this tab</button>}
    </div>
  );
  return (
    <main ref={dashboard} className={showEntry ? 'life' : 'life studio'}>
      <nav className="career-top" aria-label="Insights controls">
        <a href="/" className="life-brand" aria-label="Linea Home">
          linea<span>.</span> <small><ArrowLeft size={15} aria-hidden="true" /> Home</small>
        </a>
        {report && <button className="change-player" disabled={state.busy || blocked} onClick={() => {
          setUser('');
          setInvalid('');
          changePlayer(true);
        }}><UsersRound size={16} aria-hidden="true" /> Change player</button>}
        <Appearance />
      </nav>
      {changing && <CareerDialog title="Change player" close={() => changePlayer(false)}>
        <label className="career-field-label" htmlFor="career-username">Chess.com username</label>
        {lookup}
        {invalid && <p id="career-username-error" className="career-field-error" role="alert">{invalid}</p>}
      </CareerDialog>}
      {showEntry && <header className="career-entry">
        <div className="career-heading-copy">
          <b>CHESS.COM / CAREER INSIGHTS</b>
          <h1>Your life <em>in chess.</em></h1>
          <p className="career-entry-lede">Every game leaves a clue. Trace the patterns in your openings, your clock, and your results.</p>
          <label className="career-field-label" htmlFor="career-username">Chess.com username</label>
          {lookup}
          {status}
        </div>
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
      </header>}
      {!showEntry && status}
      {waiting && <div className="archive-status" data-partial="true">
        <strong>{keepingComplete ? 'Refresh incomplete' : 'Partial report'} · {pending.done} of {pending.total} months loaded</strong>
        {pending.skipped > 0 && <span>{pending.skipped} games skipped</span>}
        {keepingComplete ? <span>The saved dashboard won’t be replaced until the refresh is complete.</span>
          : <span>Totals and trends exclude {pending.total - pending.done} missing {pending.total - pending.done === 1 ? 'month' : 'months'}.</span>}
        <details><summary>Archive details</summary>
          {pending.missing.map(m => <p key={m.month}>{m.month} · {archiveMessage(m.reason)}</p>)}
        </details>
        <button className="button secondary" disabled={blocked} onClick={() => load(pending.name, pending, pending.view)}>Retry missing months</button>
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
      {displayed && <Suspense fallback={<ReportSkeleton />}>
        <Report key={displayed.name} report={displayed} busy={!report} avatarReady={!state.busy && !blocked} onCooldown={pause}
          onRefresh={isCompleteReport(report) && !waiting ? () => load(report.name, null, report.view, { forceCurrent: true }) : undefined}
          refreshDisabled={state.busy || blocked} />
      </Suspense>}
      <footer>Linea is independent and is not affiliated with Chess.com.</footer>
    </main>
  );
}
