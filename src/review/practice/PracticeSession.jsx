import { SiteLogo } from '../../SiteHeader.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, ArrowLeftRight, ChevronRight, Eye, Lightbulb, RotateCcw } from 'lucide-react';
import Board, { Piece } from '../../Board.jsx';
import { PromotionDialog } from '../../UI.jsx';
import { moveLabel, uciMove } from '../../chess.js';
import { gameCoach } from '../ui/mascot.js';
import { checkAttempt, prepareExercise } from './check.js';
import { hintsFor, KINDS, legalMove } from './exercises.js';
import './practice.css';

const sideName = color => color === 'w' ? 'White' : 'Black';

function Player({ color, players }) {
  return <div className="drill-player"><Piece piece={{ type: 'k', color }} />
    <strong>{players[color === 'w' ? 'white' : 'black']}</strong><span>{sideName(color)}</span>
  </div>;
}

// No solution data, including accessibility hints, enters the board until
// this attempt is over. Playback has its own, single next-move arrow.
export function answerMarks(verdict,step,selected,best) {
  if (step !== null || !selected || !(verdict?.solved || verdict?.status === 'revealed')) return [];
  const exact = selected.lan === best.uci;
  return [{square:selected.to, tone:exact ? 'good' : 'active', label:exact ? 'better square' : 'sound solution'}];
}

function solution(exercise) {
  const chess = new Chess(exercise.fen), moves = [];
  for (const step of exercise.line ?? [exercise.best.uci]) {
    try {
      const move = chess.move(uciMove(step));
      moves.push({ ...move, number: Number(move.before.split(' ')[5]) });
    } catch { break; }
  }
  return moves;
}

// A separate board rather than a new game or a saved variation: the recorded
// ply, marks, engine evidence and even an existing unsaved branch stay put.
function Exercise({ item, coordinator, practice, settings, appearance, index, total, onNext, onClose, back }) {
  const [exercise, setExercise] = useState(null), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  const [verdict, setVerdict] = useState(null), [attempt, setAttempt] = useState(null), [step, setStep] = useState(null);
  const [announcement, announce] = useState(''), [promotion, setPromotion] = useState(null);
  const [flipped, setFlipped] = useState(item.color === 'b');
  const priorHints = useRef(0);
  const [hints, setHints] = useState(0), [tries, setTries] = useState(0);
  const title = useRef(null), pending = useRef(null), finished = useRef(false);
  const line = useMemo(() => exercise ? solution(exercise) : [], [exercise]);
  const coach = useMemo(() => item.coach || gameCoach({ initialFen: item.fen }), [item]);

  useEffect(() => {
    title.current?.focus();
    const controller = new AbortController();
    pending.current = controller;
    prepareExercise(item, coordinator, controller.signal).then(value => {
      if (controller.signal.aborted) return;
      if (value) setExercise(value);
      else setError('The new review no longer finds a better move here. Your saved position is unchanged.');
    }).catch(reason => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [item, coordinator, retry]);

  const done = verdict?.solved || verdict?.status === 'revealed';
  const finish = (solved, revealed, count) => {
    if (finished.current) return;
    finished.current = true;
    practice.store.record(exercise, { solved, revealed, hints: Math.max(hints, priorHints.current), tries: count });
  };
  const restart = () => {
    setAttempt(null); setVerdict(null); setStep(null); setPromotion(null);
    // Reset the display without forgetting help already used in this attempt.
    priorHints.current = Math.max(priorHints.current, hints);
    setHints(0); setMarks([]); announce('Exercise restarted.');
    title.current?.focus();
  };
  const exit = () => {
    if (exercise && tries && verdict?.status === 'again') finish(false, false, tries);
    onClose(done);
  };
  useEffect(() => {
    const key = event => {
      if (event.defaultPrevented || promotion) return;
      if (event.key === 'Escape') { event.preventDefault(); exit(); }
      if ((step !== null || verdict?.status === 'revealed') && !event.altKey && ['ArrowRight', 'ArrowLeft'].includes(event.key)) {
        event.preventDefault(); setStep(Math.min(line.length, Math.max(0, (step ?? 1) + (event.key === 'ArrowRight' ? 1 : -1))));
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const play = async (from, to, promote = '') => {
    if (!exercise || verdict) return;
    if (!promote && new Chess(exercise.fen).moves({ square: from, verbose: true }).some(m => m.to === to && m.promotion)) {
      setPromotion({ from, to }); return;
    }
    const uci = from + to + promote, move = legalMove(exercise.fen, uci);
    if (!move) return;
    const { signal } = pending.current;
    setAttempt(move); setVerdict({ status: 'checking', title: 'Checking your move…', text: move.san });
    try {
      const result = await checkAttempt(exercise, uci, coordinator, signal);
      if (signal.aborted) return;
      if (result.status !== 'unknown') setTries(tries + 1);
      setVerdict(result);
      if (result.solved) finish(true, false, tries + 1);
    } catch (reason) {
      if (!signal.aborted) setVerdict({ status: 'unknown', title: 'No verdict', text: reason.message || 'The engine stopped. Try again.' });
    }
  };
  const reveal = () => {
    finish(false, true, tries); setAttempt(line[0]);
    setVerdict({ status: 'revealed', title: 'The answer', text: `The engine’s move was ${exercise.best.san}.` });
  };
  const selected = step === null ? attempt : line[step - 1];
  const board = useMemo(() => exercise && new Chess(selected?.after || exercise.fen), [exercise, selected]);
  const top = flipped ? 'w' : 'b', next = step === null ? null : line[step];
  const [marks, setMarks] = useState([]);
  return <main className="drill-page">
    <header className="drill-header">
      <SiteLogo />
      <button className="text-button" aria-label={back} onClick={exit}><ArrowLeft size={16} /><span>{back}</span></button>
      <span className="eyebrow">PRACTICE · {index + 1} / {total}</span>
      <button type="button" className="text-button drill-restart" aria-label="Restart exercise" title="Restart exercise"
        disabled={!exercise || verdict?.status === 'checking'} onClick={restart}><RotateCcw size={17}/><span>Restart</span></button>
      {appearance}
    </header>
    <h1 tabIndex={-1} className="sr-only" ref={title}>Try this position again · {item.moveLabel}</h1>
    {!exercise ? <div className="product-empty"><p role="status">{error || 'Checking the saved position…'}</p>
      {error && <button className="text-button" onClick={() => { setError(''); setRetry(n => n + 1); }}>Check again</button>}
      {error && onNext && <button className="button secondary" onClick={onNext}>Next exercise</button>}
    </div> : <div className="drill-layout">
      <section className="drill-board" aria-label="Practice board">
        <Player color={top} players={exercise.players} />
        <div inert={Boolean(verdict)}>
          <Board chess={board} flipped={flipped} settings={settings} lastMove={selected} mode="move" annotations={marks}
            explanationMarks={answerMarks(verdict,step,selected,exercise.best)}
            onAnnotate={mark => setMarks(old => old.some(m => m.from === mark.from && m.to === mark.to)
              ? old.filter(m => m.from !== mark.from || m.to !== mark.to) : [...old, mark])} ink="var(--annotation-fern)"
            engineArrows={next ? [{ from: next.from, to: next.to, illustrative: true, explanationKind: 'alternative', label: next.san }] : []}
            announce={announce} onMove={play} onInteraction={() => {}} />
        </div>
        <div className="drill-bottom"><Player color={flipped ? 'b' : 'w'} players={exercise.players} />
          <button className="icon-button" title="Flip board" aria-label="Flip board" onClick={() => setFlipped(value => !value)}><ArrowLeftRight size={17} /></button>
        </div>
        <span className="sr-only" aria-live="polite">{announcement}</span>
      </section>
      <section className="drill-panel" aria-label="Try this position again" data-retry-status={verdict?.status || 'asking'}>
        <div className="coach-stage">
          <img className="coach-portrait" src={`/mascot/coach-${coach}.webp`} alt="" />
          <div className="gr-card commentary-box">
            <p className="variation-review-context">TRY AGAIN · {KINDS[exercise.kind]}</p>
            <div aria-live="polite" aria-atomic="true">
              <h2>{verdict?.title || 'Your move'}</h2>
              <p className="gr-text">{verdict?.text || `${sideName(exercise.color)} to move. Find a better move than ${exercise.played.san}.`}</p>
            </div>
            {tries > 0 && <small>Attempt {tries}</small>}
          </div>
        </div>
        {!done && hints > 0 && <ol className="drill-hints" aria-live="polite">{hintsFor(exercise).slice(0, hints).map(h => <li key={h}>{h}</li>)}</ol>}
        <div className="drill-actions">
          {!verdict && hints < 3 && <button className="button secondary" onClick={() => setHints(n => n + 1)}><Lightbulb size={16} />{hints ? 'Another hint' : 'Hint'}</button>}
          {!done && verdict && verdict.status !== 'checking' && <button className="button primary" onClick={() => { setAttempt(null); setVerdict(null); setMarks([]); }}><RotateCcw size={15} />Try again</button>}
          {!done && verdict?.status !== 'checking' && <button className="button secondary" onClick={reveal}><Eye size={16} />Show the answer</button>}
          {done && onNext && <button className="button primary" onClick={onNext}>Next exercise<ChevronRight size={16} /></button>}
          {done && !onNext && <button className="button primary" onClick={exit}>{back}</button>}
        </div>
        {done && line.length > 0 && <div className="drill-line" role="group" aria-label="Suggested line">
          <p className="subtle-note">The engine’s line · step through the moves</p>
          <button aria-pressed={step === 0} onClick={() => setStep(0)}>Start</button>
          {line.map((move, i) => <button key={i} aria-pressed={step === i + 1 || (step === null && i === 0 && selected?.lan === move.lan)} onClick={() => setStep(i + 1)}>{moveLabel(move)}</button>)}
        </div>}
        {practice.progress.error && <p className="inline-error" role="alert">{practice.progress.error}</p>}
      </section>
    </div>}
    {promotion && <PromotionDialog color={exercise.color} style={settings.pieces} onChoose={piece => { setPromotion(null); play(promotion.from, promotion.to, piece); }} onClose={() => setPromotion(null)} />}
  </main>;
}

export default function PracticeSession({ queue, ...props }) {
  const [index, setIndex] = useState(0);
  return <Exercise key={index} item={queue[index]} index={index} total={queue.length}
    onNext={index + 1 < queue.length ? () => setIndex(i => i + 1) : null} {...props} />;
}
