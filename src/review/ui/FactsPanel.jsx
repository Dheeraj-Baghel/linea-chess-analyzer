import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { useFacts } from './useFacts.js';

// Development only: what the facts say about the move on the board, unworded. The coach will turn
// some of this into sentences later. Choosing a fact marks its squares.
const san = (fen, moves) => { const chess = new Chess(fen), list = []; for (const text of moves || []) { try { list.push(chess.move({ from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4] }).san); } catch { return moves.join(' '); } } return list.join(' '); };
const detail = evidence => Object.entries(evidence).filter(([key, value]) => value !== null && value !== undefined && !['moves', 'proof'].includes(key)).map(([key, value]) => `${key} ${Array.isArray(value) ? value.join(' ') : typeof value === 'object' ? JSON.stringify(value) : value}`).join(', ');
const PARTS = [['wrong', 'What went wrong'], ['punishment', 'Punishment'], ['better', 'Better move'], ['whyBetter', 'Why it is better']];

export default function FactsPanel({ evidence, positions, grades, threatPositions, ply, onMarks }) {
  const { facts: found, waiting, error } = useFacts({ evidence, positions, grades, threatPositions, ply }), [chosen, setChosen] = useState(0);
  const list = found?.facts || [], shown = list[chosen];
  useEffect(() => { setChosen(0); }, [ply]);
  const squares = shown?.squares.join(' ') || '';
  useEffect(() => { onMarks(squares ? squares.split(' ').map((square, i) => ({ square, tone: i ? 'plan' : 'preferred' })) : []); return () => onMarks([]); }, [squares, onMarks]);
  const before = positions[ply - 1]?.fen, after = positions[ply]?.fen, line = moves => { if (!moves?.length) return ''; const at = [before, after].find(fen => fen && new Chess(fen).moves({ verbose: true }).some(move => move.lan === moves[0])); return at ? san(at, moves) : moves.join(' '); };
  return <section className="review-facts" aria-label="Move facts (development)">
    {error ? <p role="alert">{error}</p> : !ply ? <p>No move yet.</p> : waiting ? <p>Working out facts…</p> : !found ? <p>This move has no results yet.</p> : <>
      {found.error && <dl>{PARTS.map(([key, title]) => { const part = found.error[key]; return <div key={key} data-status={part.status}><dt>{title}: {part.status}</dt><dd>{part.kind || part.move || ''}{part.points ? `, ${part.points} points, explains ${Math.round(part.explained * 100)}%` : ''}{part.moves?.length ? `: ${line(part.moves)}` : ''}</dd></div>; })}</dl>}
      {found.error?.possible.length > 0 && <p>Possible, not proven: {found.error.possible.map(item => `${item.of} ${item.type} (${item.squares.join(' ')})`).join('; ')}</p>}
      <ul>{list.map((item, i) => <li key={i}><button type="button" aria-pressed={i === chosen} onClick={() => setChosen(i)}><b>{item.type}</b> {item.side} {item.squares.join(' ')} <span>{detail(item.evidence)}{item.evidence.moves ? ` [${line(item.evidence.moves)}]` : ''} · {item.source}{item.depth ? ` depth ${item.depth}` : ''} · {'★'.repeat(item.importance) || '-'}</span></button></li>)}</ul>
      {!list.length && <p>Nothing useful can be proven about this move.</p>}
      <p>Threat before: {found.threat.search.before}{found.threat.search.why ? ` (${found.threat.search.why})` : ''}{found.threat.status ? `, now ${found.threat.status.status}${found.threat.status.why ? ` (${found.threat.status.why})` : ''}` : ''}. Threat after: {found.threat.afterSearch?.status || '-'}{found.threat.afterSearch?.why ? ` (${found.threat.afterSearch.why})` : ''}.</p>
    </>}
  </section>;
}
