import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { PRACTICE_KEY as ARCHIVE } from '../../legacyArchive.js';
import { gameCoach } from '../ui/mascot.js';
import { exerciseAt, previewFor } from './exercises.js';
import { PRACTICE_KEY, createPracticeStore } from './store.js';

// Merely visiting the app must not load an engine, generate exercises from an
// archive, or rewrite progress. Only add this player's settled game errors.
export function usePractice(game, screen, ply, variation) {
  const { review } = screen;
  const [shown, setShown] = useState(null);
  const [store] = useState(() => createPracticeStore());
  const progress = useSyncExternalStore(store.subscribe, store.getSnapshot);
  useEffect(() => {
    const refresh = ({ key }) => { if (!key || key === ARCHIVE || key === PRACTICE_KEY) store.load(); };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [store]);

  const { status, grades, view, special, evidence, exportRecord, gameId } = review;
  const ready = gameId === game.id && status === 'complete' && view.deep?.complete && special.status === 'complete';
  const exercises = useMemo(() => {
    if (!ready) return {};
    const signature = game.contentSignature ?? exportRecord()?.signature;
    const settled = { grades, view, special, evidence };
    const result = {}, coach = gameCoach(game);
    for (const at of Object.keys(grades.moves)) {
      const exercise = exerciseAt(game, settled, signature, Number(at));
      if (exercise) result[at] = { ...exercise, coach };
    }
    return result;
  }, [game, ready, grades, view, special, evidence, exportRecord]);
  useEffect(() => {
    if (!game.isSample && game.source?.color) store.add(Object.values(exercises).filter(e => e.color === game.source.color));
  }, [game, store, exercises]);
  const exercise = !variation && !screen.line ? exercises[ply] : null;
  const conceal = exercise && exercise.color === game.source?.color && shown !== exercise.id;
  const preview = conceal && screen.guided ? previewFor(exercise, screen.lines.played[1]) : null;
  const upcoming = exercises[ply + 1];
  return {
    store, progress, exercise, preview,
    hideArrow: Boolean(upcoming && upcoming.color === game.source?.color && shown !== upcoming.id),
    reveal() { if (exercise) setShown(exercise.id); },
  };
}
