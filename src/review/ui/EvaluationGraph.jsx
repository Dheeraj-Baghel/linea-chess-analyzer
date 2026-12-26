import { useMemo } from 'react';
import { moveLabel } from '../../chess.js';
import { evaluationText, labelDoubt } from './evaluation.js';
import { LABELS, LabelIcon } from './labels.jsx';

// Runs of positions that have a result. A missing one leaves a gap instead of a straight line.
export function graphRuns(chances) {
  const runs = []; let run = null;
  chances.forEach((chance, ply) => { if (chance === null) run = null; else { if (!run) runs.push(run = []); run.push([ply, chance]); } });
  return runs;
}

// White's winning chance after each move of the recorded game, and one line about the move on
// the board. It works as a slider: click it, or use the arrow, Home and End keys.
export default function EvaluationGraph({ game, positions, grades, ply, exploring, onNavigate }) {
  const last = game.moves.length, { chances, moves } = grades, runs = useMemo(() => graphRuns(chances), [chances]);
  const move = game.moves[ply - 1], label = moves[ply]?.label, name = ply ? moveLabel(move) : 'Starting position';
  const doubt = labelDoubt(moves[ply]), value = [evaluationText(positions[ply], chances[ply]), doubt].filter(Boolean).join(' · '), word = label ? LABELS[label] : null;
  const go = next => onNavigate(Math.max(0, Math.min(last, next)));
  const click = event => { const box = event.currentTarget.getBoundingClientRect(); go(Math.round((event.clientX - box.left) / box.width * last)); };
  const key = event => {
    const next = { ArrowLeft: ply - 1, ArrowDown: ply - 1, ArrowRight: ply + 1, ArrowUp: ply + 1, Home: 0, End: last }[event.key];
    if (next === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault(); go(next); // The page's own arrow keys skip an event that is already handled.
  };
  const left = `${ply / last * 100}%`;
  return <>
    <div className="review-graph" role="slider" tabIndex={0} aria-label="Evaluation graph" aria-valuemin={0} aria-valuemax={last} aria-valuenow={ply} aria-valuetext={`${name}: ${word ? `${word}. ` : ''}${value}`} onClick={click} onKeyDown={key}>
      <svg viewBox={`0 0 ${last} 100`} preserveAspectRatio="none" aria-hidden="true">
        {runs.map(run => { const line = run.map(([x, chance]) => `${x} ${100 - chance}`).join(' L'); return <g key={run[0][0]}><path className="review-graph-white" d={`M${run[0][0]} 100 L${line} L${run.at(-1)[0]} 100Z`} /><path className="review-graph-line" d={`M${line}${run.length === 1 ? ` L${run[0][0]} ${100 - run[0][1]}` : ''}`} /></g>; })}
        <path className="review-graph-middle" d={`M0 50H${last}`} />
      </svg>
      <i className="review-graph-current" style={{ left }} aria-hidden="true" />
      {typeof chances[ply] === 'number' && <b className="review-graph-dot" style={{ left, top: `${100 - chances[ply]}%` }} aria-hidden="true" />}
    </div>
    <p className="review-current" data-ply={ply}>{exploring ? <span>Your line is not graded</span> : <><strong>{name}</strong>{word && <span className="review-word"><LabelIcon label={label} />{word}</span>}<span className="review-value" title={value}>{[evaluationText(positions[ply], chances[ply], { brief: true }), doubt].filter(Boolean).join(' · ')}</span></>}</p>
  </>;
}
