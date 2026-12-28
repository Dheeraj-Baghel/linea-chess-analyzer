import { useEffect, useState } from 'react';
import { Modal } from '../../UI.jsx';

export default function SavedReportsDialog({ batch, onOpen, onClose }) {
  const [rows, setRows] = useState(null), [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    batch.list().then(values => { if (live) setRows(values); }, reason => {
      if (live) setError(reason.message || 'Could not read saved player reports.');
    });
    return () => { live = false; };
  }, [batch]);
  return <Modal title="Recent player reports" subtitle="Saved selections in this browser. No cloud sync." onClose={onClose} className="import-modal">
    {error && <p role="alert" className="inline-error">{error}</p>}
    <div className="local-game-list">
      {rows?.map(row => <button className="archive-game" key={row.key} onClick={() => onOpen(row.key)}>
        <span className="archive-players"><strong>{row.username} · {row.provider === 'lichess' ? 'Lichess' : 'Chess.com'} · {row.filter}</strong>
          <small>{row.selectedGames.length} selected · {row.status}</small>
          <small>{new Date(row.createdAt).toLocaleString()}</small></span><span aria-hidden="true">↗</span>
      </button>)}
      {rows?.length === 0 && <p className="archive-empty">No saved player reports yet. Import a public account and analyze up to ten games.</p>}
      {!rows && !error && <p role="status">Loading saved reports…</p>}
    </div>
    <p className="subtle-note">Opening a report checks saved reviews without starting analysis. Deleting a source game removes reports that use it.</p>
  </Modal>;
}
