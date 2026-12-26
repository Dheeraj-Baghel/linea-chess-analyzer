import { useEffect, useMemo, useRef, useState } from 'react';

// The facts of the move on the board, from a worker of their own. Only this move is worked out,
// and again when its label or its threat searches arrive.
export function useFacts({ evidence, positions, grades, threatPositions, ply }) {
  const worker = useRef(null), known = useRef(new Map()), wanted = useRef(''), [answer, setAnswer] = useState({ key: '', facts: null, error: null });
  const input = useMemo(() => {
    const found = evidence(ply); if (!found) return null;
    return { ...found, previous: positions[ply - 2] ?? null, threatBefore: threatPositions[ply - 1] ?? null, threatAfter: threatPositions[ply] ?? null, label: grades.moves[ply]?.label ?? null, history: positions.slice(0, ply - 1).map(position => position.fen) };
  }, [evidence, positions, grades, threatPositions, ply]);
  const key = useMemo(() => input ? JSON.stringify(input) : '', [input]);
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  useEffect(() => {
    wanted.current = key; if (!key) return;
    if (known.current.has(key)) { setAnswer({ key, ...known.current.get(key) }); return; }
    if (!worker.current) {
      worker.current = new Worker(new URL('./factsWorker.js', import.meta.url), { type: 'module' });
      worker.current.onmessage = ({ data: { id, facts, error } }) => { known.current.set(id, { facts, error }); if (id === wanted.current) setAnswer({ key: id, facts, error }); };
    }
    worker.current.postMessage({ id: key, input });
  }, [key, input]);
  return { waiting: Boolean(key) && answer.key !== key, ...(answer.key === key ? { facts: answer.facts, error: answer.error } : { facts: null, error: null }) };
}
