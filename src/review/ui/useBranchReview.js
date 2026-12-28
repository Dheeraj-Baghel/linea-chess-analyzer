import { useEffect, useMemo, useRef, useState } from 'react';
import { createReviewSession } from '../engine/session.js';
import { workersForGame } from '../engine/settings.js';
import { evaluation, moveRecords } from './screenData.js';
import { coachData, evidenceOf, reviewView } from './reviewView.js';

// Moves that the reader tries are judged by the same rules as the moves of the game, in a second session.
// When the review of the game is finished, that session looks at the game up to there with the tried moves
// after it, and gets what is known already, so only the new positions are searched. Before that the tried
// moves stand alone. Which of the two is decided once for a line, so its label is not taken back while the
// review goes on. Nothing of this is saved.
//
// One review at a time has the engine. The review of the game waits meanwhile and goes on by itself.
const RESUME_MS = 900, NONE = [];
const upTo = (saved, last) => Object.fromEntries(Object.entries(saved ?? {}).filter(([ply]) => parseInt(ply, 10) <= last));
const whole = review => review.status === 'complete' && Boolean(review.view.deep?.complete) && review.special.status === 'complete';
const done = snapshot => snapshot?.status === 'complete' && snapshot.deep.status === 'complete' && snapshot.special.status === 'complete';

export function useBranchReview({ game, variation, variationPly, review, coordinator, enabled: allowed, free, waits = false }) {
  const basePly = variation?.basePly ?? 0, moves = variation?.moves ?? NONE, kept = useRef(new Map()), latest = useRef(review), owed = useRef(false), [run, setRun] = useState(0), [asked, setAsked] = useState(null), [shown, setShown] = useState({ id: null, snapshot: null, positions: [] });
  latest.current = review;
  // A line that waits is searched only when the reader asks for it, and then the rest of the game's lines too.
  const held = waits && asked !== game.id, enabled = allowed && !held;
  const line = useMemo(() => {
    if (!moves.length) return null; const full = whole(latest.current), { results, deep, special } = latest.current.seeds;
    return {
      offset: full ? basePly : 0, seeds: full ? { results: upTo(results, basePly), deep: upTo(deep, basePly), special: upTo(special, basePly - 1) } : null,
      game: { ...game, id: `${game.id}/${basePly}/${full}/${moves.map(move => move.uci).join(' ')}`, localKey: undefined, initialFen: full ? game.initialFen : moves[0].before, moves: full ? [...game.moves.slice(0, basePly), ...moves] : moves },
    };
  }, [game, basePly, moves]);

  useEffect(() => {
    if (!line || !enabled) return undefined;
    const { id } = line.game, before = kept.current.get(id); if (done(before?.snapshot)) { setShown(before); return undefined; }
    const session = createReviewSession({ createClient: options => coordinator.createClient('review', options), workers: plies => Math.min(2, workersForGame(plies - line.offset)), checks: ['deep', 'special'] });
    session.setGame(line.game, null, before ? { results: before.snapshot.results, deep: before.snapshot.deep.results, special: before.snapshot.special.results } : line.seeds);
    const show = () => { const next = { id, snapshot: session.getSnapshot(), positions: session.positions() }; kept.current.set(id, next); setShown(next); };
    const stop = session.subscribe(show), { status, deep, special, threats, pause } = latest.current;
    if (status === 'running' || status === 'complete' && [deep, special, threats].some(stage => stage.status === 'running')) { owed.current = true; pause(); }
    session.start().catch(() => {});
    return () => { stop(); session.dispose(); };
  }, [line, enabled, coordinator, run]);

  const snapshot = line && shown.id === line.game.id ? shown.snapshot : null, stages = snapshot ? [snapshot.deep, snapshot.special] : [];
  const working = Boolean(line && enabled) && (!snapshot || ['running', 'idle'].includes(snapshot.status) || snapshot.status === 'complete' && stages.some(stage => stage.status === 'running'));
  // The review of the game goes on when this line is done or closed, unless the live engine has taken
  // over or the board was left (`free`).
  useEffect(() => {
    if (working || !free || !owed.current) return undefined;
    const timer = setTimeout(() => { owed.current = false; const { status, start, startChecks } = latest.current; if (status === 'paused') start(); else if (status === 'complete') startChecks(); }, RESUME_MS);
    return () => clearTimeout(timer);
  }, [working, free]);

  const view = useMemo(() => snapshot ? reviewView({ quick: shown.positions, finished: snapshot.status === 'complete', deeper: snapshot.deep.results, special: snapshot.special.results, book: review.book, early: snapshot.deep.status === 'running' }) : null, [shown, snapshot, review.book]);
  const records = useMemo(() => { if (!view || !line) return {}; const all = moveRecords(view); return Object.fromEntries(Object.entries(all).filter(([ply]) => ply > line.offset).map(([ply, record]) => [ply - line.offset, record])); }, [view, line]);
  const data = useMemo(() => view ? coachData(view, { deepResults: snapshot.deep.results, specialResults: snapshot.special.results, threats: [] }) : null, [view, snapshot]);
  const at = (line?.offset ?? 0) + variationPly;
  return {
    status: !line ? 'idle' : held && !snapshot ? 'waiting' : snapshot?.error ? 'error' : working ? 'thinking' : snapshot?.status === 'paused' || !enabled ? 'paused' : 'complete', error: snapshot?.error ?? '', records, record: records[variationPly] ?? null, holding: owed.current,
    evaluation: evaluation(view?.positions[at]?.result), evidence: view && variationPly ? evidenceOf(view, snapshot.deep.results, at) : null, coachData: data, coachPly: at, retry: () => { setAsked(game.id); setRun(count => count + 1); },
  };
}
