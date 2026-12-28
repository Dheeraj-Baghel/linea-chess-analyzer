import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BookOpen, Check, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Lightbulb, Pause, Play, RefreshCw, RotateCcw, SkipForward, Sparkles, Star } from 'lucide-react';
import { moveLabel, scoreText } from '../../chess.js';
import { PHASES } from '../grading/phases.js';
import { accuracyText, phaseText, ratingText } from './evaluation.js';
import Comment from './Comment.jsx';
import MoveIcon, { ERRORS, FEEDBACK, moveHeading } from './labels.jsx';
import LinePlayer from './LinePlayer.jsx';
import { gameCoach } from './mascot.js';
import MoveTable from './MoveTable.jsx';
import ReviewChart from './ReviewChart.jsx';
import { ROWS, TRIED_ACTION, triedState } from './screenData.js';
import './review.css';

// Development only, and only after localStorage['linea.facts'] = '1': the facts behind a move. The built
// site has neither the panel nor its worker.
const FactsPanel = import.meta.env.DEV ? lazy(() => import('./FactsPanel.jsx')) : null;
const wantsFacts = () => { try { return Boolean(FactsPanel) && localStorage.getItem('linea.facts') === '1'; } catch { return false; } };

const nameOf = (game, color) => game.headers[color === 'w' ? 'White' : 'Black'] || (color === 'w' ? 'White' : 'Black');
const STAGES = ['deep', 'special', 'threats'];

// Where the review stands, as one button: it starts, pauses and goes on. `onSearch` stops live analysis,
// because only one of them has the engine.
export function ReviewStatus({ review, moves, holding = false, onSearch, archived = false }) {
  const { status, done, pause } = review, start = () => { onSearch(); review.start(); }, startChecks = () => { onSearch(); review.startChecks(); }, stage = STAGES.find(name => review[name].status === 'running'), open = STAGES.some(name => review[name].status !== 'complete');
  if (holding) return <button className="text-button" disabled><Pause size={14} />Waits for your move</button>;
  if (status === 'running') return <button className="text-button review-running" onClick={() => pause()} title="First look at every move"><Pause size={14} />{Math.min(done, moves)}/{moves} · Pause</button>;
  if (status === 'complete' && stage) return <button className="text-button review-running" onClick={() => pause()} title="The labels are there. Important moves are looked at again, deeper."><Pause size={14} />{stage === 'deep' && review.deep.total ? `Checking ${review.deep.done}/${review.deep.total}` : 'Checking'} · Pause</button>;
  if (status === 'complete') return open ? <button className="text-button" onClick={startChecks} title="Look at the important moves again, deeper"><Play size={14} />Finish review</button> : <button className="text-button" disabled><Check size={14} />Reviewed</button>;
  return <button className="text-button" onClick={start} disabled={!moves}><Sparkles size={14} />{status === 'paused' ? 'Resume review' : archived ? 'Fresh review' : 'Review game'}</button>;
}

// A body that overflows must be reachable by keyboard; when everything fits it is no tab stop.
function useScrollFocus() {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current; if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => { if (node.scrollHeight > node.clientHeight + 1) node.tabIndex = 0; else node.removeAttribute('tabindex'); }, observer = new ResizeObserver(update);
    observer.observe(node); for (const child of node.children) observer.observe(child); update(); return () => observer.disconnect();
  }, []);
  return ref;
}
function Rating({ rating }) {
  const { text, range, reason } = ratingText(rating);
  return <span title={reason || undefined}>{text}{range && <small className="ov-range">{range}</small>}{reason && <span className="sr-only"> {reason}</span>}</span>;
}
// The picture for one part of the game, with its accuracy on hover and for the keyboard.
function Phase({ phase, side, summary }) {
  const text = phaseText(summary);
  return <span role="cell"><span className="ov-phase-icon" tabIndex={summary?.label ? 0 : undefined} role="img" aria-label={`${side}, ${phase}: ${summary?.label ? `${FEEDBACK[summary.label].label}, ` : ''}${text}`} data-phase-label={summary?.label ?? 'none'}>{summary?.label ? <MoveIcon type={summary.label} size={18} /> : '—'}<span className="ov-phase-tip" aria-hidden="true">{text}</span></span></span>;
}

function Overview({ game, screen, ply, onStart, onNavigate }) {
  const { review, plies, phases, decided } = screen, { scores } = review, body = useScrollFocus(), shown = ply;
  const jump = list => { if (!list.length) return; onStart(); onNavigate(list.find(at => at > shown) || list[0]); };
  const note = review.message || STAGES.map(name => review[name].message).find(Boolean), numbers = scores && ['w', 'b'].some(color => scores.accuracy[color].value !== null);
  return <>
    <div ref={body} className="gr-body ov-body" role="region" aria-label="Game review overview" data-status={review.status}>
      {game.archivedReview && review.status === 'idle' && <p className="ov-note" role="status">Start a fresh review here. Your earlier review stays available to download in Recent local games.</p>}
      <div className="ov-side-head" aria-hidden="true"><span>{nameOf(game, 'w')}</span><span>Move quality</span><span>{nameOf(game, 'b')}</span></div>
      <div className="ov-table" role="table" aria-label="Move classifications by player">
        {ROWS.map(type => { const { label, color, description } = FEEDBACK[type], count = (side, name) => <span role="cell"><button className="ov-count" disabled={!plies[type][side].length} onClick={() => jump(plies[type][side])} aria-label={`${name} ${label}: ${plies[type][side].length}`}>{plies[type][side].length}</button></span>; return <div className="ov-row" role="row" key={type} data-label={type} style={{ '--tone': color }}>{count('w', 'White')}<span className="ov-type" role="cell" title={description}><MoveIcon type={type} size={18} /><span>{label}</span></span>{count('b', 'Black')}</div>; })}
      </div>
      <div className="ov-metrics" role="group" aria-label="Accuracy and estimated game rating" data-checking={Boolean(scores?.accuracy.w.checking)}>
        <div className="ov-metric-row">{['w', 'b'].map(color => { const { text, reason } = accuracyText(scores?.accuracy[color]); return <span key={color} style={{ order: color === 'w' ? 0 : 2 }} title={reason || undefined}>{text}{reason && <span className="sr-only"> {reason}</span>}</span>; })}<strong style={{ order: 1 }}>Accuracy</strong></div>
        <div className="ov-metric-row"><Rating rating={scores?.rating.w} /><strong>Estimated rating</strong><Rating rating={scores?.rating.b} /></div>
        {decided && <p className="ov-note">This game was decided early, so the accuracy may be too high.</p>}
        {numbers && scores.accuracy.w.checking && <p className="ov-note">First numbers. They change once, when the important moves have been checked.</p>}
      </div>
      <div className="ov-phase-quality" role="table" aria-label="Opening, middlegame and endgame quality">
        {PHASES.map(phase => <div className="ov-phase-row" role="row" key={phase}><Phase phase={phase} side="White" summary={phases?.[phase].w} /><strong role="rowheader">{phase[0].toUpperCase() + phase.slice(1)}</strong><Phase phase={phase} side="Black" summary={phases?.[phase].b} /></div>)}
      </div>
      <div className="ov-overview-chart"><ReviewChart game={game} evaluationAt={screen.evaluationAt} records={screen.records} ply={ply} onNavigate={onNavigate} /></div>
      {note && <p role="status" className="ov-note">{note}</p>}
      {review.error && <p role="alert" className="inline-error">{review.error}</p>}
    </div>
    <footer className="gr-footer"><button className="button primary full-width start-review" onClick={() => { onStart(); if (!ply && game.moves.length) onNavigate(1); }}><Play size={18} fill="currentColor" />Start Game Review</button></footer>
  </>;
}

const nameList = moves => moves.map(moveLabel).join(' ');
// What the saved lines show: the moves that can follow, and the better ones. Nothing else is claimed.
function Explanation({ lines, record, onPlay }) {
  return <div className="gr-explain">
    {lines.played.length > 1 && <div className="better-continuation"><span>What can follow: <strong>{nameList(lines.played.slice(1, 7))}</strong></span><button className="text-button play-review-line" onClick={() => onPlay('played')}><Play size={14} />Play reviewed line</button></div>}
    {lines.better.length > 0 && <div className="better-continuation"><span>Better: <strong>{nameList(lines.better.slice(0, 6))}</strong></span><button className="text-button play-review-line" onClick={() => onPlay('better')}><Play size={14} />Play the better line</button></div>}
    <div className="move-coach-metrics"><span>Evaluation <b>{scoreText(record.before)} → {scoreText(record.after)}</b></span></div>
  </div>;
}
function MoveCard({ game, screen, ply, onTry, onRetry, onShowLine, explain }) {
  const { record, comment, waiting, lines, opening, review } = screen, move = game.moves[ply - 1], feedback = record && FEEDBACK[record.type], better = lines.better[0];
  return <section className={`gr-card commentary-box ${feedback ? 'has-feedback' : ''}`} style={feedback ? { '--tone': feedback.color } : undefined} aria-live="polite">
    <div className="gr-card-head">
      <span className={`gr-card-icon ${record ? '' : 'empty'}`} aria-hidden={record ? undefined : true}>{record && <MoveIcon type={record.type} size={24} />}</span>
      <div><h3 data-label={record?.type} style={feedback ? { color: feedback.color } : undefined}>{feedback ? moveHeading(move.san, record.type) : ply ? 'Awaiting review' : 'Starting position'}</h3>{!feedback && <p className="gr-move-label">{ply ? moveLabel(move) : 'Before the first move'}</p>}{record?.doubt && <span className="sr-only">{record.doubt}</span>}</div>
      {record && <strong className="gr-eval-box" title={`After this move: ${record.words}`}>{scoreText(record.after)}</strong>}
    </div>
    {opening && <div className="coach-opening" title={[opening.eco, opening.name, opening.variation].filter(Boolean).join(' · ')}><BookOpen size={14} aria-hidden="true" /><span>{[opening.name, opening.variation].filter(Boolean).join(' · ')}</span>{opening.last && <strong>Last book move</strong>}</div>}
    {screen.preview ? <p className="gr-text">{screen.preview}</p> : record ? <Comment comment={comment} waiting={waiting} /> : <p className="gr-text">{!ply ? 'Press Next to step through the game move by move.' : review.status === 'running' ? 'This move is being reviewed.' : 'This move has not been reviewed yet. Run the game review to see its label.'}</p>}
    {!explain && onRetry && <button className="coach-retry" onClick={onRetry}><RotateCcw size={14} />Try this position again</button>}
    {screen.preview ? <button className="text-button coach-reveal" onClick={screen.reveal}>Show solution</button> : !explain && record && ERRORS.includes(record.type) && better && <button className="coach-alternative" onClick={() => onTry(ply - 1, lines.better.slice(0, 6))}>Try {better.san} instead <ArrowUpRight size={14} /></button>}
    {explain && record && <Explanation key={ply} lines={lines} record={record} onPlay={onShowLine} />}
  </section>;
}

// A move that the reader tried. Without a finished search it has no label.
function TriedCard({ game, screen, variation, variationPly, onReturn, onShowLine, onSearch }) {
  const { branch, comment, waiting, lines } = screen, { record, status, error } = branch, [explain, setExplain] = useState(false), move = variation.moves[variationPly - 1], feedback = record && FEEDBACK[record.type];
  return <>
    <section className="gr-card commentary-box variation-review-card" role="region" aria-label="Live variation move review" data-review-status={status} data-branch-ply={variationPly} style={feedback ? { '--tone': feedback.color } : undefined}>
      <p className="variation-review-context">LIVE EXPLORATION</p>
      <div className="gr-card-head" aria-live="polite" aria-atomic="true">
        <span className={`gr-card-icon ${record ? '' : 'empty'}`}>{record && <MoveIcon type={record.type} size={24} />}</span>
        <div><h3 data-label={record?.type} style={feedback ? { color: feedback.color } : undefined}>{feedback ? moveHeading(move.san, record.type) : triedState(status, variationPly)}</h3>{!feedback && <p className="gr-move-label">{moveLabel(move ?? game.moves[variation.basePly - 1])}</p>}</div>
        {record && <strong className="gr-eval-box" title="Evaluation after this branch move, White's perspective">{scoreText(record.after)}</strong>}
      </div>
      {record ? <Comment comment={comment} waiting={waiting} /> : error && <p className="gr-text">{error}</p>}
      {record && <button className="text-button variation-explain-toggle" aria-expanded={explain} onClick={() => setExplain(value => !value)}><Lightbulb size={15} />{explain ? 'Hide move explanation' : 'Explain this move'}</button>}
      {record && explain && <Explanation lines={lines} record={record} onPlay={onShowLine} />}
      {TRIED_ACTION[status] && variationPly > 0 && <button className="button secondary variation-retry" onClick={() => { onSearch(); branch.retry(); }}><RefreshCw size={15} />{TRIED_ACTION[status]}</button>}
    </section>
    <div className="gr-actions">
      <button className="button secondary" disabled={!lines.played.length} onClick={() => onShowLine(lines.better.length ? 'better' : 'played')}><Star size={16} />{lines.better.length ? 'Best' : 'Show why'}</button>
      <button className="button primary resume-recording" onClick={onReturn}><Play size={14} fill="currentColor" />Resume</button>
    </div>
  </>;
}

// On to the next move worth stopping at. Its row was there before, so the panel needs no more room.
export function KeyMoment({ next, onGo, className }) {
  return <button className={`${className} key-moment`} aria-label="Next key moment (K)" title="Next key moment (K)" disabled={!next} onClick={onGo}><SkipForward size={16} aria-hidden="true" /><span>Key moment</span></button>;
}

function Guided({ game, screen, ply, variation, variationPly, lastLine, playing, onTogglePlay, onNavigate, onVariationNavigate, onReopenLine, onTry, onRetry, onSearch, onShowLine, onKeyMoment, explain, onExplain }) {
  const coach = useMemo(() => gameCoach(game), [game]), total = game.moves.length, current = variation ? variationPly : ply, limit = variation ? variation.moves.length : total;
  // Where the panel scrolls (a phone held sideways), another move is shown from its label and comment.
  const body = useRef(null); useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [ply, variation, variationPly]);
  const go = target => (variation ? onVariationNavigate : onNavigate)(Math.max(0, Math.min(limit, target)));
  return <>
    <div ref={body} className="gr-body guided-review" role="region" aria-label="Guided game review">
      <div className="coach-stage">
        <img className="coach-portrait" src={`/mascot/coach-${coach}.webp`} alt={`Linea ${coach} coach`} />
        {variation ? <TriedCard key={variationPly} game={game} screen={screen} variation={variation} variationPly={variationPly} onReturn={() => onNavigate(Math.min(total, variation.basePly + 1))} onShowLine={onShowLine} onSearch={onSearch} /> : <MoveCard game={game} screen={screen} ply={ply} onTry={onTry} onRetry={onRetry} onShowLine={onShowLine} explain={explain} />}
      </div>
      {!variation && <div className="gr-actions with-key-moment">
        <button className="button secondary explain-toggle" aria-expanded={explain && Boolean(screen.record)} disabled={!screen.record} onClick={() => onExplain(!explain)}><Lightbulb size={16} />{explain && screen.record ? 'Hide' : 'Explain'}</button>
        <button className="button primary" disabled={ply >= total} onClick={() => go(ply + 1)}><Play size={15} fill="currentColor" />Next</button>
        <KeyMoment next={screen.nextKey} onGo={onKeyMoment} className="button secondary" />
      </div>}
      {!variation && wantsFacts() && <Suspense fallback={null}><FactsPanel evidence={screen.review.evidence} positions={screen.review.positions} grades={screen.review.grades} threatPositions={screen.review.threatPositions} ply={ply} onExport={screen.review.exportRecord} /></Suspense>}
      {(total > 0 || variation) && <><MoveTable game={game} records={screen.records} evaluationAt={screen.evaluationAt} ply={variation ? variation.basePly : ply} onNavigate={onNavigate} variation={variation} variationPly={variationPly} branchRecords={screen.branch.records} onVariationNavigate={onVariationNavigate} lastLine={lastLine} onReopenLine={onReopenLine} />
        {total > 0 && <div className="gr-chart"><ReviewChart game={game} evaluationAt={screen.evaluationAt} records={screen.records} ply={variation ? variation.basePly : ply} onNavigate={onNavigate} /></div>}</>}
    </div>
    <footer className="gr-footer gr-transport" aria-label="Review navigation">
      <button className="icon-button" aria-label="Review: first position" disabled={!current} onClick={() => go(0)}><ChevronFirst size={20} /></button>
      <button className="icon-button" aria-label="Review: previous move" disabled={!current} onClick={() => go(current - 1)}><ChevronLeft size={20} /></button>
      <button className="icon-button gr-play" aria-label={playing ? 'Review: pause playback' : variation ? 'Review: play variation' : 'Review: play game'} disabled={!limit} onClick={onTogglePlay}>{playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button>
      <button className="icon-button" aria-label="Review: next move" disabled={current >= limit} onClick={() => go(current + 1)}><ChevronRight size={20} /></button>
      <button className="icon-button" aria-label="Review: last position" disabled={current >= limit} onClick={() => go(limit)}><ChevronLast size={20} /></button>
    </footer>
  </>;
}

// The review beside the board, in three forms: the overview, the guided review, and a line that is played
// through. All of them only read the review; changing between them searches nothing. On a phone the line is
// with the board (`lineAtBoard`), see BoardReview.jsx.
export default function ReviewPanel(props) {
  const { game, screen, ply, variation, variationPly, playing, onTogglePlay, onOverview, onStart, onNavigate, onVariationNavigate, onReturn, onReplay, onCloseLine, lineAtBoard, compactLine } = props, { review, branch } = screen, line = lineAtBoard ? null : screen.line;
  const total = game.moves.length, guided = Boolean(line || variation || screen.guided), current = variation ? variationPly : ply, limit = variation ? variation.moves.length : total, go = variation ? onVariationNavigate : onNavigate;
  return <aside className={`review-panel ${guided ? 'mode-guided' : 'mode-overview'}`} aria-label="Game review panel" data-review={review.status}>
    <header className="review-panel-heading">
      {line ? <><div className="gr-head-top"><button key="close-line" className="branch-return-button" onClick={onCloseLine}><ArrowLeft size={14} />Back to review</button><span className="eyebrow">LINEA REVIEW</span></div><div className="gr-head-main"><h2>Why this move?</h2></div></>
        : guided ? <><div className="gr-head-top">{variation ? <button type="button" className="branch-return-button" onClick={onReturn} title={variation.basePly ? `Return to ${moveLabel(game.moves[variation.basePly - 1])}` : 'Return to the starting position'}><ArrowLeft size={14} aria-hidden="true" /><span>Return to game</span></button> : <button key="overview" className="text-button gr-back" onClick={onOverview}><ArrowLeft size={14} />Back to Overview</button>}<span className="eyebrow">LINEA REVIEW</span></div>
          <div className="gr-head-main"><h2>{variation ? 'Move Review' : 'Game Review'}</h2><div className="gr-stepper"><button className="icon-button" aria-label="Previous move in review" disabled={!current} onClick={() => go(current - 1)}><ChevronLeft size={16} /></button><span>{current} / {limit}</span><button className="icon-button" aria-label="Next move in review" disabled={current >= limit} onClick={() => go(current + 1)}><ChevronRight size={16} /></button></div></div></>
          : <div className="gr-head-main"><div><span className="eyebrow">LINEA REVIEW</span><h2>Game Review</h2></div>{total > 0 && <span className="review-status"><ReviewStatus review={review} moves={total} holding={branch.holding} onSearch={props.onSearch} archived={game.archivedReview} /></span>}</div>}
    </header>
    {line ? <div className="gr-body guided-review"><LinePlayer compact={compactLine} line={line} playing={playing} onStep={screen.setStep} onMode={screen.setMode} onToggle={onTogglePlay} onReplay={onReplay} /></div>
      : !total && !variation ? <div className="gr-body"><section className="product-empty"><h3>Position analysis</h3><p>This FEN has no recorded game to review. Make legal moves on the board, or open Analysis tools for the engine.</p></section></div>
        : guided ? <Guided {...props} /> : <Overview game={game} screen={screen} ply={ply} onStart={onStart} onNavigate={onNavigate} />}
  </aside>;
}
