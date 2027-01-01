import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Chess } from 'chess.js';
import BoardArrow, { arrowTones } from '../BoardArrow';
import { Piece } from '../Board';
import './openings.css';

function TargetArrow({ from, to }) {
  const file = square => square.charCodeAt(0) - 97;
  const rank = square => 8 - Number(square[1]);
  const dx = file(to) - file(from);
  const dy = rank(to) - rank(from);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  return <svg viewBox="0 0 800 800" aria-hidden="true">
    <g transform={`translate(${file(from) * 100 + 50} ${rank(from) * 100 + 50}) rotate(${angle})`}>
      <BoardArrow distance={Math.hypot(dx, dy) * 100} color={arrowTones.danger} />
    </g>
  </svg>;
}

export function Diagram({ item, step = item.moves.length, target }) {
  const game = new Chess();
  let last;
  for (const move of item.moves.slice(0, step)) last = game.move(move);
  return <div className="op-diagram" role="img" aria-label={item.name + ' after ' + item.moves.slice(0, step).join(' ')}>
    {game.board().flat().map((piece, index) => {
      const square = 'abcdefgh'[index % 8] + (8 - Math.floor(index / 8));
      return <span key={square} className={square === last.to || square === last.from ? 'op-last' : ''}>
        <Piece piece={piece} />
      </span>;
    })}
    {target && <TargetArrow from={last.to} to={target} />}
  </div>;
}

export function Spotlight({ Link, go, base, features, subject }) {
  const [index, setIndex] = useState(0);
  const { item, target, notes } = features[index];
  const [step, setStep] = useState(features[0].notes.length);
  function change(direction) {
    const next = (index + direction + features.length) % features.length;
    setIndex(next);
    setStep(features[next].notes.length);
  }
  return <section className="gl-feature op-feature" aria-label={`Featured ${subject}`}>
    <div className="gl-art" aria-hidden="true"><img src="/pieces/cburnett/bn.svg" alt="" /></div>
    <div className="gl-hero-board">
      <Diagram item={item} step={step} target={step === notes.length ? target : null} />
    </div>
    <div className="gl-copy">
      <div className="gl-kicker op-feature-head">
        <Sparkles size={16} />
        <span>{subject} spotlight</span>
        <button type="button" aria-label={`Previous ${subject}`} onClick={() => change(-1)}><ChevronLeft /></button>
        <button type="button" aria-label={`Next ${subject}`} onClick={() => change(1)}><ChevronRight /></button>
      </div>
      <h2>{item.name}</h2>
      <div className="op-steps" role="group" aria-label="Preview each move">
        {item.moves.map((move, i) => <button key={i} type="button" aria-pressed={step === i + 1}
          onClick={() => setStep(i + 1)}>{i % 2 === 0 && <small>{i / 2 + 1}.</small>}{move}</button>)}
      </div>
      <p aria-live="polite">{notes[step - 1]}</p>
      <div className="gl-cta"><Link className="op-study" go={go} to={base + '/' + item.id}>Study the {subject} <ArrowRight size={18} /></Link></div>
    </div>
  </section>;
}
