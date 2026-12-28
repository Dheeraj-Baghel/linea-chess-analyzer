import { useEffect, useRef } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { moveLabel } from '../../chess.js';
import MoveIcon, { FEEDBACK } from './labels.jsx';

// Plays through a saved engine line on the board: what was expected after the move, or the better move.
// The game is not touched. `compact` is the form for a small screen: the way back and the buttons come
// first, directly under the board, and the words after them.
export default function LinePlayer({ line, playing, onStep, onMode, onToggle, onReplay, compact = false, onBack }) {
  const { mode, step, lines, record, comment } = line, moves = lines[mode], reviewed = lines.played[0], feedback = FEEDBACK[record.type], next = moves[step], panel = useRef(null);
  // Read once when it opens; stepping leaves the focus on the buttons.
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, []);
  const whose = next && (next.color === reviewed.color ? 'next move of the same side' : 'the expected reply');
  const origin = <><div className="explanation-origin"><MoveIcon type={record.type} size={24} /><strong>Reviewed move: {reviewed.color === 'w' ? 'White' : 'Black'} · {moveLabel(reviewed)}</strong><span style={{ color: feedback.color }}>{feedback.label}</span></div>
    {comment && <p className="gr-text explanation-summary">{comment.sentences.join(' ')}</p>}</>;
  const choice = lines.better.length > 0 && <div className="illustration-comparison" role="group" aria-label="Compare the two lines"><button aria-pressed={mode === 'played'} onClick={() => onMode('played')}>Played move</button><button aria-pressed={mode === 'better'} onClick={() => onMode('better')}>Preferred alternative</button></div>;
  const place = <><p className="illustration-view-label">{mode === 'better' && !step ? `Preferred alternative: ${moves[0].san}, from the same position` : next ? `${mode === 'better' ? 'Better line' : 'After the played move'} · ${whose}: ${next.san}` : 'The line ends here'}</p>
    <p className="explanation-step" aria-live="polite" aria-atomic="true">{step ? `Showing ${moveLabel(moves[step - 1])}` : 'Before the reviewed move'} · {step} / {moves.length}</p></>;
  const list = <div className="illustration-line" role="group" aria-label="Moves of the line"><button aria-current={!step ? 'step' : undefined} onClick={() => onStep(0)}>Start</button>{moves.map((move, index) => <button key={`${index}-${move.uci}`} aria-current={step === index + 1 ? 'step' : undefined} aria-label={`Show ${moveLabel(move)}`} onClick={() => onStep(index + 1)}>{moveLabel(move)}</button>)}</div>;
  const controls = <div className="illustration-controls" role="group" aria-label="Play the line">
    <button className="icon-button" aria-label="Line: previous move" disabled={!step} onClick={() => onStep(step - 1)}><ChevronLeft size={18} /></button>
    <button className="button secondary" onClick={onToggle} aria-label={playing ? 'Pause the line' : 'Play the line'}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? 'Pause' : 'Play'}</button>
    <button className="icon-button" aria-label="Line: next move" disabled={step >= moves.length} onClick={() => onStep(step + 1)}><ChevronRight size={18} /></button>
    <button className="text-button" onClick={onReplay}><RotateCcw size={15} />Replay</button>
  </div>;
  return <section ref={panel} tabIndex={-1} className={`gr-card commentary-box explanation-playback ${compact ? 'compact' : ''}`} role="region" aria-label="Engine line" data-line-step={step}>
    {onBack && <button className="branch-return-button" onClick={onBack}><ArrowLeft size={14} aria-hidden="true" />Back to review</button>}
    {compact && controls}
    <p className="variation-review-context">ILLUSTRATIVE ENGINE LINE <span>Not the recorded game</span></p>
    {compact ? <>{place}{choice}{list}{origin}</> : <>{origin}{choice}{place}{list}{controls}</>}
    <p className="subtle-note illustration-disclaimer">One line that the engine expects, not the recorded game. Other moves are possible.</p>
  </section>;
}
