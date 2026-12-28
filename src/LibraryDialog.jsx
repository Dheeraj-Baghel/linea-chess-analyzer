import { useState } from 'react';
import { Trash2, FolderOpen } from 'lucide-react';
import { downloadArchive, savedEvidence } from './legacyArchive';
import { Modal } from './UI';

function clearInsights() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('linea-career', 1);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => request.result.createObjectStore('months');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('months', 'readwrite');
      tx.objectStore('months').clear();
      tx.onabort = () => reject(tx.error || new Error('Could not clear cached months.'));
      tx.oncomplete = () => {
        try { sessionStorage.removeItem('linea-insights-view'); } catch { /* Optional session storage. */ }
        resolve();
      };
      db.close();
    };
  });
}

const prompts = {
  all: 'Delete games, saved reviews, selections and player reports? Practice and Insights will be kept.',
  insights: 'Clear cached Insights months, saved complete reports, and the resume shortcut in this tab? Open reports in other tabs may keep their data.',
  practice: 'Delete all saved practice positions and progress? Your game library and Insights will be kept.',
};

export default function LibraryDialog({ local, offlineNotice, onClose, clearPractice, onReports }) {
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const exportSaved = async () => {
    try {
      const archive = await savedEvidence(local.library);
      if (!Object.values(archive).some(rows => rows.length)) { setNotice('No saved reports or review evidence in this browser.'); return; }
      downloadArchive('archive', archive);
      setNotice('Saved reports and review evidence downloaded.');
    } catch (reason) { setError(reason.message); }
  };
  const remove = async () => {
    setBusy(true);
    try {
      setError('');
      setNotice('');
      if (confirm === 'all') await local.clear();
      else if (confirm === 'insights') { await clearInsights(); setNotice('Cached Insights cleared.'); }
      else if (confirm === 'practice') { clearPractice(); setNotice('Saved practice cleared.'); }
      else await local.remove(confirm);
      setConfirm(null);
    }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  return <Modal title="Recent local games" subtitle="Saved on this device, in this browser only. No login or cloud sync." onClose={onClose} className="import-modal">
    <p className="subtle-note">Browser settings can clear these saves. Keep a PGN or review-evidence export for a portable copy. Display preferences are separate.</p>
    <p role="status" className="subtle-note">{offlineNotice}</p>
    {local.error && <p role="alert" className="inline-error">{local.error}</p>}
    {error && <p role="alert" className="inline-error">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {local.notice && <p role="status" className="subtle-note">{local.notice}</p>}
    <div className="local-game-list" aria-label="Saved Linea games">
      {local.games.map(game => <div className="local-game-row" key={game.key}>
        <button className="archive-game" onClick={() => local.openSaved(game.key)}><FolderOpen size={18} /><span className="sr-only">Open saved </span><span className="archive-players"><strong>{game.players.w} <span>vs</span> {game.players.b}</strong><small>{game.kind === 'position' ? 'Position only' : `${game.plies} plies · ${game.result}`} · {game.source?.provider || 'PGN/FEN'}</small><small>Opened {new Date(game.lastOpenedAt).toLocaleString()}</small></span></button>
        <button className="icon-button" aria-label={`Delete saved ${game.players.w} versus ${game.players.b}`} onClick={() => setConfirm(game.key)}><Trash2 size={17} /></button>
      </div>)}
      {!local.games.length && <p className="archive-empty">{local.status === 'loading' ? 'Loading local library…' : local.error ? 'Local saves could not be read. Your open board is unchanged.' : 'No games saved yet. Import a game or position to keep it here.'}</p>}
    </div>
    {confirm && <section className="local-delete-confirm" aria-label="Confirm local deletion">
      <p>{prompts[confirm] || 'Delete this game and its saved reviews and dependent reports?'}</p>
      <p className="subtle-note">Display preferences are kept. This cannot be undone.</p>
      <div className="modal-actions">
        <button className="button secondary" disabled={busy} onClick={() => setConfirm(null)}>Keep saves</button>
        <button className="button primary" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete local data'}</button>
      </div>
    </section>}
    {!confirm && <div className="modal-actions">
      <button className="button secondary" onClick={onReports}>Recent player reports</button>
      <button className="button secondary" onClick={exportSaved}>Download saved reports and evidence</button>
      {local.error && <button className="button secondary" onClick={() => local.retry()}>Retry local storage</button>}
      <button className="button secondary" disabled={busy} onClick={() => setConfirm('all')}>Clear game library</button>
      <button className="button secondary" disabled={busy} onClick={() => setConfirm('insights')}>Clear cached Insights</button>
      <button className="button secondary" disabled={busy} onClick={() => setConfirm('practice')}>Clear saved practice</button>
    </div>}
  </Modal>;
}
