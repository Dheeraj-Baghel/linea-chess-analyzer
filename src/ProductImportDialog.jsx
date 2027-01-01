import { useEffect, useRef, useState } from 'react';
import { FileText, Search, Link2, Lock, ShieldCheck, Zap } from 'lucide-react';
import { Modal } from './UI';
import ImportContent from './ImportContent';
import { normalizeUsername } from './chesscom';
import { normalizeLichessUsername } from './lichess';

// "Review my game" import popup, restyled to the user's 22 Oct 2026 mockup:
// 2x2 source cards with icons + sublabels, prefixed username field, full-width
// yellow submit and a three-point trust footer. Accessible names of source buttons,
// the username label and the submit button are unchanged (existing tests rely on them).
const SOURCES = [
  ['chesscom', 'Chess.com', 'Public games', 'chesscom'],
  ['lichess', 'Lichess', 'Public games', 'lichess'],
  ['pgn', 'PGN game', 'Paste, upload or FEN', 'pgn'],
  ['link', 'Game link', 'Chess.com or Lichess', 'link'],
];
function SourceIcon({ kind }) {
  if (kind === 'chesscom') return <span className="src-icon chesscom" aria-hidden="true"><img src="/icons/sources/chesscom.svg" alt="" width="32" height="32" decoding="async" /></span>;
  if (kind === 'lichess') return <span className="src-icon lichess" aria-hidden="true"><img src="/icons/sources/lichess.svg" alt="" width="32" height="32" decoding="async" /></span>;
  if (kind === 'pgn') return <span className="src-icon" aria-hidden="true"><FileText size={20} /></span>;
  return <span className="src-icon" aria-hidden="true"><Link2 size={20} /></span>;
}

function GameLinkForm({ imports }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  const input = useRef(null);
  useEffect(() => {
    input.current.focus();
    return () => pending.current?.abort();
  }, []);

  function edit(text) {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setValue(text);
    setError('');
  }

  async function open(text) {
    if (pending.current) return;
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setError('');
    try {
      await imports.openLink(text.trim(), request.signal);
    } catch (reason) {
      if (!request.signal.aborted) setError(reason.message);
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return <form className="import-username-form" noValidate onSubmit={event => { event.preventDefault(); open(value); }}>
    <label className="field-label" htmlFor="game-link">Game link</label>
    <div className="prefixed-input">
      <Link2 size={18} aria-hidden="true" />
      <input ref={input} id="game-link" type="url" enterKeyHint="go" autoComplete="off" autoCapitalize="none" spellCheck={false}
        placeholder="Paste a Chess.com or Lichess link" value={value} aria-describedby="link-status" aria-invalid={!!error}
        onChange={event => edit(event.target.value)}
        onPaste={event => {
          const text = event.clipboardData.getData('text/plain').trim();
          if (!text) return;
          event.preventDefault();
          edit(text);
          open(text);
        }} />
    </div>
    <p id="link-status" role="status" className={error ? 'form-error' : 'subtle-note'}>
      {error || (busy ? 'Opening game review…' : 'Paste a completed public game link or type it and press Enter.')}
    </p>
  </form>;
}

export default function ProductImportDialog({ imports, onBrowse, onClose }) {
  const source = imports.state.productSource, username = imports.state.productUsername;
  const setSource = value => imports.store.setProductDraft({ productSource: value }), setUsername = value => imports.store.setProductDraft({ productUsername: value });
  const [error, setError] = useState('');
  const provider = source === 'lichess' ? 'Lichess' : 'Chess.com';
  return <Modal title="Bring your games." subtitle="Import your games and get insights from your own analysis." onClose={onClose} className="import-modal import-modal-v2">
    <div className="import-source-cards" role="group" aria-label="Import source">{SOURCES.map(([key, label, sub, icon]) => <button type="button" key={key} aria-pressed={source === key} className={source === key ? 'chosen' : ''} onClick={() => { setSource(key); setError(''); if (key === 'pgn') imports.store.setTab('pgn'); }}><SourceIcon kind={icon} /><span className="src-text"><strong>{label}</strong><small aria-hidden="true">{sub}</small></span>{source === key && <span className="src-check" aria-hidden="true">✓</span>}</button>)}</div>
    {['chesscom', 'lichess'].includes(source) ? <form className="import-username-form" onSubmit={event => { event.preventDefault(); try { const name = source === 'chesscom' ? normalizeUsername(username) : normalizeLichessUsername(username); onBrowse(source, name); } catch (reason) { setError(reason.message); } }}>
      <label className="field-label" htmlFor="provider-username">{provider} username</label>
      <div className="prefixed-input"><Search size={18} aria-hidden="true" /><input id="provider-username" autoComplete="off" autoCapitalize="none" spellCheck={false} value={username} onChange={event => setUsername(event.target.value)} placeholder="Enter username" /></div>
      <p className="subtle-note">Find up to 10 recent Rapid, Blitz or Bullet games.</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <button className="button primary import-submit" type="submit"><span>Find recent games</span></button>
    </form> : source === 'link' ? <GameLinkForm imports={imports} /> : <ImportContent imports={imports} />}
    <ul className="import-trust" aria-label="Privacy">
      <li><Lock size={16} aria-hidden="true" /><span><strong>No login</strong><small>You stay in control</small></span></li>
      <li><ShieldCheck size={16} aria-hidden="true" /><span><strong>Private</strong><small>Your data stays in this browser</small></span></li>
      <li><Zap size={16} aria-hidden="true" /><span><strong>Runs locally</strong><small>Analysis on your device</small></span></li>
    </ul>
    <p className="subtle-note">Linea is independent and is not affiliated with Chess.com or Lichess.</p>
  </Modal>;
}
