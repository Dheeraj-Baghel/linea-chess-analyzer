import ReviewBackBar from './ReviewBackBar.jsx';
import { ArrowUpRight, Play, RefreshCw, RotateCcw } from 'lucide-react';
import { moveLabel, scoreText } from '../../chess.js';
import Comment from './Comment.jsx';
import MoveIcon, { ERRORS, FEEDBACK, moveHeading } from './labels.jsx';
import LinePlayer from './LinePlayer.jsx';
import { TRIED_ACTION, triedState } from './screenData.js';

// On a phone the board and the review are on two tabs, and in the focus view there is only the board.
// Here is what then stays with the board: the label and the comment of the current move, the same for a
// tried move, and the line that is played through. It shows what the review panel shows, and judges nothing.

function Head({ record, title, detail }) {
  const feedback = record && FEEDBACK[record.type];
  return <div className="board-coach-head" aria-live="polite" aria-atomic="true">
    {record && <MoveIcon type={record.type} size={22} />}
    <div><h3 data-label={record?.type} style={feedback ? { color: feedback.color } : undefined}>{title}</h3>{detail && <small>{detail}</small>}{record?.doubt && <span className="sr-only">{record.doubt}</span>}</div>
    {record && <strong className="gr-eval-box" title="Evaluation after this move, White's perspective">{scoreText(record.after)}</strong>}
  </div>;
}
const tone = record => record ? { '--tone': FEEDBACK[record.type].color } : undefined;

function MoveSummary({ onNavigate, total, move, screen, ply, onTry, onRetry, onShowLine, onDetails }) {
  const { record, comment, waiting, lines } = screen, better = ERRORS.includes(record.type) ? lines.better[0] : null;
  return <section className="board-coach" role="region" aria-label="Current move coaching" style={tone(record)}>
    <Head record={record} title={moveHeading(move.san, record.type)} />
    {screen.preview ? <p className="gr-text">{screen.preview}</p> : <Comment onBoard comment={comment} waiting={waiting} />}
    <div className="board-coach-actions">
      {onNavigate && <>
        <button className="text-button" aria-label="Previous move (Left arrow)" onClick={() => onNavigate(ply - 1)}>Previous</button>
        <button className="text-button" aria-label="Next move (Right arrow)" disabled={ply >= total} onClick={() => onNavigate(ply + 1)}>Next</button>
      </>}
      {onRetry && <button className="text-button coach-retry" onClick={onRetry}><RotateCcw size={14} aria-hidden="true" />Try this position again</button>}
      {screen.preview ? <button className="text-button" onClick={screen.reveal}>Show solution</button> : better && <button className="coach-alternative" onClick={() => onTry(ply - 1, lines.better.slice(0, 6))}>Try {better.san} instead <ArrowUpRight size={14} aria-hidden="true" /></button>}
      {!screen.preview && lines.played.length > 1 && <button className="text-button board-line" onClick={() => onShowLine('played')}><Play size={14} aria-hidden="true" />Play the line</button>}
      <button className="text-button board-details" onClick={onDetails}>Full explanation</button>
    </div>
  </section>;
}

function TriedSummary({ screen, variation, variationPly, onShowLine, onDetails, onSearch }) {
  const { branch, comment, waiting, lines } = screen, { record, status, error } = branch, move = variation.moves[variationPly - 1], action = variationPly > 0 && TRIED_ACTION[status];
  return <section className="board-coach board-tried" role="region" aria-label="Variation move feedback" data-review-status={status} aria-busy={Boolean(waiting)} style={tone(record)}>
    <Head record={record} title={record ? moveHeading(move.san, record.type) : triedState(status, variationPly)} detail={record ? 'Your move, not the recorded game' : move && moveLabel(move)} />
    {record ? <Comment onBoard comment={comment} waiting={waiting} /> : error && <p className="gr-text">{error}</p>}
    <div className="board-coach-actions">
      {action && <button className="text-button" onClick={() => { onSearch(); branch.retry(); }}><RefreshCw size={14} aria-hidden="true" />{action}</button>}
      {record && lines.played.length > 1 && <button className="text-button board-line" onClick={() => onShowLine('played')}><Play size={14} aria-hidden="true" />Play the line</button>}
      <button className="text-button board-details" onClick={onDetails}>Details</button>
    </div>
  </section>;
}

export default function BoardReview({ onNavigate, game, screen, ply, variation, variationPly, playing, onTogglePlay, onReplay, onShowLine, onCloseLine, onTry, onRetry, onDetails, onReturn, onSearch }) {
  const { line, record, guided } = screen, move = game.moves[ply - 1];
  return <>
    {(line || variation) && <ReviewBackBar label={line ? 'Back to review' : 'Return to game'} onBack={line ? onCloseLine : onReturn} />}
    {line ? <LinePlayer compact line={line} playing={playing} onStep={screen.setStep} onMode={screen.setMode} onToggle={onTogglePlay} onReplay={onReplay} />
      : variation ? <TriedSummary screen={screen} variation={variation} variationPly={variationPly} onShowLine={onShowLine} onDetails={() => onDetails(false)} onSearch={onSearch} /> : null}
    {!line && !variation && guided && record && move && <MoveSummary onNavigate={onNavigate} total={game.moves.length} move={move} screen={screen} ply={ply} onTry={onTry} onRetry={onRetry} onShowLine={onShowLine} onDetails={() => onDetails(true)} />}
  </>;
}
