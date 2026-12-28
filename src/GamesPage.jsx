import { useMemo, useState } from 'react';
import { ArrowUpRight, Clock3, Zap, Flame, RefreshCw, Users, Layers, Sparkles } from 'lucide-react';
import { SUPPORTED_FORMATS } from './gameBrowser';
import { parseGame } from './chess';
import { useOpening } from './useOpening';
import { HistorySkeleton } from './LoadingSkeleton.jsx';
import './history.css';

const icons = { all: Layers, rapid: Clock3, blitz: Zap, bullet: Flame };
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
  const date = row.date && new Date(row.date);
  return <div className={'game-browser-row history-line' + (checked ? ' marked' : '')}>
    <label className="game-check"><input type="checkbox" aria-label={`Select game against ${player.name}, ${row.id}`} checked={checked} onChange={onSelect} /></label>
    <div className="rival">
      <img title={'You played ' + color} alt={'You played ' + color} src={'/pieces/cburnett/' + row.color + 'p.svg'} />
      <div><strong>{player.name}</strong><small>{player.rating ?? 'Rating unavailable'}</small></div>
    </div>
    <div className="opening-cell" title={opening.sourceLabel}>
      {opening.eco && <code>{opening.eco}</code>}
      <div>{family}{variation && <small>{variation}</small>}</div>
    </div>
    <span className={'verdict ' + outcome}>{outcome}</span>
    <div className="pace"><Icon size={16} /><div>{clock(row.timeControl)}<small>{row.format}</small></div></div>
    <div className="played">{date ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) : '—'}</div>
    <button className="open-game" aria-label={'Open game against ' + player.name} onClick={() => onOpen(row)}>Open game <ArrowUpRight size={16} /></button>
  </div>;
}

export default function GamesPage({ state, browser, onOpen, onImport, onAnalyze, onReports }) {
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
  return <main className="product-page games-page">
    <header className="history-title">
      <div><span><img src={'/icons/sources/' + state.provider + '.png'} alt="" />{provider} · Game history</span>
        <h1>{state.username ? state.username + '’s games' : 'Bring your games.'}</h1></div>
      <button onClick={onImport} aria-label="Import another account" title="Import another account"><Users size={16}/><span>Import another account</span></button>
    </header>
    {count > 0 && <section className="record" aria-label="Results for displayed games">
      <div><strong>{count}</strong>{count === 1 ? 'Game' : 'Games'}</div>
      <div className="record-track">
        <div>{outcomes.map((label,i) => <span key={label} className={label}>{totals[i]} {totals[i] === 1 ? label.toLowerCase() : ['wins','draws','losses'][i]}</span>)}</div>
        <div className="segments">{state.rows.map(row => <i key={row.key} className={result(row)} title={result(row)} />)}</div>
      </div>
      <div><strong>{Math.round(totals[0] / count * 100)}%</strong>Win rate</div>
    </section>}
    <div className="history-tools">
      <div className="format-tabs" aria-label="Game formats">{['all', ...SUPPORTED_FORMATS].map(format => {
        const Icon = icons[format];
        return <button key={format} className={format === state.filter ? 'selected' : ''} aria-pressed={format === state.filter} onClick={() => browser.filter(format)}><Icon size={15}/>{format[0].toUpperCase() + format.slice(1)}</button>;
      })}</div>
      <button className="refresh-games" title={state.fetchedAt ? 'Last updated ' + new Date(state.fetchedAt).toLocaleString() : 'Refresh history'} aria-label="Refresh history" disabled={state.busy || !state.username} onClick={() => browser.refresh()}><RefreshCw size={17}/></button>
      <button className="text-button" onClick={onReports}>Recent player reports</button>
      <button className="button primary" disabled={state.busy || launching || !count} onClick={analyze}>
        <Sparkles size={16} />{launching ? 'Preparing…' : selected ? `Analyze selected (${selected})` : count > 10 ? 'Analyze latest 10' : `Analyze all (${count})`}
      </button>
    </div>
    <div role="status" className="browser-status">{state.busy || !/^\d+ eligible games loaded\.$/.test(state.notice) ? state.notice : ''}</div>
    {(state.error || error) && <p className="inline-error" role="alert">{state.error || error}</p>}
    <section className="history-list" aria-label="Eligible completed games" aria-busy={state.busy && !count}>
      <div className="history-line history-labels"><span aria-label="Select">#</span><span>Opponent</span><span>Opening</span><span>Result</span><span>Time control</span><span>Date ↓</span><span/></div>
      {state.rows.map(row => <HistoryRow key={row.key} row={row} checked={state.selected.includes(row.key)} onSelect={() => browser.select(row.key)} onOpen={onOpen} />)}
      {!count && !state.busy && <div className="product-empty"><h2>No matching games.</h2><p>Try another format or import a different account.</p></div>}
      {!count && state.busy && <HistorySkeleton />}
    </section>
    <div className="browser-footer">{state.busy ? <button className="button secondary" onClick={() => browser.cancel()}>Cancel request</button> : state.hasMore && state.rows.length < state.limit ? <button className="button secondary" onClick={() => browser.continue()}>Continue search</button> : state.hasMore && state.rows.length < 30 ? <button className="button secondary" onClick={() => browser.more()}>Load more · up to 30</button> : <span>{state.rows.length >= 30 ? '30-game browsing limit reached.' : 'End of the available sample.'}</span>}</div>
    <p className="subtle-note">Public games · Selections stay in this browser. {selected} of 10 games selected.</p>
  </main>;
}
