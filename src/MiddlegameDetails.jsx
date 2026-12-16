import { useEffect, useState } from 'react';
import { practiceHistory } from './practiceHistory.js';
import { ArrowUpRight, History } from 'lucide-react';
import { moveLabel } from './chess.js';

export default function MiddlegameDetails({ explanation, ply, onCompare, onNavigate, game, records, generation, color, openingGuide }) {
  const details = explanation.middlegame || explanation.endgame;
  const [match, setMatch] = useState(null);
  useEffect(() => {
    const history = practiceHistory({ explanation, ply, game, records, generation, color, openingGuide });
    let timer;
    function scan() {
      const { done, value } = history.next();
      if (value) setMatch({ explanation, openingGuide, ...value });
      else if (!done) timer = setTimeout(scan, 16);
    }
    timer = setTimeout(scan, 0);
    return () => clearTimeout(timer);
  }, [explanation, ply, game, records, generation, color, openingGuide]);
  const previous = match?.explanation === explanation && match.openingGuide === openingGuide ? match : null;
  return <section className="middlegame-details" aria-label={explanation.middlegame ? 'Middlegame coaching' : 'Endgame coaching'}>
    {previous && <div className="practice-match">
      <button className="text-button" onClick={() => onNavigate(previous.ply)}>
        <History size={14} aria-hidden="true" /> Revisit {previous.label}
      </button>
      <p>{previous.drill}</p>
    </div>}
    {!previous && details.lesson && <p className="middlegame-lesson">{details.lesson}</p>}
    {details.rows.map(({ label, moves, note, offset, insight }) => <div key={label}>
      {/* The visible text is the accessible name (WCAG 2.5.3): the kind of line, then its moves. */}
      <button className="middlegame-line" title="Explore this line on the board"
        onClick={() => onCompare(ply + offset, moves.map(m => m.uci), true)}>
        <span>{label} <ArrowUpRight size={14} aria-hidden="true"/></span>
        <b>{moves.map((move, i) => !i || move.color === 'w' ? moveLabel(move) : move.san).join(' ')}</b>
      </button>
      {insight && <p className="line-insight"><strong>{insight.topic} in this line</strong>{insight.effect}</p>}
      {note && <p>{note}</p>}
    </div>)}
    {details.contrast?.length > 0 && <table className="endgame-contrast" aria-label="The played move compared with the engine's move">
      <thead><tr><th scope="col">Compare</th><th scope="col">{explanation.move.san}</th><th scope="col">{explanation.alternative?.san}</th></tr></thead>
      <tbody>{details.contrast.map(row => <tr key={row.label}><th scope="row">{row.label}</th><td>{row.played}</td><td>{row.preferred}</td></tr>)}</tbody>
    </table>}
  </section>;
}
