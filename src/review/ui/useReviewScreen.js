import { useEffect, useMemo, useRef, useState } from 'react';
import { loadOpeningIndex } from '../../openings.js';
import { boardMarks, decidedEarly, evaluation, labelPlies, moveRecords, nextKeyMoment, openingLine, phaseSummary, reviewLines } from './screenData.js';
import { useBranchReview } from './useBranchReview.js';
import { useCoach } from './useCoach.js';
import { useReview } from './useReview.js';

// Everything the review screen knows, so the board and its page only show it: the review of the game, the
// tried line, the comment, the line that is played through, and what the board marks.
export function useReviewScreen({ game, ply, variation, variationPly, local, coordinator, active, engineEnabled, guided, restored = null }) {
  const review = useReview({ game, local, coordinator, active, exploring: Boolean(variation) }), [line, setLine] = useState(null), [openings, setOpenings] = useState(null), started = useRef(null);
  const reader = game.source?.color === 'w' || game.source?.color === 'b' ? game.source.color : null;
  // A line belongs to one move of one game.
  const playing = line && line.game === game && line.ply === ply && line.variation === variation && (!variation || line.variationPly === variationPly) ? line : null;
  const branch = useBranchReview({ game, variation, variationPly, review, coordinator, enabled: active && !engineEnabled && !playing, free: active && !engineEnabled,
    // A position without a game, and a line that comes back with a saved game, start nothing by themselves.
    waits: !game.moves.length || Boolean(restored) && variation === restored });
  const records = useMemo(() => moveRecords(review.view), [review.view]);
  const record = variation ? branch.record : records[ply] ?? null, evidence = variation ? branch.evidence : review.evidence(ply), lines = useMemo(() => reviewLines(evidence), [evidence]);
  const { comment, input, waiting } = useCoach({ data: variation ? branch.coachData : review.coachData, ply: variation ? branch.coachPly : ply, user: reader, enabled: active && (guided || Boolean(variation)) && Boolean(record) });

  // Start once per visit, after storage can supply any cached analysis.
  // Leave manual pauses and the live engine alone.
  const { start, startChecks, status } = review;
  const ready = game.isSample || (local.currentGameId === game.id && Boolean(local.currentKey)) || local.status === 'error';
  useEffect(() => {
    if (!active) { started.current = null; return; }
    if (!ready || !game.moves.length || engineEnabled || variation || started.current === game.id) return;
    started.current = game.id;
    if (status === 'complete') startChecks();
    else start();
  }, [active, ready, game, engineEnabled, variation, status, start, startChecks]);
  useEffect(() => { if (openings || !Object.keys(records).length) return undefined; let live = true; loadOpeningIndex().then(index => { if (live) setOpenings(index); }, () => {}); return () => { live = false; }; }, [openings, records]);

  const phases = useMemo(() => review.status === 'complete' ? phaseSummary(review.view) : null, [review.status, review.view]);
  const marks = useMemo(() => boardMarks({ record, comment, input, lines, waiting }), [record, comment, input, lines, waiting]);
  const show = mode => { const moves = lines[mode === 'better' && lines.better.length ? 'better' : 'played']; if (moves.length) setLine({ game, ply, variation, variationPly, mode: mode === 'better' && lines.better.length ? 'better' : 'played', step: mode === 'better' ? 0 : 1, lines, record, comment }); return moves.length > 0; };
  return {
    review, records, record, comment, waiting, lines, guided, branch, marks, phases,
    plies: useMemo(() => labelPlies(game, records), [game, records]),
    nextKey: useMemo(() => nextKeyMoment(game, records, ply), [game, records, ply]),
    opening: useMemo(() => variation ? null : openingLine(openings, review.positions, records, ply), [variation, openings, review.positions, records, ply]),
    decided: useMemo(() => review.status === 'complete' && decidedEarly(review.grades.chances), [review.status, review.grades]),
    evaluationAt: at => evaluation(review.positions[at]?.result), next: evaluation(review.positions[ply]?.result),
    line: playing, showLine: show, setStep: step => setLine(value => value && { ...value, step: Math.max(0, Math.min(value.lines[value.mode].length, step)) }), setMode: mode => setLine(value => value && { ...value, mode, step: mode === 'better' ? 0 : 1 }), closeLine: () => setLine(null),
  };
}
