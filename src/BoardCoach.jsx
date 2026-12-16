import { RotateCcw } from 'lucide-react';
import { coachHeading, FEEDBACK } from './chess.js';
import { practicePreview } from './exercises.js';
import MoveIcon from './MoveIcon.jsx';

// Phones show the board and the review on separate tabs. This strip keeps the
// verdict on the current move, a short reason and the Try action with the board.
// It reads the same explanation as the review panel and never shows more of it:
// while an exercise is still unsolved it shows the practice preview, not the answer.
export default function BoardCoach({ move, record, explanation, concealed, exercise, onRetry, onDetails }) {
  const feedback = FEEDBACK[record.type];
  const text = concealed ? practicePreview(explanation) : explanation?.body;
  return <section className="board-coach" role="region" aria-label="Current move coaching" style={{ '--tone': feedback.color }}>
    <div className="board-coach-head" aria-live="polite" aria-atomic="true">
      <MoveIcon type={record.type} size={22} />
      <h3 style={{ color: feedback.color }}>{coachHeading(move.san, record.type)}</h3>
    </div>
    {text && <p className="board-coach-text">{text}</p>}
    <div className="board-coach-actions">
      {exercise && <button className="coach-retry" onClick={() => onRetry(exercise)}><RotateCcw size={14} aria-hidden="true" />Try this position again</button>}
      <button className="text-button" onClick={onDetails}>{concealed ? 'Open review' : 'Full explanation'}</button>
    </div>
  </section>;
}
