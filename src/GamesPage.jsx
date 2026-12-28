import { useEffect, useMemo, useState } from 'react';
import { ChartNoAxesColumn, Clock3, Ellipsis, ListFilter, Search, Sparkles, Timer, Zap } from 'lucide-react';
import { MAX_ANALYSIS_GAMES, MAX_BROWSE_GAMES } from './gameBrowser';
import { getPublicAvatar } from './chesscom';
import { parseGame } from './chess';
import { useOpening } from './useOpening';
import { HistorySkeleton } from './LoadingSkeleton.jsx';
import './history.css';

function Bullet() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M4 15 14 5Q17 2 21 3Q22 7 19 10L9 20ZM2 17l5 5M9 10l5 5"/>
  </svg>;
}
const icons = { blitz: Zap, rapid: Timer, bullet: Bullet };
function HistoryAvatar({ provider, username, ready }) {
  const [photo, setPhoto] = useState(undefined);
  useEffect(() => {
    // Only query Chess.com after history loads. Lichess profiles have no avatar field.
    if (provider !== 'chesscom' || !username || !ready || photo !== undefined || !navigator.onLine) return;
    const controller = new AbortController();
    getPublicAvatar(username, controller.signal).catch(() => null).then(url => {
      if (!controller.signal.aborted) setPhoto(url);
    });
    return () => controller.abort();
  }, [username, provider, ready, photo]);

  return <img className={'history-avatar' + (photo ? '' : ' provider-mark')} alt=""
    src={photo || '/icons/sources/' + provider + '.png'} decoding="async" referrerPolicy="no-referrer"
    onError={photo ? () => setPhoto(null) : undefined} />;
}

const outcomes = ['Win', 'Draw', 'Loss'];
function result(row) {
  if (row.result === '½–½') return 'Draw';
  if (row.result === '1–0') return row.color === 'w' ? 'Win' : 'Loss';
  if (row.result === '0–1') return row.color === 'b' ? 'Win' : 'Loss';
  return 'Finished';
}
function clock(value) {
  const match = /^(\d+)(?:\+(\d+))?$/.exec(value);
  if (!match) return value;
  const seconds = Number(match[1]);
  const base = seconds % 60 ? seconds + ' sec' : seconds / 60 + ' min';
  return Number(match[2]) ? base + ' + ' + match[2] + 's' : base;
}
function HistoryRow({ row, checked, onSelect, onOpen }) {
  const game = useMemo(() => {
    try { return parseGame(row.pgn); } catch { return { moves: [] }; }
  }, [row.pgn]);
  const opening = useOpening(game);
  const [family, ...details] = opening.name.split(': ');
  const variation = details.join(': ') || opening.variation;
  const player = row.color === 'w' ? row.black : row.white;
  const color = row.color === 'w' ? 'White' : 'Black';
  const Icon = icons[row.format] || Clock3;
  const outcome = result(row);
  const date = row.date ? new Date(row.date) : null;
  const today = date && date.toDateString() === new Date().toDateString();
  const openingInfo = [opening.eco, opening.name, opening.sourceLabel].filter(Boolean).join(' · ');
  return <div className={'game-browser-row history-line' + (checked ? ' marked' : '')}>
    <label className="game-check"><input type="checkbox" aria-label={`Select game against ${player.name}, ${row.id}`} checked={checked} onChange={onSelect} /></label>
    <div className="rival">
      <img className={row.color} title={'You played ' + color} alt={'You played ' + color} src={'/pieces/cburnett/' + row.color + 'p.svg'} />
      <div><strong>{player.name}</strong><small>{player.rating ?? 'Rating unavailable'}</small></div>
    </div>
    <div className="opening-cell" title={openingInfo}>
      {opening.eco && <span className="history-sr">{opening.eco}</span>}
      <div>{family}{variation && <small>{variation}</small>}</div>
    </div>
    <span className={'verdict ' + outcome}>{outcome}</span>
    <div className="history-meta">
      <div className="pace"><Icon size={16} /><div>{clock(row.timeControl)}<small>{row.format}</small></div></div>
      <div className="played" title={date?.toLocaleString()}>{today ? 'Today' : date ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) : '—'}</div>
    </div>
    <button className="open-game" aria-label={'Open game against ' + player.name} title={'Open game review · ' + openingInfo} onClick={() => onOpen(row)}><Search size={21} strokeWidth={1.8} /></button>
  </div>;
}

export default function GamesPage({ state, browser, onOpen, onImport, onAnalyze, onReports, onHelp, onRecent, practiceButton }) {
  const [launching, setLaunching] = useState(false), [error, setError] = useState('');
  const analyze = async () => {
    setLaunching(true); setError('');
    try { await onAnalyze(browser.sample()); }
    catch (reason) { setError(reason.message || 'Could not save the selected games.'); }
    finally { setLaunching(false); }
  };
  const provider = state.provider === 'lichess' ? 'Lichess' : 'Chess.com';
  const count = state.rows.length, selected = state.selected.length;
  const totals = outcomes.map(label => state.rows.filter(row => result(row) === label).length);
  const [oldest, setOldest] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const rows = oldest ? [...state.rows].reverse() : state.rows;
  const batch = rows.slice(0, MAX_ANALYSIS_GAMES);
  const allChecked = batch.length > 0 && batch.every(row => state.selected.includes(row.key));
  function toggleBatch() {
    const next = allChecked ? [] : batch.map(row => row.key);
    for (const key of state.selected) if (!next.includes(key)) browser.select(key);
    for (const key of next) if (!state.selected.includes(key)) browser.select(key);
  }
  const analyzeLabel = launching ? 'Preparing…' : selected ? `Analyze selected ${selected}`
    : count > MAX_ANALYSIS_GAMES ? 'Analyze latest 10' : `Analyze all ${count}`;
  const restored = state.notice?.startsWith('Saved browse state restored.');
  const reports = <button className="history-reports" aria-label="Recent player reports" onClick={onReports}>
    <ChartNoAxesColumn size={18} />Player reports
  </button>;
  return <main className={'product-page games-page' + (selecting ? ' selecting' : '')}>
    <header className="history-title">
      <HistoryAvatar key={state.provider + ':' + state.username} provider={state.provider}
        username={state.username} ready={!state.busy && !state.error && !!state.account} />
      <div className="history-account">
        <h1>{state.username || 'Bring your games.'}</h1>
        <span><img src={'/icons/sources/' + state.provider + '.png'} alt="" />{provider}</span>
      </div>
      <button className="switch-account" onClick={onImport} title="Import another account">Switch account</button>
      <details className="history-menu" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary').focus();
        }
      }}>
        <summary aria-label="More options"><Ellipsis size={24}/></summary>
        <div onClick={event => { event.currentTarget.parentElement.open = false; }}>
          <button className="history-mobile" onClick={onImport}>Switch account</button>
          <button className="refresh-games" title={state.fetchedAt ? 'Last updated ' + new Date(state.fetchedAt).toLocaleString() : 'Refresh history'} disabled={state.busy || !state.username} onClick={() => browser.refresh()}>Refresh history</button>
          {restored && <p>{state.notice}</p>}
          <div className="history-mobile">{practiceButton}
            <a href="/learn/gambits">Learn</a>
            <button onClick={onRecent}>Recent local games</button>
          </div>
          <button onClick={onHelp}>Keyboard shortcuts and help (?)</button>
        </div>
      </details>
    </header>
    {count > 0 && <section className="record" aria-label="Results for displayed games">
      <div className="history-stats">
        <div><strong>{Math.round(totals[0] / count * 100)}%</strong>Win rate</div>
        {outcomes.map((label,i) => <div key={label}><strong>{totals[i]}</strong>
          <span className={label}>{totals[i] === 1 ? label : ['Wins','Draws','Losses'][i]}</span>
        </div>)}
      </div>
      <div className="record-track">
        <div>Last {count} {count === 1 ? 'game' : 'games'}<small>Newest first</small></div>
        <div className="segments">{state.rows.map(row => <i key={row.key} className={result(row)} title={result(row)} />)}</div>
      </div>
    </section>}
    <div className="history-tools">
      <h2>Game history <span>{count}</span></h2>
      {reports}
      <button className="button primary" disabled={state.busy || launching || !count} onClick={analyze}>
        <Sparkles size={17} />{analyzeLabel}
      </button>
    </div>
    <div className="history-filters">
      <div className="format-tabs" aria-label="Game formats">{['all', ...Object.keys(icons)].map(format => {
        const Icon = icons[format];
        return <button key={format} className={format === state.filter ? 'selected' : ''} aria-pressed={format === state.filter} onClick={() => browser.filter(format)}>
          {Icon && <Icon size={16}/>}
          <span>{format === 'all' ? 'All games' : format[0].toUpperCase() + format.slice(1)}</span>
        </button>;
      })}</div>
      <div className="history-order">
        <button onClick={() => setOldest(!oldest)}><ListFilter size={17}/>{oldest ? 'Oldest first' : 'Newest first'}</button>
        {reports}
        <button className="history-mobile" aria-pressed={selecting} onClick={() => setSelecting(!selecting)}>{selecting ? 'Done' : 'Select'}</button>
      </div>
    </div>
    <div role="status" className={restored ? 'history-sr' : 'browser-status'}>{state.busy || !/^\d+ eligible games loaded\.$/.test(state.notice) ? state.notice : ''}</div>
    {(state.error || error) && <p className="inline-error" role="alert">{state.error || error}</p>}
    <section className="history-list" aria-label="Eligible completed games" aria-busy={state.busy && !count}>
      <div className="history-line history-labels">
        <label><input type="checkbox" disabled={!count || state.busy} aria-label={`Select first ${batch.length} games`} checked={allChecked}
          ref={input => { if (input) input.indeterminate = !!selected && !allChecked; }} onChange={toggleBatch}/></label>
        <span>Opponent</span><span>Opening</span><span>Result</span><span>Time control</span><span>Date</span><span>Review</span>
      </div>
      {rows.map(row => <HistoryRow key={row.key} row={row} checked={state.selected.includes(row.key)} onSelect={() => browser.select(row.key)} onOpen={onOpen} />)}
      {!count && !state.busy && <div className="product-empty"><h2>No matching games.</h2><p>Try another format or import a different account.</p></div>}
      {!count && state.busy && <HistorySkeleton />}
    </section>
    <div className="browser-footer">
      <span>Showing {count} {count === 1 ? 'game' : 'games'} from {provider}</span>
      {state.busy ? <button onClick={() => browser.cancel()}>Cancel request</button>
        : state.hasMore && count < state.limit ? <button onClick={() => browser.continue()}>Continue search</button>
        : state.hasMore && count < MAX_BROWSE_GAMES ? <button title="Browse up to 30 games" onClick={() => browser.more()}>Load more games</button>
        : <span>{count >= MAX_BROWSE_GAMES ? '30-game browsing limit reached.' : 'End of the available sample.'}</span>}
    </div>
    <p className={selected ? 'subtle-note' : 'history-sr'}>Public games · Selections stay in this browser. {selected} of 10 games selected.</p>
  </main>;
}
