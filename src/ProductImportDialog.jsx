import { useState } from 'react';
import { FileText, Search, Swords } from 'lucide-react';
import { Modal } from './UI';
import ImportContent from './ImportContent';
import { normalizeUsername } from './chesscom';
import { normalizeLichessUsername } from './lichess';

const sources = [
  ['chesscom', 'Chess.com', <img src="/chesscom.png" alt="" />],
  ['lichess', 'Lichess', <img src="/lichess.png" alt="" />],
  ['pgn', 'PGN game', <FileText size={21} aria-hidden="true" />],
  ['secondary', 'Game link / FEN', <Swords size={21} aria-hidden="true" />],
];

export default function ProductImportDialog({ imports, onBrowse, onClose }) {
  const source = imports.state.productSource, username = imports.state.productUsername;
  const setSource = value => imports.store.setProductDraft({ productSource: value }), setUsername = value => imports.store.setProductDraft({ productUsername: value });
  const [error, setError] = useState('');
  const provider = source === 'lichess' ? 'Lichess' : 'Chess.com';
  return <Modal title="Bring your games." subtitle="Public games, your own analysis. No login or ownership verification." onClose={onClose} className="import-modal">
    <div className="import-source-cards">{sources.map(([key, label, icon]) => (
      <button key={key} aria-pressed={source === key} className={source === key ? 'chosen' : ''} onClick={() => { setSource(key); setError(''); if (key === 'pgn') imports.store.setTab('pgn'); }}>
        <span className="source-icon">{icon}</span>{label}
      </button>
    ))}</div>
    {['chesscom', 'lichess'].includes(source) ? <form className="player-search" onSubmit={event => { event.preventDefault(); try { const name = source === 'chesscom' ? normalizeUsername(username) : normalizeLichessUsername(username); onBrowse(source, name); } catch (reason) { setError(reason.message); } }}>
      <div className="player-input">
        <Search size={18} aria-hidden="true" />
        <input id="provider-username" aria-label={provider + ' username'} aria-describedby="player-hint"
          autoComplete="off" autoCapitalize="none" spellCheck={false} value={username}
          onChange={event => { setUsername(event.target.value); setError(''); }}
          placeholder={source === 'lichess' ? 'lichess.org username' : 'Chess.com username'} />
      </div>
      <p id="player-hint" className="subtle-note">Find up to 10 recent Rapid, Blitz or Bullet games.</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="modal-actions">
        <button className="button primary" type="submit">Find recent games</button>
      </div>
    </form> : <ImportContent imports={imports} />}
  </Modal>;
}
