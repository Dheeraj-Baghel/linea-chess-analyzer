import { useState } from 'react';
import { moveLabel, scoreText } from '../../chess.js';
import { FEEDBACK } from './labels.jsx';

// White's advantage is the light area from the bottom. Dots stand at the moves that matter; the cursor is
// the move on the board. Mouse, and as a slider the keyboard, move through the game.
const PLAIN = new Set(['good', 'best', 'excellent']);
// The connected parts of the line: where a result is missing there is a gap, not a guess.
export function chartRuns(points) { const runs = []; for (const point of points) { const last = runs.at(-1); if (last && last.at(-1).ply === point.ply - 1) last.push(point); else runs.push([point]); } return runs; }
const height = point => 50 - Math.tanh(point.cp / 400) * 40;

export default function ReviewChart({ game, evaluationAt, records, ply, onNavigate }) {
  const [hovered, setHovered] = useState(null), points = [];
  for (let at = 0; at <= game.moves.length; at++) { const value = evaluationAt(at); if (value) points.push({ ply: at, type: records[at]?.type, ...value }); }
  const total = Math.max(game.moves.length, 1), last = points.at(-1)?.ply || 0, known = at => points.find(point => point.ply === at), shown = known(hovered), selected = known(ply);
  const x = point => point.ply / total * 600, runs = chartRuns(points).map(run => ({ key: run[0].ply, line: run.map(point => `${x(point)},${height(point)}`).join(' '), from: x(run[0]), to: x(run.at(-1)) }));
  const nearest = event => { const box = event.currentTarget.getBoundingClientRect(); return known(Math.round((event.clientX - box.left) / box.width * total))?.ply ?? null; };
  const onKeyDown = event => {
    const target = { Home: 0, End: last, ArrowLeft: ply - 1, ArrowDown: ply - 1, ArrowRight: ply + 1, ArrowUp: ply + 1 }[event.key]; if (!Number.isInteger(target)) return;
    event.preventDefault(); event.stopPropagation(); const at = Math.min(last, Math.max(0, target)); if (known(at)) { setHovered(at); onNavigate(at); }
  };
  return <div className="review-chart interactive-review-chart" role={last ? 'slider' : 'group'} tabIndex={last ? 0 : undefined} aria-valuemin={last ? 0 : undefined} aria-valuemax={last || undefined} aria-valuenow={last ? Math.min(ply, last) : undefined}
    aria-valuetext={last && selected ? `${ply ? moveLabel(game.moves[ply - 1]) : 'Starting position'}, ${scoreText(selected)}` : undefined} aria-label="Game evaluation chart. Positive scores favor White."
    onKeyDown={onKeyDown} onBlur={() => setHovered(null)} onPointerMove={event => setHovered(nearest(event))} onPointerLeave={() => setHovered(null)} onClick={event => { const at = nearest(event); if (at !== null) onNavigate(at); }}>
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      {runs.map(run => <g key={run.key}><polygon className="chart-white-area" points={`${run.from},100 ${run.line} ${run.to},100`} /><polyline className="chart-line" points={run.line} /></g>)}
      <line x1="0" y1="50" x2="600" y2="50" className="eval-midline" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
      <line x1={ply / total * 600} y1="0" x2={ply / total * 600} y2="100" stroke="var(--action)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
    {shown && <div className="eval-guide" style={{ left: `${shown.ply / total * 100}%` }}><i style={{ top: `${height(shown)}%` }} /></div>}
    {points.map(point => point.type && !PLAIN.has(point.type) && <i key={point.ply} className="review-dot" data-label={point.type} style={{ left: `${point.ply / total * 100}%`, top: `${height(point)}%`, background: FEEDBACK[point.type].color }} />)}
    {!points.length && <span className="chart-empty">Review the game to plot its evaluation.</span>}
    {shown && shown.ply > 0 && <div className="chart-tooltip" style={{ top: height(shown) < 50 ? 'auto' : 4, bottom: height(shown) < 50 ? 4 : 'auto', left: `${Math.max(22, Math.min(78, shown.ply / total * 100))}%` }}><strong>{moveLabel(game.moves[shown.ply - 1])}</strong><span>{scoreText(shown)}{shown.type ? ` · ${FEEDBACK[shown.type].label}` : ''}</span></div>}
  </div>;
}
