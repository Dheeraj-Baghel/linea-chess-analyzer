import LibraryTitle from './LibraryTitle';
import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, LayoutGrid, List, Search, X } from 'lucide-react';
import { Diagram, Spotlight } from './Spotlight';
import { buildStrategy } from './openingStrategy.js';
import data from './openingStudies.json?raw';
import { openingLesson } from './openingLesson.js';
import { chapterNote, lessonProgress } from './lessonModel.js';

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
  const id = eco + '-' + moves.join('-').replaceAll('+', '').replaceAll('#', '-mate');
  return { eco, name, moves, id, pgn, search: normalize([eco, name, pgn].join(' ')) };
})).sort((a, b) => a.moves.length - b.moves.length || a.name.localeCompare(b.name));
const studies = JSON.parse(data);
const batch = 16;
const features = [
  ['Italian Game', 'f7', [
    'White takes space in the center and opens the diagonal for the bishop on f1.',
    'Black matches White in the center and controls d4 with the e5 pawn.',
    'The knight develops with a threat. Black now has to decide how to protect e5.',
    'Black defends e5 and brings the knight into play to control d4.',
    'The bishop aims at f7, the one pawn guarded only by the king. White is also ready to castle.',
  ]],
  ["Queen's Gambit", 'd5', [
    'The queen supports the pawn on d4, giving White a firm foothold in the center.',
    'Black plants a pawn on d5 to keep White from building a broad center with e4.',
    'White offers a wing pawn for a central pawn. If Black takes, White can build a big center with e4.',
  ]],
  ['French Defense', 'e4', [
    'White stakes a claim to the center and gives the light-squared bishop a way out.',
    'Black prepares d5. The price is a smaller diagonal for the bishop on c8.',
    'White puts two pawns side by side, controlling four squares on the fifth rank.',
    'Black challenges e4. If White pushes to e5, Black can strike at the base of the pawn chain with c5.',
  ]],
].map(([name, target, notes]) => ({ item: book.find(row => row.name === name && row.moves.length === notes.length), target, notes }));

const picks = [
  ['Sicilian Defense', 'Fight for d4 from the flank and create an uneven pawn structure.'],
  ['Ruy Lopez', 'Put pressure on the knight that protects the e5 pawn.'],
  ["Queen's Gambit", 'Offer the c-pawn to draw Black away from the center.'],
  ['Caro-Kann Defense', 'Prepare d5 while keeping the bishop on c8 free.'],
  ['Italian Game', 'Target f7 with the bishop and get ready to castle.'],
  ["King's Indian Defense", 'Let White take space, then challenge the center with e5 or c5.'],
  ['English Opening', 'Control d5 with a wing pawn and keep the central pawns flexible.'],
  ['Scotch Game', 'Open the center early to give your pieces active squares.'],
  ['Réti Opening', 'Attack d5 with a pawn after developing the king’s knight.'],
].map(([name, idea]) => ({ item: book.find(row => row.name === name), idea }));

const summary = { chapters: ['line', 'plan', 'trap', 'defend'], practice: ['w', 'b', 'punish', 'avoid'], quiz: 3 };

export default function Openings({ base, id, Link, go, LessonPage, progress, update }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(batch);
  const [filter, setFilter] = useState('Explore');
  const entry = book.find(item => item.id === id);
  const results = useMemo(() => {
    const term = normalize(query);
    return book.filter(item => item.search.includes(term) &&
      (filter === 'Explore' || filter === 'All lines' || item.moves[0] === filter));
  }, [query, filter]);
  useEffect(() => {
    document.title = (entry?.name || 'Openings') + ' · Linea Learn';
  }, [entry]);

  const lesson = useMemo(() => {
    if (!entry) return null;
    const baseLesson = openingLesson(entry, book);
    const strategy = buildStrategy(baseLesson, studies[entry.moves.join(' ')]);
    return { ...baseLesson, strategy, chapters: [...baseLesson.chapters, ...strategy.chapters],
      practice: [...baseLesson.practice, ...strategy.practice] };
  }, [entry]);
  if (lesson) return <LessonPage key={id} lesson={lesson} go={go} saved={progress.lessons[lesson.id]}
    percent={lessonProgress(lesson, progress).percent} update={update} OpeningOverview={OpeningOverview} />;
  if (id) return <article className="lesson">
    <Link className="lesson-back" to={base} go={go}>All openings</Link>
    <h1>Opening not found</h1>
  </article>;

  const exploring = filter === 'Explore' && !normalize(query);
  function completion(item) {
    const key = 'opening:' + item.id;
    return progress.lessons[key] ? lessonProgress(summary, progress, key).percent : 0;
  }
  return <div className="gl-home op-library">
    <LibraryTitle section="Openings" count={book.length.toLocaleString('en-US') + ' lines'} lead="Chess" emphasis="openings"
      randomLabel="Random opening" onRandom={() => go(base + '/' + book[Math.floor(Math.random() * book.length)].id)} />
    <div className="gl-tools">
      <div className="gl-tabs" role="group" aria-label="Browse openings">
        {['Explore', 'All lines', 'e4', 'd4', 'c4', 'Nf3'].map(value =>
          <button key={value} type="button" aria-pressed={value === (normalize(query) && filter === 'Explore' ? 'All lines' : filter)}
            onClick={() => {
              setFilter(value);
              setLimit(batch);
              if (value === 'Explore') setQuery('');
            }}>
              {value === 'Explore' && <LayoutGrid size={16} />}
              {value === 'All lines' && <List size={17} />}
              {value.length <= 3 ? '1. ' : ''}{value}
            </button>)}
      </div>
      <div className="gl-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" aria-label="Search openings" placeholder="Name, ECO code or moves"
          value={query} onChange={event => { setQuery(event.target.value); setLimit(batch); }} />
        {query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={16} /></button>}
      </div>
    </div>
    {exploring && <Spotlight subject="opening" features={features} Link={Link} go={go} base={base} />}
    <div className={exploring ? 'sr-only' : 'op-count'}><span className="learn-result" role="status">{results.length.toLocaleString('en-US')} lines{exploring ? ' in the library' : ' · Shortest first'}</span></div>
    {exploring ? <ul className="op-picks">
      {picks.map(({item, idea}) => <li key={item.id}>
        <Link to={base + '/' + item.id} go={go}>
          <Diagram item={item} />
          <div>
            <small>{item.eco}{completion(item) > 0 && ' · ' + completion(item) + '% done'}</small>
            <h2>{item.name}</h2>
            <p>{idea}</p>
          </div>
        </Link>
      </li>)}
    </ul> : results.length ? <ul className="op-lines">
      {results.slice(0, limit).map(item => <li key={item.id}>
        <Link className="gambit-card op-row" to={base + '/' + item.id} go={go}>
          <small>{item.eco}</small>
          <div><strong>{item.name}</strong>
            <div className="gambit-moves">{item.pgn}</div>
            {completion(item) > 0 && <small>{completion(item)}% done</small>}
          </div>
          <ChevronRight size={18} />
        </Link>
      </li>)}
    </ul> : <p className="learn-empty">No matches. Try a shorter name or change the first move.</p>}
    {!exploring && limit < results.length && <div className="lesson-actions">
      <button type="button" className="button secondary" onClick={() => setLimit(limit + batch)}>Show more openings</button>
    </div>}
    <p className="learn-credit">Names and moves from the public-domain Lichess chess openings collection.</p>
  </div>;
}

function OpeningOverview({ lesson, study, setTab, LinePlayer, Link, go, base }) {
  const [current, setStep] = useState(lesson.setup.length);
  const [flipped, setFlipped] = useState(false);
  return <LinePlayer sans={lesson.setup} current={current} setStep={setStep} flipped={flipped}
    note={current ? chapterNote(lesson.chapters[0], current - 1) : ''}>
    <h2 className="lesson-line-title">{lesson.focus === lesson.setup.length ? 'Opening idea' : 'Starting plan'}</h2>
    <p className="lesson-summary">{lesson.idea}</p>
    <div className="lesson-actions">
      <button type="button" className="button primary" onClick={() => study('line')}>Study the line</button>
      <button type="button" className="button secondary" onClick={() => setTab('practice')}>Practice on the board</button>
      <button type="button" className="button secondary" onClick={() => setFlipped(!flipped)}>Flip board</button>
    </div>
    <section className="opening-guide">
      <h3>Strategy</h3>
      {lesson.strategy.plans.map(plan => <p key={plan.title}><b>{plan.title}</b> · {plan.ideas[0]}</p>)}
      <button type="button" className="button secondary" onClick={() => study('plan')}>Compare plans</button>
      <h3>{lesson.strategy.title}</h3>
      <p>{lesson.strategy.warning}</p>
      <div className="lesson-actions">
        <button type="button" className="button secondary" onClick={() => study('trap')}>Play the trap</button>
        <button type="button" className="button secondary" onClick={() => study('defend')}>Avoid the trap</button>
      </div>
      <small>Stockfish 19 Lite · Depth 12. These examples illustrate one line of play. Other moves may work too.</small>
    </section>
    {lesson.branches.length > 0 && <div className="opening-branches">
      <h3>Explore continuations</h3>
      {lesson.branches.map(row => <Link key={row.id} to={base + '/' + row.id} go={go}>
        <b>{row.moves[lesson.setup.length]}</b> {row.name}
      </Link>)}
    </div>}
  </LinePlayer>;
}
