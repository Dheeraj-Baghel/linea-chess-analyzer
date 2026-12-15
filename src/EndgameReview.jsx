import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { endgameReport } from './endgameReport.js';

// The endgame part of the personal coach: how the ending went by the engine's
// estimate, the kinds of errors made in it, and positions to try again.
// Shown only when the selected player made at least three reviewed endgame moves.
export default function EndgameReview({ game, review, color, onNavigate }) {
  const report = useMemo(() => endgameReport(game, review.records, color, review.generation),
    [game, review.records, review.generation, color]);
  if (!report) return null;
  return <div className="endgame-review" role="group" aria-label="Endgame review">
    <span className="eyebrow">YOUR ENDGAME · {report.moves} MOVES</span>
    {report.summary && <p>{report.summary}</p>}
    {report.drill && <p className="endgame-drill">{report.drill}</p>}
    {report.categories.length > 0 && <ul className="endgame-categories" aria-label="Endgame errors by theme">
      {report.categories.map(category => <li key={category.name}>
        <button onClick={() => onNavigate(category.plies[0])} aria-label={`${category.name}: ${category.count} ${category.count === 1 ? 'error' : 'errors'}. Go to the first.`}>
          <span>{category.name}</span><b>{category.count}</b>
        </button>
      </li>)}
    </ul>}
    {report.highlights.length > 0 && <p className="endgame-highlights">Well played: {report.highlights.slice(0, 3).map((item, index) => <span key={item.ply}>
      {index > 0 && ', '}<button className="text-button" onClick={() => onNavigate(item.ply)}>{item.label}</button>{item.topic ? ` (${item.topic.toLowerCase()})` : ''}
    </span>)}</p>}
    {report.exercises.length > 0 && <div className="critical-moments">
      <span className="eyebrow">ENDGAME POSITIONS TO TRY AGAIN</span>
      {report.exercises.map(item => <button key={item.ply} className="critical-position" title={item.prompt} onClick={() => onNavigate(item.ply - 1)}>
        <strong>Before {item.label}</strong><span>{item.category || 'Endgame'}</span><ChevronRight size={13} />
      </button>)}
    </div>}
  </div>;
}
