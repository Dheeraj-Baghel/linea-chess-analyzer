import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';

// Keep the source book in this lazy route. The review index uses UCI, while
// the original public-domain tables already include human-readable notation.
const tables = import.meta.glob('../../vendor/chess-openings/*.tsv', {
  eager: true, query: '?raw', import: 'default',
});
const normalize = value => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f'’]/g, '').replace(/\d+\.+/g, ' ').replace(/\s+/g, ' ').trim();
const book = Object.values(tables).flatMap(table => table.trim().split(/\r?\n/).slice(1).map(row => {
  const [eco, name, pgn] = row.split('\t');
  const moves = pgn.replace(/\d+\.\s*/g, '').split(' ');
  const id = eco + '-' + moves.join('-').replaceAll('+', '');
  return { eco, name, moves, id, pgn, search: normalize([eco, name, pgn].join(' ')) };
})).sort((a, b) => a.moves.length - b.moves.length || a.name.localeCompare(b.name));
const batch = 48;

export default function Openings({ base, id, Link, go, LinePlayer }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(batch);
  const entry = book.find(item => item.id === id);
  const results = useMemo(() => {
    const term = normalize(query);
    return book.filter(item => item.search.includes(term));
  }, [query]);
  useEffect(() => {
    document.title = (entry?.name || 'Openings') + ' · Linea Learn';
  }, [entry]);

  if (id) return <article className="lesson">
    <Link className="lesson-back" to={base} go={go}><ArrowLeft size={15} />All openings</Link>
    {entry ? <OpeningLine key={id} entry={entry} LinePlayer={LinePlayer} />
      : <h1>Opening not found</h1>}
  </article>;

  return <>
    <header className="learn-hero">
      <span className="learn-eyebrow">LEARN / OPENINGS</span>
      <h1>Chess openings</h1>
      <p>Find a position by name, ECO code or moves. Pick a line to play it through from either side.</p>
    </header>
    <div className="learn-tools">
      <label className="learn-search"><Search size={18} aria-hidden="true" />
        <input type="search" aria-label="Search openings" placeholder="Try Sicilian, B90 or e4 c5"
          value={query} onChange={event => { setQuery(event.target.value); setLimit(batch); window.scrollTo(0, 0); }} />
      </label>
    </div>
    <p className="learn-result" role="status">{results.length.toLocaleString('en-US')} of {book.length.toLocaleString('en-US')} lines · Shortest first</p>
    {results.length ? <ul className="gambit-grid">
      {results.slice(0, limit).map(item => <li key={item.id}>
        <Link className="gambit-card ready" to={base + '/' + item.id} go={go}>
          <span className="gambit-meta"><b>{item.eco}</b></span>
          <strong>{item.name}</strong>
          <span className="gambit-moves">{item.pgn}</span>
        </Link>
      </li>)}
    </ul> : <p className="learn-empty">No matching openings. Try fewer moves or a shorter name.</p>}
    {limit < results.length && <div className="lesson-actions">
      <button type="button" className="button secondary" onClick={() => setLimit(limit + batch)}>Show more openings</button>
    </div>}
    <p className="learn-credit">Names and moves from the public-domain Lichess chess openings collection.</p>
  </>;
}

function OpeningLine({ entry, LinePlayer }) {
  const [current, setStep] = useState(entry.moves.length);
  const [flipped, setFlipped] = useState(false);
  return <>
    <header className="lesson-head">
      <div><span className="learn-eyebrow">OPENINGS / {entry.eco}</span><h1>{entry.name}</h1></div>
      <button type="button" className="button secondary" onClick={() => setFlipped(!flipped)}>Flip board</button>
    </header>
    <LinePlayer sans={entry.moves} current={current} setStep={setStep} flipped={flipped}>
      <h2 className="lesson-line-title">{current % 2 ? 'Black' : 'White'} to move</h2>
    </LinePlayer>
  </>;
}
