import { ArrowLeft, Eye, Lightbulb, RotateCcw } from 'lucide-react';
import { EXERCISE_KINDS, exerciseHints, exercisePrompt } from './exercises.js';

// Some WebKit configurations skip buttons on Tab. Keep the inner steps
// reachable in both directions without trapping focus at either end.
function stepAction(event) {
  if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
  const actions = [...event.currentTarget.querySelectorAll('button:enabled')];
  const next = actions[actions.indexOf(event.target) + (event.shiftKey ? -1 : 1)];
  if (next) { event.preventDefault(); next.focus(); }
}

// The exercise shown in the coach card while a position is being tried again.
// Before a move is made it asks the question and offers hints; afterwards it
// gives the verdict above the live review of the attempted move.
export default function RetryCard({ session, verdict, onHint, onAgain, onReveal, onExit, onNext }) {
  const { exercise, hints, tries, revealed } = session, clues = exerciseHints(exercise).slice(0, hints);
  const done = Boolean(verdict?.solved) || revealed;
  return <section className="retry-card" role="region" aria-label="Try this position again" data-retry-status={revealed ? 'revealed' : verdict?.status || 'asking'}>
    <p className="retry-context">TRY AGAIN <span>{EXERCISE_KINDS[exercise.kind]}</span>{tries > 0 && <span>Attempt {tries}</span>}</p>
    <div aria-live="polite" aria-atomic="true">
      <h3>{revealed ? 'The answer' : verdict ? verdict.title : 'Your move'}</h3>
      <p className="retry-text">{revealed ? `The engine’s move was ${exercise.best.san}. Play through the line, then try the position again another day.` : verdict ? verdict.text : exercisePrompt(exercise)}</p>
    </div>
    {!verdict && !revealed && clues.length > 0 && <ol className="retry-hints" aria-label="Hints">{clues.map(clue => <li key={clue}>{clue}</li>)}</ol>}
    <div className="retry-actions" onKeyDown={stepAction}>
      {!verdict && !revealed && hints < 3 && <button className="button secondary" onClick={onHint}><Lightbulb size={15} />{hints ? 'Another hint' : 'Hint'}</button>}
      {verdict && !done && verdict.status !== 'checking' && <button className="button primary" onClick={onAgain}><RotateCcw size={15} />Try again</button>}
      {!done && <button className="button secondary" onClick={onReveal}><Eye size={15} />Show the answer</button>}
      {done && onNext && <button className="button primary" onClick={onNext}>Next exercise</button>}
      <button className={`button ${done && !onNext ? 'primary' : 'secondary'}`} onClick={onExit}><ArrowLeft size={15} />{session.own ? 'Back to the review' : 'Close the exercise'}</button>
    </div>
  </section>;
}
