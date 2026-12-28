import { useState } from 'react';
import { Play, RotateCcw, Target, Upload, X } from 'lucide-react';
import { downloadArchive } from '../../legacyArchive.js';
import { KINDS } from './exercises.js';
import { practiceList } from './schedule.js';
import './practice.css';

function ProgressNotice({ store, progress }) {
  return <>
    {progress.notice && <p role="status" className="subtle-note">{progress.notice}</p>}
    {progress.error && <p role="alert" className="inline-error">{progress.error} <button className="text-button" onClick={store.retry}>Retry saving</button></p>}
  </>;
}

export default function PracticePanel({ practice, onImport, onStart }) {
  const { store, progress } = practice, [limit, setLimit] = useState(8);
  const { rows, due, tried, first, learned } = practiceList(progress.items, Date.now());
  const session = due.slice(0, 5).map(item => item.exercise);
  return <>
    <ProgressNotice store={store} progress={progress} />
    {!rows.length ? <div className="practice-start">
      <Target size={32} aria-hidden="true" />
      <h3>Find a better move</h3>
      <p>Review a game and choose your side. Linea saves mistakes you can practise. You can also try a position directly from a coach comment.</p>
      <button className="button primary" onClick={onImport}><Upload size={16} />Import a game</button>
    </div> : <div className="practice-panel" role="group" aria-label="Practice positions">
      <span className="eyebrow">PRACTICE · {rows.length} SAVED</span>
      <p className="practice-summary">{due.length ? `${due.length} due now.` : 'Nothing is due now.'}
        {tried > 0 && ` ${first} of ${tried} solved on the first try without hints.`}
        {learned > 0 && ` ${learned} learned.`}</p>
      {session.length > 0 && <button className="button primary practice-session" onClick={() => onStart(session)}>
        <Play size={14} fill="currentColor" />Practise {session.length} due {session.length === 1 ? 'position' : 'positions'}
      </button>}
      <ul aria-label="Exercises">{rows.slice(0, limit).map(({ exercise, attempts, due: date }, index) => <li key={exercise.id}>
        <button className="practice-item" onClick={() => onStart([exercise])}>
          <RotateCcw size={14} aria-hidden="true" />
          <span><strong>{exercise.moveLabel}</strong>{exercise.archived ? 'Older position' : KINDS[exercise.kind]}
            <small>{exercise.players.white} – {exercise.players.black}{attempts.length ? ` · ${attempts.length} attempt${attempts.length === 1 ? '' : 's'}` : ''}</small>
          </span>
          <em>{index < due.length ? 'Due' : new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</em>
        </button>
        <button className="icon-button practice-forget" aria-label={`Remove the exercise before ${exercise.moveLabel}`} onClick={() => store.forget(exercise.id)}><X size={15} /></button>
      </li>)}</ul>
      {rows.length > limit && <button className="text-button" onClick={() => setLimit(value => value + 8)}>Show more positions</button>}
      <p className="subtle-note">Solving without a hint on your first try increases the interval. Revealed answers return tomorrow.</p>
    </div>}
    <div className="modal-actions">
      {(rows.length > 0 || progress.unsaved) && <button className="button secondary" onClick={() => downloadArchive('practice', store.exportData())}>Download saved practice</button>}
      {progress.archive != null && <button className="text-button" onClick={() => downloadArchive('practice-archive', progress.archive)}>Download original practice archive</button>}
      <a className="text-button" href="/learn/gambits">Learn gambits</a>
    </div>
  </>;
}
