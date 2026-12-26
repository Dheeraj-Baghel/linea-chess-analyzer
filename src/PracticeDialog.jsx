import { useState } from 'react';
import { Modal } from './UI';
import { downloadArchive, PRACTICE_KEY } from './legacyArchive';

function readDrills() {
  let raw;
  try {
    raw = localStorage.getItem(PRACTICE_KEY);
    const items = JSON.parse(raw)?.items || {};
    return { raw, drills: Object.values(items).filter(item => typeof item?.exercise?.fen === 'string') };
  } catch {
    return { raw, error: 'Saved positions could not be read. Your data has not been changed.' };
  }
}

export default function PracticeDialog({ onClose }) {
  const [{ raw, drills, error }] = useState(readDrills);
  return <Modal title="Practice" subtitle="Saved positions and attempt history · read only" onClose={onClose} className="practice-dialog">
    {error && <p role="alert">{error}</p>}
    {drills?.length === 0 && <p>No saved positions in this browser.</p>}
    {drills?.map(({ exercise, due, attempts }, index) => <details key={index} className="saved-drill">
      <summary>{String(exercise.moveLabel || `Position ${index + 1}`)} · {String(exercise.players?.white || 'White')} vs {String(exercise.players?.black || 'Black')}</summary>
      <p>Due: {String(due || '—')} · Attempts: {Array.isArray(attempts) ? attempts.length : 0}</p>
      <code>{exercise.fen}</code>
      <p>Saved line: {Array.isArray(exercise.line) ? exercise.line.join(' ') : '—'}</p>
      <pre>{JSON.stringify(attempts, null, 2)}</pre>
    </details>)}
    <div className="modal-actions">
      {raw && <button className="button secondary" onClick={() => downloadArchive('practice', raw)}>Download saved practice</button>}
      <a className="button primary" href="/learn/gambits">Learn gambits</a>
    </div>
  </Modal>;
}
