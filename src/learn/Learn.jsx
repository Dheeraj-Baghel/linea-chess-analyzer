

import { StandaloneHeader } from '../SiteHeader';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, Check, Eye, Lightbulb, RotateCcw } from 'lucide-react';
import Board from '../Board';
import { readDisplaySettings } from '../displaySettings';
import { PIECE_NAMES } from '../chess';
import catalogue from './gambits/catalogue.json';
import { loadLesson } from './gambits/registry.js';
import { judgeMove, learnerPlies, lessonProgress, moveText, readProgress, recordProgress, replay, writeProgress } from './lessonModel.js';
import './learn.css';
const Explorer = lazy(() => import('./GambitLibrary.jsx'));

// Learn > Gambits. Shared with the glossary. The explorer lists the whole
// catalogue; LessonPage is a reusable player driven entirely by lesson data, and
// each lesson (with its engine results) is its own chunk, fetched when opened.
const BASE = '/gambits';
const GambitStudio = lazy(() => import('./GambitStudio.jsx'));
const WordsPage = lazy(()=>import('../review/glossary/WordsPage.jsx'));
const Openings = lazy(() => import('./Openings.jsx'));
const OPENINGS = '/openings';
const WORDS = '/glossary';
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
        <Openings base={OPENINGS} id={lessonIdFromPath(path, OPENINGS)} go={go} Link={Link} progress={progress} update={update} />
      </Suspense> : words ? <Suspense fallback={<p role="status">Opening chess words…</p>}>
        <WordsPage id={lessonIdFromPath(path, WORDS)} go={go} Link={Link} />
      </Suspense> : !id ? <Suspense fallback={<p role="status">Loading gambits…</p>}><Explorer Link={Link} go={go} progress={progress} filters={filters} setFilters={setFilters} /></Suspense>
        : lesson ? <Suspense fallback={<p role="status">Loading the lesson…</p>}><GambitStudio Link={Link} parent={entry.parent} key={lesson.id} lesson={lesson} evaluations={ready.evaluations} go={go} saved={progress.lessons[lesson.id]} percent={lessonProgress(lesson, progress).percent} update={update} /></Suspense>
          : lessonId ? <LessonWait entry={entry} go={go} failed={Boolean(ready?.failed)} />
            : <Planned entry={entry} go={go} />}
    </main>
    </div>
  </>;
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

export function LessonBoard({ fen, lastMove, flipped, onMove, marks, resetKey, demonstration }) {
  const [settings] = useState(readDisplaySettings);
  const chess = useMemo(() => new Chess(fen), [fen]);
  return <div className="learn-board"><Board chess={chess} flipped={flipped} settings={settings} lastMove={lastMove} feedback={null} annotations={[]} explanationMarks={marks || []}
    explanationArrows={demonstration ? [{ ...demonstration, tone: 'good', type: 'move', label: demonstration.san }] : []}
    onAnnotate={noop} mode="move" tool="free" ink="" engineArrows={[]} onMove={onMove || noop} announce={noop} resetKey={resetKey} onInteraction={noop} /></div>;
}
export function Practice({ lesson, solved, onSolved }) {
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

export function Quiz({ lesson, best, onScore }) {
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
