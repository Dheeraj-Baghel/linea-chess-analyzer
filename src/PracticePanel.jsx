import { useMemo } from 'react';
import { Play, RotateCcw, X } from 'lucide-react';
import { EXERCISE_KINDS } from './exercises.js';
import { dueExercises, practiceSession, practiceStats, weakestKinds } from './practiceStore.js';

// Saved practice in the coach dialog: what is due, what came from this game,
// and how the attempts are going. Exercises are copies kept in this browser.
export default function PracticePanel({ practice, signature, onPractice, onSession, onForget, now = Date.now() }) {
  const stats = useMemo(() => practiceStats(practice, now), [practice, now]);
  const due = useMemo(() => dueExercises(practice, now), [practice, now]);
  const here = useMemo(() => Object.values(practice.items).filter(item => item.exercise.signature === signature).sort((a, b) => a.exercise.ply - b.exercise.ply), [practice, signature]);
  const session = useMemo(() => practiceSession(practice, now), [practice, now]);
  const weakest = useMemo(() => weakestKinds(practice).find(entry => entry.failureRate > 0), [practice]);
  if (!stats.total) return null;
  const shown = [...due.slice(0, 6), ...here.filter(item => !due.slice(0, 6).includes(item)).slice(0, 4)];
  const dueIds = new Set(due.map(item => item.exercise.id));
  return <div className="practice-panel" role="group" aria-label="Practice">
    <span className="eyebrow">PRACTICE · {stats.total} SAVED</span>
    <p className="practice-summary">
      {stats.due ? `${stats.due} due now.` : 'Nothing is due now.'}
      {stats.attempted > 0 && ` First attempts solved: ${stats.firstAttemptRate}%. Latest attempts solved: ${stats.latestAttemptRate}%.`}
      {stats.learned > 0 && ` ${stats.learned} learned.`}
      {weakest && ` Most missed so far: ${EXERCISE_KINDS[weakest.kind].toLowerCase()} (${weakest.failed} of ${weakest.attempted}).`}
    </p>
    {onSession && session.length > 0 && <button className="button secondary practice-session" onClick={() => onSession(session)}><Play size={14} fill="currentColor" />Practise {session.length} due {session.length === 1 ? 'position' : 'positions'}</button>}
    <ul aria-label="Exercises">
      {shown.map(({ exercise, attempts, due: date }) => <li key={exercise.id}>
        <button className="practice-item" onClick={() => onPractice(exercise)} aria-label={`Practise the position before ${exercise.moveLabel}, ${exercise.players.white} against ${exercise.players.black}`}>
          <RotateCcw size={14} aria-hidden="true" />
          <span><strong>{exercise.moveLabel}</strong> {EXERCISE_KINDS[exercise.kind]}<small>{exercise.signature === signature ? 'This game' : `${exercise.players.white} – ${exercise.players.black}`}{attempts.length ? ` · ${attempts.length} attempt${attempts.length === 1 ? '' : 's'}` : ''}</small></span>
          <em>{dueIds.has(exercise.id) ? 'Due' : new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</em>
        </button>
        {onForget && <button className="practice-forget" aria-label={`Remove the exercise before ${exercise.moveLabel}`} onClick={() => onForget(exercise.id)}><X size={14} /></button>}
      </li>)}
    </ul>
    <small className="coach-note">Exercises are saved in this browser only. A clean solve brings one back after {'1, 3, 7, 16 and 35'} days in turn.</small>
  </div>;
}
