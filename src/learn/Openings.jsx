import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';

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
const batch = 48;
const summary = { chapters: ['line', 'plan', 'trap', 'defend'], practice: ['w', 'b', 'punish', 'avoid'], quiz: 3 };

export default function Openings({ base, id, Link, go, LessonPage, progress, update }) {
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

  return <>
    <header className="learn-hero">
      <span className="learn-eyebrow">LEARN / OPENINGS</span>
      <h1>Chess openings</h1>
      <p>Find a position by name, ECO code or moves. Compare plans for both sides, spot tactical traps and practice the replies on the board.</p>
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
          <span className="gambit-status">{progress.lessons['opening:' + item.id]
            ? lessonProgress(summary, progress, 'opening:' + item.id).percent + '% done'
            : 'Strategy · Traps · Practice'}</span>
        </Link>
      </li>)}
    </ul> : <p className="learn-empty">No matching openings. Try fewer moves or a shorter name.</p>}
    {limit < results.length && <div className="lesson-actions">
      <button type="button" className="button secondary" onClick={() => setLimit(limit + batch)}>Show more openings</button>
    </div>}
    <p className="learn-credit">Names and moves from the public-domain Lichess chess openings collection.</p>
  </>;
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
