import { Suspense, lazy, useState } from 'react';
import { Download, ListTree, Pause, Play, Search, X } from 'lucide-react';
import { downloadArchive } from '../../legacyArchive.js';
import EvaluationGraph from './EvaluationGraph.jsx';
import './review.css';

// Development only: the facts behind a move, and their squares on the board. The built site has
// neither the panel nor its worker.
const FactsPanel = import.meta.env.DEV ? lazy(() => import('./FactsPanel.jsx')) : null;

// Accuracy, special labels and the coach come in later phases.
export default function ReviewControls({ review, onStart, onChecks, game, ply, exploring, onNavigate, onMarks }) {
  const [showFacts, setShowFacts] = useState(false);
  const { status, done, total, message, error, deep, threats } = review;
  if (!total) return null;
  // What a finished review still says. Without a finished deep check the labels are the quick ones.
  const finished = status === 'complete', busy = finished && [deep, threats].some(stage => stage.status === 'running'), quick = finished && !busy && deep.status !== 'complete' && deep.total > 0;
  const note = [message || (quick ? deep.message : threats.message), quick && (deep.done ? `Quick labels, ${deep.done} of ${deep.total} moves checked` : 'Quick labels, not deep-checked')].filter(Boolean).join(' ');
  const start = label => <button className={`button ${status === 'idle' ? 'primary' : 'secondary'}`} onClick={onStart}>{status === 'idle' ? <Search size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{label}</button>;
  return <section className="review-controls" data-status={status} aria-label="Game review">
    {status !== 'idle' && <EvaluationGraph game={game} positions={review.positions} grades={review.grades} ply={ply} exploring={exploring} onNavigate={onNavigate} />}
    {status !== 'idle' && status !== 'complete' && <div className="review-progress">
      <progress max={total} value={done} aria-label="Positions analyzed" /><span>{done} of {total} positions</span>
    </div>}
    <div className="review-actions">
      {status === 'idle' && start('Review')}
      {status === 'running' && <button className="button secondary" onClick={() => review.pause()}><Pause size={16} aria-hidden="true" />Pause</button>}
      {status === 'paused' && start('Resume')}
      {(status === 'running' || status === 'paused') && <button className="text-button" onClick={review.cancel}><X size={14} aria-hidden="true" />Cancel</button>}
      {finished && deep.status === 'running' && <button className="text-button" onClick={() => review.pause()}><Pause size={14} aria-hidden="true" />Skip deep check</button>}
      {finished && threats.status === 'running' && <button className="text-button" onClick={() => review.pause()}><Pause size={14} aria-hidden="true" />Stop threat check</button>}
      {finished && !busy && (deep.status !== 'complete' || threats.status !== 'complete') && <button className="text-button" onClick={onChecks}><Play size={14} aria-hidden="true" />{deep.status !== 'complete' ? 'Deep check' : 'Check threats'}</button>}
      {import.meta.env.DEV && done > 0 && <button className="text-button" aria-label="Export JSON" onClick={() => downloadArchive('review', review.exportRecord())}><Download size={14} aria-hidden="true" />JSON</button>}
      {FactsPanel && done > 0 && <button className="text-button" aria-label="Facts" title="Facts" aria-pressed={showFacts} onClick={() => setShowFacts(value => !value)}><ListTree size={14} aria-hidden="true" /></button>}
    </div>
    {/* The count changes several times a second, so it stands outside the part that is read out. */}
    <div className="review-line"><p role="status" className={`review-message ${status === 'paused' && !message ? 'review-message-plain' : ''}`}>{status === 'complete' ? <>Analysis complete<span className="review-count"> · {total} positions</span>{note ? `. ${note}` : ''}</> : status === 'paused' && !error ? message || 'Paused.' : message}</p>{finished && deep.status === 'running' && <> · <span>deep check {deep.done} of {deep.total} moves</span></>}{finished && threats.status === 'running' && <> · <span>checking threats {threats.done} of {threats.total}</span></>}</div>
    {error && <p role="alert" className="inline-error">{error}</p>}
    {FactsPanel && showFacts && !exploring && done > 0 && <Suspense fallback={null}><FactsPanel evidence={review.evidence} positions={review.positions} grades={review.grades} threatPositions={review.threatPositions} ply={ply} onMarks={onMarks} /></Suspense>}
  </section>;
}
