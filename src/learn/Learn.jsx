import LibraryTitle from './LibraryTitle';
import { moveKeyTarget } from '../moveKeys.js';
import { StandaloneHeader } from '../SiteHeader';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, Check, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Eye, Lightbulb, RotateCcw, LayoutGrid, List, Search, X } from 'lucide-react';
import Board from '../Board';
import { readDisplaySettings } from '../displaySettings';
import { PIECE_NAMES } from '../chess';
import catalogue from './gambits/catalogue.json';
import { loadLesson } from './gambits/registry.js';
import { CHAPTER_KINDS, chapterMoves, chapterNote, evaluationText, judgeMove, learnerPlies, lessonProgress, moveText, readProgress, recordProgress, replay, writeProgress } from './lessonModel.js';
import './learn.css';
import { Diagram, Spotlight } from './Spotlight';

// Learn > Gambits. Shared with the glossary. The explorer lists the whole
// catalogue; LessonPage is a reusable player driven entirely by lesson data, and
// each lesson (with its engine results) is its own chunk, fetched when opened.
const BASE = '/gambits';
const WordsPage = lazy(()=>import('../review/glossary/WordsPage.jsx'));
const Openings = lazy(() => import('./Openings.jsx'));
const OPENINGS = '/openings';
const WORDS = '/glossary';
const plain = text => text.toLowerCase().replace(/['’]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const noop = () => {};
const sideName = side => side === 'w' ? 'White' : 'Black';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function usePath() {
  const [path, setPath] = useState(() => location.pathname);
  useEffect(() => { const sync = () => setPath(location.pathname); window.addEventListener('popstate', sync); return () => window.removeEventListener('popstate', sync); }, []);
  const go = useCallback(next => { if (next !== location.pathname) history.pushState(null, '', next); setPath(next); window.scrollTo(0, 0); }, []);
  return [path, go];
}
// Internal links keep normal link behaviour (open in new tab, copy address).
function Link({ to, go, children, ...props }) {
  return <a href={to} onClick={event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return; event.preventDefault(); go(to); }} {...props}>{children}</a>;
}
function lessonIdFromPath(path, base) {
  const slug = path.slice(base.length + 1);
  try { return decodeURIComponent(slug); }
  catch { return slug; } // A malformed bookmark should reach the normal missing-lesson view.
}

export default function Learn() {
  const [path, go] = usePath();
  const openings = path === OPENINGS || path.startsWith(`${OPENINGS}/`);
  const words = path===WORDS || path.startsWith(`${WORDS}/`);
  const [progress, setProgress] = useState(() => readProgress());
  const update = useCallback((lessonId, change) => setProgress(current => { const next = recordProgress(current, lessonId, change); writeProgress(next); return next; }), []);
  const [filters, setFilters] = useState({ query: '', side: 'explore', limit: 20 });
  const id = path.startsWith(BASE + '/') ? lessonIdFromPath(path, BASE) : null;
  const entry = id ? catalogue.entries.find(item => item.id === id) : null;
  // { id, lesson, evaluations } once loaded; { id, failed } if the download failed.
  const [loaded, setLoaded] = useState(null);
  const lessonId = entry?.lesson || null;
  useEffect(() => {
    if (!lessonId) return undefined;
    let live = true;
    loadLesson(lessonId).then(result => { if (live) setLoaded(result ? { id: lessonId, ...result } : { id: lessonId, failed: true }); }, () => { if (live) setLoaded({ id: lessonId, failed: true }); });
    return () => { live = false; };
  }, [lessonId]);
  const ready = loaded?.id === lessonId ? loaded : null, lesson = ready?.lesson || null;
  useEffect(() => { if(!words && !openings) document.title = entry ? `${entry.name} · Linea Learn` : 'Gambits · Linea Learn'; }, [entry,words,openings]);
  return <>
    <a className="skip-link" href="#learn-main">Skip to content</a>
    <StandaloneHeader path={path} go={go} />
    <div className="learn">
    <main id="learn-main" tabIndex={-1}>
      {openings ? <Suspense fallback={<p role="status">Loading openings…</p>}>
        <Openings base={OPENINGS} id={lessonIdFromPath(path, OPENINGS)} go={go} Link={Link} LessonPage={LessonPage} progress={progress} update={update} />
      </Suspense> : words ? <Suspense fallback={<p role="status">Opening chess words…</p>}>
        <WordsPage id={lessonIdFromPath(path, WORDS)} go={go} Link={Link} />
      </Suspense> : !id ? <Explorer go={go} progress={progress} filters={filters} setFilters={setFilters} />
        : lesson ? <LessonPage key={lesson.id} lesson={lesson} evaluations={ready.evaluations} go={go} saved={progress.lessons[lesson.id]} percent={lessonProgress(lesson, progress).percent} update={update} />
          : lessonId ? <LessonWait entry={entry} go={go} failed={Boolean(ready?.failed)} />
            : <Planned entry={entry} go={go} />}
    </main>
    </div>
  </>;
}

const gambits = new Map(catalogue.entries.map(entry => [entry.id, entry]));
const features = [
  ['kings-gambit', 'e5', [
    'White occupies the center and clears a diagonal for the bishop on f1.',
    'Black controls d4 with the e5 pawn. White can attack that pawn immediately.',
    'White offers the f-pawn to pull Black away from the center. After exf4, Nf3 stops a queen check on h4.',
  ]],
  ['budapest-gambit', 'd4', [
    'White takes space on d4 and controls e5.',
    'Black develops a knight and makes it harder for White to play e4.',
    'White controls d5 with a second pawn, but the c-pawn no longer has the option of supporting d4 from c3.',
    'Black offers the e-pawn to break up White’s center. After dxe5, Ng4 attacks the pawn immediately.',
  ]],
  ['danish-gambit', 'd4', [
    'White opens lines for the queen and the light-squared bishop.',
    'Black meets White in the center and puts d4 under attack.',
    'White pushes d4 anyway, inviting Black to open the center.',
    'Black takes on d4. Recapturing with the queen would let Black develop with Nc6 and attack her.',
    'White offers another pawn. After dxc3, White can regain a pawn with Nxc3 or offer one more with Bc4.',
  ]],
].map(([id, target, notes]) => ({ item: gambits.get(id), target, notes }));

const picks = [
  ['evans-gambit', 'Lure the bishop to b4, then play c3 to chase it and prepare d4.'],
  ['budapest-gambit', 'Give up the e-pawn to draw White’s d-pawn away from the center.'],
  ['danish-gambit', 'Trade pawns for open diagonals and fast development.'],
  ['kings-gambit', 'Challenge e5 with the f-pawn at the cost of king safety.'],
  ['benko-gambit', 'Open the a- and b-files for long-term pressure on the queenside.'],
  ['queens-gambit', 'Tempt Black to give up a central pawn for a flank pawn.'],
  ['smith-morra-gambit', 'After cxd4, offer c3 to open files for the rooks.'],
  ['stafford-gambit', 'Invite a knight trade on c6 to free both bishops and target f2.'],
  ['scotch-gambit', 'Develop the bishop toward f7 before taking back the pawn on d4.'],
].map(([id, idea]) => ({ item: gambits.get(id), idea }));

function Explorer({ go, progress, filters, setFilters }) {
  const { query, side, limit } = filters;
  const exploring = side === 'explore' && !query.trim();
  const active = side === 'explore' && !exploring ? 'all' : side;
  const total = catalogue.entries.length;
  const shown = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean);
    return catalogue.entries.filter(entry => {
      if (active !== 'all' && active !== 'explore' && entry.side !== active) return false;
      const text = plain(`${entry.name} ${entry.eco} ${entry.parent || ''} ${entry.moves.join(' ')} ${moveText(entry.moves)}`);
      return words.every(word => text.includes(word));
    });
  }, [query, active]);
  function status(item) {
    const done = lessonProgress(item.summary, progress, item.id).percent;
    return done ? `${done}% done` : 'Lesson ready';
  }
  return <div className="gl-home op-library gambit-library">
    <LibraryTitle section="Gambits" count={total + ' lessons'} lead="Chess" emphasis="gambits"
      randomLabel="Random gambit" onRandom={() => go(BASE + '/' + catalogue.entries[Math.floor(Math.random() * total)].id)} />
    <div className="gl-tools">
      <div className="gl-tabs" role="group" aria-label="Side that offers the gambit">
        {[['explore', 'Explore'], ['all', 'All'], ['w', 'White'], ['b', 'Black']].map(([key, label]) =>
          <button type="button" key={key} aria-pressed={active === key}
            onClick={() => setFilters({ side: key, query: key === 'explore' ? '' : query, limit: 20 })}>
            {key === 'explore' && <LayoutGrid size={16} />}
            {key === 'all' && <List size={17} />}
            {label}
          </button>)}
      </div>
      <div className="gl-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" aria-label="Search gambits by name, opening, code or moves"
          placeholder="Name, ECO code or moves" value={query} autoComplete="off" spellCheck={false}
          onChange={event => setFilters({ ...filters, query: event.target.value, limit: 20 })} />
        {query && <button aria-label="Clear search" onClick={() => setFilters({ ...filters, query: '', limit: 20 })}><X size={16} /></button>}
      </div>
    </div>
    {exploring && <Spotlight subject="gambit" features={features} Link={Link} go={go} base={BASE} />}
    <div className={exploring ? 'sr-only' : 'op-count'}><span className="learn-result" role="status">{shown.length === total ? `${total} gambits in the library` : `${shown.length} of ${total} gambits`}</span></div>
    {exploring ? <ul className="op-picks">
      {picks.map(({ item, idea }) => <li key={item.id}>
        <Link to={BASE + '/' + item.id} go={go}>
          <Diagram item={item} />
          <div>
            <small>{item.eco} · {sideName(item.side)}</small>
            <h2>{item.name}</h2>
            <p>{idea}</p>
            {progress.lessons[item.id] && <small>{status(item)}</small>}
          </div>
        </Link>
      </li>)}
    </ul> : shown.length ? <ul className="op-lines">
      {shown.slice(0, limit).map(item => <li key={item.id}>
        <Link className="gambit-card op-row" to={BASE + '/' + item.id} go={go}>
          <small>{item.eco}</small>
          <div>
            <h2>{item.name}</h2>
            <div className="gambit-moves">{moveText(item.moves)}</div>
            <small>{sideName(item.side)} · {item.parent && item.parent + ' · '}{status(item)}</small>
          </div>
          <ChevronRight size={18} />
        </Link>
      </li>)}
    </ul> : <p className="learn-empty">No matches. Try another side, a name like Evans or moves like e4 e5 f4.</p>}
    {!exploring && limit < shown.length && <div className="lesson-actions">
      <button type="button" className="button secondary" onClick={() => setFilters({ ...filters, limit: limit + 20 })}>Show more gambits</button>
    </div>}
    <p className="learn-credit">Gambit names and moves from the public-domain Lichess chess openings collection.</p>
  </div>;
}

// Shown for the moment a lesson chunk takes to arrive, or if it cannot be fetched.
function LessonWait({ entry, go, failed }) {
  return <section className="lesson-planned">
    <Link className="lesson-back" to={BASE} go={go}><ArrowLeft size={15} aria-hidden="true" />All gambits</Link>
    <h1>{entry.name}</h1>
    {failed ? <p role="alert">This lesson could not be loaded. Check your connection and <a href={`${BASE}/${entry.id}`}>try again</a>.</p> : <p role="status" className="lesson-loading">Loading the lesson…</p>}
  </section>;
}

function Planned({ entry, go }) {
  const positions = useMemo(() => entry ? replay(entry.moves) : null, [entry]);
  return <section className="lesson-planned">
    <Link className="lesson-back" to={BASE} go={go}><ArrowLeft size={15} aria-hidden="true" />All gambits</Link>
    {entry ? <>
      <h1>{entry.name}</h1>
      <p>{moveText(entry.moves)} · {entry.eco} · {sideName(entry.side)} gambit</p>
      <div className="lesson-layout"><LessonBoard fen={positions.at(-1).fen} lastMove={positions.at(-1).move} flipped={entry.side === 'b'} />
        <div className="lesson-panel"><p role="status">This lesson is planned and not written yet. The position after the gambit is shown on the board.</p></div></div>
    </> : <><h1>Gambit not found</h1><p role="alert">There is no gambit at this address.</p></>}
  </section>;
}

function LessonBoard({ fen, lastMove, flipped, onMove, marks, resetKey, demonstration }) {
  const [settings] = useState(readDisplaySettings);
  const chess = useMemo(() => new Chess(fen), [fen]);
  return <div className="learn-board"><Board chess={chess} flipped={flipped} settings={settings} lastMove={lastMove} feedback={null} annotations={[]} explanationMarks={marks || []}
    explanationArrows={demonstration ? [{ ...demonstration, tone: 'good', type: 'move', label: demonstration.san }] : []}
    onAnnotate={noop} mode="move" tool="free" ink="" engineArrows={[]} onMove={onMove || noop} announce={noop} resetKey={resetKey} onInteraction={noop} /></div>;
}
function Evaluation({ evaluations, id }) {
  const result = evaluations?.positions[id];
  if (!result) return null;
  return <p className="lesson-eval"><b>Stockfish</b> {evaluationText(result)}{result.depth ? ` at depth ${result.depth}` : ''} <span>(from White’s side; {evaluations.engine}, checked when the lesson was written)</span></p>;
}

const TABS = [['overview', 'Overview'], ['lines', 'Lines'], ['practice', 'Practice'], ['quiz', 'Quiz']];
function LessonPage({ lesson, evaluations, go, saved, percent, update, OpeningOverview }) {
  const [tab, setTab] = useState('overview');
  const [chapter, setChapter] = useState(lesson.chapters[0].id);
  const study = id => {
    setChapter(id);
    setTab('lines');
    window.scrollTo(0, 0);
  };
  const tabs = useRef(null);
  const key = event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const index = TABS.findIndex(item => item[0] === tab);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
    event.preventDefault(); setTab(TABS[next][0]); tabs.current.querySelectorAll('[role="tab"]')[next].focus();
  };
  return <article className="lesson">
    <Link className="lesson-back" to={lesson.opening ? OPENINGS : BASE} go={go}><ArrowLeft size={15} aria-hidden="true" />{lesson.opening ? 'All openings' : 'All gambits'}</Link>
    <header className="lesson-head">
      <div><span className="learn-eyebrow">{lesson.eco} · {lesson.opening ? 'OPENING' : sideName(lesson.side).toUpperCase() + ' GAMBIT'}</span><h1>{lesson.name}</h1>
        {(!lesson.opening || tab === 'overview' || tab === 'lines') && <p>{lesson.tagline}</p>}</div>
      <div className="lesson-progress"><progress value={percent} max={100} aria-label="Lesson progress" /><span>{percent}% complete</span></div>
    </header>
    <div className="lesson-tabs" role="tablist" aria-label="Lesson sections" ref={tabs} onKeyDown={key}>
      {TABS.map(([id, label]) => <button type="button" role="tab" key={id} id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{label}</button>)}
    </div>
    <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
      {tab === 'overview' && (OpeningOverview
        ? <OpeningOverview study={study} Link={Link} go={go} base={OPENINGS} LinePlayer={LinePlayer} lesson={lesson} setTab={setTab} />
        : <Overview lesson={lesson} evaluations={evaluations} setTab={setTab} />)}
      {tab === 'lines' && <Lines chapterId={chapter} setChapterId={setChapter} lesson={lesson} evaluations={evaluations} read={saved?.chapters || {}} onRead={id => update(lesson.id, current => { current.chapters[id] = true; return current; })} />}
      {tab === 'practice' && <Practice lesson={lesson} solved={saved?.practice || {}} onSolved={(id, clean) => update(lesson.id, current => { current.practice[id] = { solved: true, clean: clean || Boolean(current.practice[id]?.clean) }; return current; })} />}
      {tab === 'quiz' && <Quiz lesson={lesson} best={saved?.quiz?.best ?? null} onScore={score => update(lesson.id, current => { current.quiz = { best: Math.max(score, current.quiz?.best || 0), total: lesson.quiz.length }; return current; })} />}
    </div>
  </article>;
}

function Overview({ lesson, evaluations, setTab }) {
  const positions = useMemo(() => replay(lesson.setup), [lesson]);
  return <div className="lesson-layout">
    <LessonBoard fen={positions.at(-1).fen} lastMove={positions.at(-1).move} flipped={lesson.side === 'b'} />
    <div className="lesson-panel">
      <p className="lesson-setup">{moveText(lesson.setup)}</p>
      {lesson.idea.map(text => <p key={text}>{text}</p>)}
      <Evaluation evaluations={evaluations} id="setup" />
      <div className="lesson-pair">
        <section><h2>What you get</h2><ul>{lesson.compensation.map(text => <li key={text}>{text}</li>)}</ul></section>
        <section><h2>What can go wrong</h2><ul>{lesson.risks.map(text => <li key={text}>{text}</li>)}</ul></section>
      </div>
      <div className="lesson-actions"><button type="button" className="button primary" onClick={() => setTab('lines')}>Study the lines</button><button type="button" className="button secondary" onClick={() => setTab('practice')}>Practice on the board</button></div>
      <section className="lesson-sources"><h2>Sources</h2><ul>{lesson.sources.map(source => <li key={source.label}>{source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a> : source.label}</li>)}</ul>
        <p>The explanations are written for Linea. Move orders follow the sources above; every move is checked for legality and every assessment against the engine.</p></section>
    </div>
  </div>;
}

function PlanNotes({ strategy }) {
  return <div className="lesson-pair">
    {strategy.plans.map(plan => <section key={plan.title}><h2>{plan.title}’s plan</h2>
      {plan.theme && <p className="opening-theme">{plan.theme}</p>}
      <ul>{plan.ideas.map(idea => <li key={idea}>{idea}</li>)}</ul>
    </section>)}
  </div>;
}

function Lines({ lesson, chapterId, setChapterId, evaluations, read, onRead }) {
  const chapter = lesson.chapters.find(item => item.id === chapterId);
  const sans = useMemo(() => chapterMoves(chapter), [chapter]);
  const start = lesson.opening ? chapter.start || 0 : lesson.setup.length;
  const [step, setStep] = useState(start);
  const last = sans.length, current = Math.min(step, last);
  const choose = id => { setChapterId(id); setStep(lesson.opening ? lesson.chapters.find(item => item.id === id).start || 0 : start); };
  const reached = current === last;
  useEffect(() => { if (reached && !read[chapter.id]) onRead(chapter.id); }, [reached, chapter.id, read, onRead]);
  const note = current ? chapterNote(chapter, current - 1) : '';
  return <LinePlayer sans={sans} current={current} setStep={setStep} flipped={lesson.side === 'b'}
    setupLength={chapter.start ?? lesson.setup.length} note={note}
    verdict={reached && <div className="lesson-verdict"><p>{chapter.verdict.text}</p><Evaluation evaluations={evaluations} id={chapter.id} /></div>}>
      <div className="lesson-chapters" role="group" aria-label="Lines in this lesson">
        {lesson.chapters.map(item => <button type="button" key={item.id} aria-pressed={item.id === chapterId} onClick={() => choose(item.id)}>
          <span className={`chapter-kind kind-${item.kind}`}>{CHAPTER_KINDS[item.kind]}</span><span>{item.title}</span>{read[item.id] && <Check size={15} aria-label="Studied" />}
        </button>)}
      </div>
      <h2 className="lesson-line-title">{chapter.title}</h2>
      <p className="lesson-summary">{chapter.summary}</p>
      {chapter.id === 'plan' && lesson.strategy && <PlanNotes strategy={lesson.strategy} />}
  </LinePlayer>;
}

function LinePlayer({ sans, current, setStep, flipped, setupLength = 0, note, verdict, children }) {
  const positions = useMemo(() => replay(sans), [sans]);
  const last = sans.length, reached = current === last;
  const key = event => {
    const next = moveKeyTarget(event, current, last);
    if (next === null) return;
    event.preventDefault(); setStep(next);
  };
  return <div className="lesson-layout interactive" onKeyDown={key}>
    <LessonBoard fen={positions[current].fen} lastMove={positions[current].move} flipped={flipped} demonstration={positions[current].move} />
    <div className="lesson-panel">
      {children}
      <ol className="lesson-moves" aria-label="Moves of this line">
        {sans.map((san, index) => <li key={index} className={index % 2 ? 'black' : 'white'}>{index % 2 === 0 && <span className="move-number">{index / 2 + 1}.</span>}
          <button type="button" aria-current={current === index + 1 ? 'step' : undefined} className={index < setupLength ? 'setup' : ''} onClick={() => setStep(index + 1)}>{san}</button></li>)}
      </ol>
      <div className="lesson-note" aria-live="polite">
        {current === 0 ? <p>The starting position. Step forward to follow the line.</p> : <p><b>{Math.ceil(current / 2)}{current % 2 ? '.' : '...'} {sans[current - 1]}</b>{note ? ` — ${note}` : ''}</p>}
        {verdict}
      </div>
      <div className="lesson-transport" role="group" aria-label="Step through the line">
        {/* aria-disabled, not disabled: a disabled button drops focus, and the arrow keys would stop working at either end. */}
        <button type="button" aria-label="First position" aria-disabled={!current} onClick={() => setStep(0)}><ChevronFirst size={20} /></button>
        <button type="button" aria-label="Previous move" aria-disabled={!current} onClick={() => setStep(Math.max(0, current - 1))}><ChevronLeft size={20} /></button>
        <span>{current} / {last}</span>
        <button type="button" aria-label="Next move" aria-disabled={reached} onClick={() => setStep(Math.min(last, current + 1))}><ChevronRight size={20} /></button>
        <button type="button" aria-label="Last position" aria-disabled={reached} onClick={() => setStep(last)}><ChevronLast size={20} /></button>
      </div>
      <p className="lesson-keys">← / → step through moves. ↑ / ↓ or Home / End jump to the start or end.</p>
    </div>
  </div>;
}

function Practice({ lesson, solved, onSolved }) {
  const [exerciseId, setExerciseId] = useState(lesson.practice[0].id);
  const exercise = lesson.practice.find(item => item.id === exerciseId);
  const positions = useMemo(() => replay(exercise.moves), [exercise]);
  const plies = useMemo(() => learnerPlies(exercise), [exercise]);
  // `shown` is how many moves of the line are on the board. It is the learner's
  // turn when `shown` is one of their plies; otherwise the reply is on its way.
  const [shown, setShown] = useState(exercise.start), [hint, setHint] = useState(0), [help, setHelp] = useState(false), [tries, setTries] = useState(0), [feedback, setFeedback] = useState(null), [resetKey, setResetKey] = useState(0);
  const timer = useRef(null);
  const restart = id => { clearTimeout(timer.current); const next = lesson.practice.find(item => item.id === id); setExerciseId(id); setShown(next.start); setHint(0); setHelp(false); setTries(0); setFeedback(null); setResetKey(value => value + 1); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const finished = shown >= exercise.moves.length, myTurn = !finished && plies.includes(shown);
  const done = useRef(false);
  useEffect(() => { if (finished && !done.current) { done.current = true; onSolved(exercise.id, !help && tries === 0); } if (!finished) done.current = false; }, [finished, exercise.id, help, tries, onSolved]);
  const advance = ply => {
    setHint(0); setShown(ply + 1);
    if (ply + 1 < exercise.moves.length) timer.current = setTimeout(() => setShown(ply + 2), reducedMotion() ? 0 : 550);
  };
  const play = (from, to) => {
    if (!myTurn || hint === 3) return;
    const board = new Chess(positions[shown].fen);
    const move = board.moves({ verbose: true }).find(item => item.from === from && item.to === to && (!item.promotion || item.promotion === 'q'));
    if (!move) return;
    const result = judgeMove(exercise, shown, move.san);
    if (result === 'correct') { setFeedback({ tone: 'good', square: to, text: shown === exercise.moves.length - 1 ? `${move.san} — that completes the exercise.` : `${move.san} is right.` }); advance(shown); }
    else { setTries(value => value + 1); setResetKey(value => value + 1); setFeedback(result === 'playable' ? { tone: 'note', text: `${move.san} is a good move too, but this exercise follows another line. Look for a different move.` } : { tone: 'bad', square: to, text: lesson.opening ? `${move.san} is legal, but this line uses a different move. Try again or ask for a hint.` : `${move.san} is not the move here. Try again, or ask for a hint.` }); }
  };
  const expected = myTurn ? positions[shown + 1].move : null;
  const revealing = myTurn && hint === 3;
  const marks = myTurn && hint >= 2 ? [{ square: expected.from, tone: 'key', label: 'Piece to move' }] : [];
  if (revealing) marks.push({ square: expected.to, tone: 'good', label: 'Destination' });
  if (!revealing && feedback?.square && (feedback.tone === 'bad' || positions[shown].move?.to === feedback.square)) {
    marks.push({ square: feedback.square, tone: feedback.tone === 'bad' ? 'danger' : 'good', label: feedback.tone === 'bad' ? 'Try another square' : 'Correct move' });
  }
  const demonstrate = () => {
    setHelp(true);
    setHint(3);
    setResetKey(value => value + 1);
    setFeedback({ tone: 'note', text: `The move is ${expected.san}. ${expected.from} to ${expected.to}.` });
    timer.current = setTimeout(() => advance(shown), 1800);
  };
  return <div className="lesson-layout interactive">
    <LessonBoard fen={positions[shown].fen} lastMove={positions[shown].move} flipped={exercise.side === 'b'} onMove={play} marks={marks} resetKey={resetKey} demonstration={revealing ? expected : null} />
    <div className="lesson-panel">
      <div className="lesson-chapters" role="group" aria-label="Exercises">
        {lesson.practice.map(item => <button type="button" key={item.id} aria-pressed={item.id === exerciseId} onClick={() => restart(item.id)}>
          <span className={`chapter-kind side-${item.side}`}>As {sideName(item.side)}</span><span>{item.title}</span>{solved[item.id]?.solved && <Check size={15} aria-label="Solved" />}
        </button>)}
      </div>
      <h2 className="lesson-line-title">{exercise.title}</h2>
      <p className="lesson-summary">{exercise.goal}</p>
      <p className="practice-turn">{finished ? 'Exercise complete.' : revealing ? 'Watch the move' : myTurn ? `Your move as ${sideName(exercise.side)}. Move ${plies.indexOf(shown) + 1} of ${plies.length}.` : `${sideName(exercise.side === 'w' ? 'b' : 'w')} is replying…`}</p>
      <div className={`practice-feedback ${feedback?.tone || ''}`} role="status" aria-live="polite">
        {feedback && <p>{feedback.text}</p>}
        {myTurn && !revealing && hint >= 1 && <p><b>Hint.</b> {exercise.hints[shown]}</p>}
        {myTurn && hint === 2 && <p>Move the {PIECE_NAMES[expected.piece]} on {expected.from}.</p>}
        {finished && exercise.explanation && <p>{exercise.explanation}</p>}
        {finished && <p>{help || tries ? 'Solved with help. Run it again to do it clean.' : 'Solved first time, without hints.'}</p>}
      </div>
      <div className="lesson-actions">
        {myTurn && hint < 2 && <button type="button" className="button secondary" onClick={() => { setFeedback(null); setHint(hint + 1); setHelp(true); }}><Lightbulb size={16} aria-hidden="true" />{hint ? 'Another hint' : 'Hint'}</button>}
        {myTurn && <button type="button" className="button secondary" disabled={revealing} onClick={demonstrate}><Eye size={16} aria-hidden="true" />{revealing ? 'Showing move…' : 'Show the move'}</button>}
        <button type="button" className={`button ${finished ? 'primary' : 'secondary'}`} onClick={() => restart(exercise.id)}><RotateCcw size={16} aria-hidden="true" />{finished ? 'Run it again' : 'Restart'}</button>
        {finished && lesson.practice.find(item => item.id !== exercise.id && !solved[item.id]?.solved) && <button type="button" className="button secondary" onClick={() => restart(lesson.practice.find(item => item.id !== exercise.id && !solved[item.id]?.solved).id)}>Next exercise</button>}
      </div>
      <p className="lesson-keys">Tap or click a piece, then its square, or drag it. With the keyboard: focus the board, hold Alt and use the arrow keys to move between squares, Enter to select.</p>
    </div>
  </div>;
}

function Quiz({ lesson, best, onScore }) {
  const [answers, setAnswers] = useState({});
  const positions = useMemo(() => replay(lesson.setup), [lesson]);
  const answered = Object.keys(answers).length, complete = answered === lesson.quiz.length;
  const score = lesson.quiz.filter((item, index) => answers[index] === item.answer).length;
  const reported = useRef(false);
  useEffect(() => { if (complete && !reported.current) { reported.current = true; onScore(score); } if (!complete) reported.current = false; }, [complete, score, onScore]);
  return <div className="lesson-layout">
    <LessonBoard fen={positions.at(-1).fen} lastMove={positions.at(-1).move} flipped={lesson.side === 'b'} />
    <div className="lesson-panel">
      <p className="lesson-summary">{lesson.quiz.length} questions on {lesson.opening ? 'this opening' : 'the ideas of this gambit'}.{best !== null && ` Best score so far: ${best} of ${lesson.quiz.length}.`}</p>
      <ol className="lesson-quiz">
        {lesson.quiz.map((item, index) => { const chosen = answers[index], locked = chosen !== undefined;
          return <li key={item.q}><fieldset disabled={locked}><legend>{item.q}</legend>
            {item.options.map((option, choice) => <button type="button" key={option} aria-pressed={chosen === choice} className={locked ? choice === item.answer ? 'right' : chosen === choice ? 'wrong' : '' : ''} onClick={() => setAnswers(current => ({ ...current, [index]: choice }))}>{option}</button>)}
          </fieldset>
          <div role="status" aria-live="polite">{locked && <p className={`quiz-why ${chosen === item.answer ? 'right' : 'wrong'}`}><b>{chosen === item.answer ? 'Correct.' : `Not quite. The answer is “${item.options[item.answer]}”.`}</b> {item.why}</p>}</div></li>; })}
      </ol>
      <div role="status" aria-live="polite">{complete && <p className="quiz-score">You scored {score} of {lesson.quiz.length}.</p>}</div>
      {answered > 0 && <div className="lesson-actions"><button type="button" className="button secondary" onClick={() => setAnswers({})}><RotateCcw size={16} aria-hidden="true" />Retake the quiz</button></div>}
    </div>
  </div>;
}
