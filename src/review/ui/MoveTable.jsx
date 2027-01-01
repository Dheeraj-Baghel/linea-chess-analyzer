import { useEffect, useMemo, useRef } from 'react';
import { moveLabel, scoreText } from '../../chess.js';
import MoveIcon, { FEEDBACK } from './labels.jsx';

const GLYPHS = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' };
// The text stays the letters of the move ("Nf3"), as in the name of its button; CSS shows the figurine.
function Notation({ san }) { return GLYPHS[san[0]] ? <><span className="notation-piece" data-glyph={GLYPHS[san[0]]} aria-hidden="true" /><span className="notation-san">{san}</span></> : san; }

function keepInView(target, view) {
  if (!target || !view?.clientHeight) return; const a = target.getBoundingClientRect(), b = view.getBoundingClientRect();
  if (a.top < b.top + 28 || a.bottom > b.bottom) view.scrollTop += a.top - b.top - (b.height - a.height) / 2;
}

// The moves of the game with their pictures and evaluations. A tried line stands inside, after the move
// it starts from; `lastLine` is one that was left and can be opened again.
export default function MoveTable({ horizontal, game, records, evaluationAt, ply, onNavigate, variation, variationPly, branchRecords, onVariationNavigate, lastLine, onReopenLine }) {
  const active = useRef(null), box = useRef(null), line = variation || lastLine?.line, base = line?.basePly;
  const rows = useMemo(() => {
    const found = [];
    // A line that starts between White and Black splits that move into two rows.
    for (let index = 0; index <= game.moves.length; index++) {
      if (index === base) found.push({ branch: true });
      const move = game.moves[index]; if (!move) break;
      let row = found.at(-1); if (!row || row.number !== move.number) { row = { number: move.number, first: index }; found.push(row); }
      row[move.color] = { ...move, ply: index + 1 };
    }
    return found;
  }, [game, base]);
  // Follow vertical rows on desktop and center the active move in the phone strip.
  useEffect(() => { if (!horizontal) keepInView(active.current, box.current); }, [horizontal, ply, base, variationPly, line?.moves.length]);
  useEffect(() => {
    const view = box.current;
    if (horizontal || !view || typeof ResizeObserver === 'undefined') return undefined;
    let height = view.clientHeight;
    const observer = new ResizeObserver(() => {
      const before = height, row = active.current;
      height = view.clientHeight;
      if (!row || !height || (before > 0 && height >= before)) return;
      // A late comment can shrink the list. Follow a row that was visible
      // below the sticky header, but leave a reader browsing elsewhere alone.
      const bounds = row.getBoundingClientRect(), top = view.getBoundingClientRect().top;
      if (!before || (bounds.bottom > top + 28 && bounds.top < top + before)) keepInView(row, view);
    });
    observer.observe(view); return () => observer.disconnect();
  }, [horizontal]);
  useEffect(() => {
    if (!horizontal) return;
    const view = box.current, target = view.querySelector('[aria-current="step"]');
    if (!target) { view.scrollLeft = 0; return; }
    view.scrollLeft += target.getBoundingClientRect().left - view.getBoundingClientRect().left
      - (view.clientWidth - target.offsetWidth) / 2;
  }, [horizontal, ply, variationPly, line]);
  const cell = move => {
    if (!move) return <span className="gr-move empty" role="cell">{line && '…'}</span>;
    const type = records[move.ply]?.type, here = !variation && move.ply === ply;
    return <span role="cell" className="gr-cell"><button className={`gr-move move-entry ${here ? 'current' : ''}`} style={type ? { '--tone': FEEDBACK[type].color } : undefined} aria-current={here ? 'step' : undefined} aria-label={`Go to ${moveLabel(move)}${type ? `, ${FEEDBACK[type].label}` : ''}`} onClick={() => onNavigate(move.ply)}>
      <span className="gr-move-icon">{type && <MoveIcon type={type} size={16} />}</span><span className="gr-san"><Notation san={move.san} /></span>
    </button></span>;
  };
  return <div className={horizontal ? 'gr-moves move-strip' : 'gr-moves'} ref={box} role="table" aria-label="Recorded game moves">
    <div className="gr-moves-head" role="row"><span role="columnheader">#</span><span role="columnheader">White</span><span role="columnheader">Black</span><span role="columnheader">Eval</span></div>
    {rows.map(row => {
      if (row.branch) return <div key="branch" role="row" className="inline-line"><div role="cell" aria-colspan="4" className="variation-moves" aria-label="Exploration moves">
        <button ref={variation && !variationPly ? active : null} aria-label="Branch starting position" aria-current={variation && !variationPly ? 'step' : undefined} disabled={!variation} onClick={() => onVariationNavigate(0)}>↳</button>
        {line.moves.map((move, index) => { const type = (variation ? branchRecords : lastLine.records)[index + 1]?.type, here = variation && variationPly === index + 1; return <button key={index} ref={here ? active : null} aria-current={here ? 'step' : undefined} aria-label={`Explore ${moveLabel(move)}${type ? `, ${FEEDBACK[type].label}` : ''}`} style={type ? { '--tone': FEEDBACK[type].color } : undefined} onClick={() => (variation ? onVariationNavigate : onReopenLine)(index + 1)}>
          {(move.color === 'w' || !index) && <small>{move.number}{move.color === 'w' ? '.' : '…'}{' '}</small>}<span><Notation san={move.san} /></span></button>; })}
      </div></div>;
      const last = row.b || row.w, value = last && evaluationAt(last.ply), here = !variation && [row.w?.ply, row.b?.ply].includes(ply), type = here && records[ply]?.type;
      return <div className={`gr-row ${here ? 'current-row' : ''}`} role="row" key={row.first} ref={here ? active : null} style={type ? { '--row-tone': FEEDBACK[type].color } : undefined}><span className="gr-num" role="cell">{row.number}</span>{cell(row.w)}{cell(row.b)}<span className="gr-eval" role="cell">{value ? scoreText(value) : ''}</span></div>;
    })}
  </div>;
}
