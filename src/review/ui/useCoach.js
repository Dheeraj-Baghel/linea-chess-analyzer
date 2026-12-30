import { useEffect, useMemo, useRef, useState } from 'react';
import { coachInput } from '../coach/input.js';

// Comments for the moves of one review, from a worker of their own: the move on the board first, then
// its neighbours, so stepping through a game does not wait. Nothing else is worked out in advance.
// A comment always belongs to the label beside it: when a deeper result changes the label, the old
// comment goes at once, and when only the lines change it stays until the new one is there.
const NEAR = [0, 1, -1, 2];
const signature = ({ history: _history, ...input }) => JSON.stringify(input);
// Identical positions can have different prior trades or piece journeys.
// Compare the stored witnesses without duplicating a game's FENs in every key.
function samePath(a,b) {
  const x=a?.history??[],y=b.history??[];
  return x.length===y.length && x.every((fen,i)=>fen===y[i]);
}
const cached=(known,job)=>known.has(job.id)&&samePath(known.get(job.id).input,job.input);

// A label is part of the identity; the analysis line deliberately isn't.
// Retain the *witness* with the card, not just the prose, during a refresh.
export function displayedCoach(current,known,shown) {
  if (!current) return {comment:null,input:null,waiting:false};
  const {ply,type,input,id} = current;
  const place = `${ply} ${type} ${input.user} ${input.before.fen} ${input.before.played}`;
  if (cached(known,current)) {
    const pair = known.get(id);
    shown.set(place,pair);
    return {...pair,waiting:false};
  }
  const old = shown.get(place);
  const prior = samePath(old?.input,input) ? old : null;
  return {comment:prior?.comment ?? null,input:prior?.input ?? null,waiting:true};
}

export function useCoach({ data, ply, user = null, enabled = true }) {
  const worker = useRef(null), known = useRef(new Map()), shown = useRef(new Map()), busy = useRef(null), waiting = useRef([]), [, redraw] = useState(0);
  const inputs = useMemo(() => {
    if (!enabled || !data) return [];
    return NEAR.flatMap(step => { const at = ply + step, grade = data.grades.moves[at]; if (!grade || grade.withheld) return []; const input = coachInput(at, { ...data, user }); return input ? [{ ply: at, input, id: signature(input), type: input.special ?? input.label }] : []; });
  }, [data, ply, user, enabled]);
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; busy.current = null; }, []);
  useEffect(() => {
    const next = () => {
      if (busy.current) return; const job = waiting.current.find(item => !cached(known.current,item)); if (!job) return;
      worker.current ??= new Worker(new URL('./coachWorker.js', import.meta.url), { type: 'module' });
      const done = comment => { busy.current = null; known.current.set(job.id, {comment,input:job.input}); redraw(count => count + 1); next(); };
      worker.current.onmessage = ({ data: { id, comment } }) => { if (id === busy.current) done(comment); };
      worker.current.onerror = () => { worker.current?.terminate(); worker.current = null; done(null); };
      busy.current = job.id; worker.current.postMessage({ id: job.id, input: job.input });
    };
    waiting.current = inputs; next();
  }, [inputs]);
  return displayedCoach(inputs.find(item => item.ply === ply),known.current,shown.current);
}
