// Development-only recording view for the existing opening lesson clip.
import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import Board, { EvaluationBar } from './Board';
import { DEFAULT_DISPLAY_SETTINGS } from './displaySettings';

const SETTINGS = { ...DEFAULT_DISPLAY_SETTINGS, sound: false };
const noop = () => {};
// Advances a step index on a fixed timeline (ms offsets), then loops.
function useTimeline(steps, total) {
  const [step, setStep] = useState(0), [cycle, setCycle] = useState(0);
  useEffect(() => {
    // Recording hook: wall-clock start of each loop, so the recorder can trim exactly one cycle.
    (window.__demoCycles ||= []).push(Date.now());
    const timers = steps.map((at, index) => setTimeout(() => setStep(index), at));
    timers.push(setTimeout(() => { setStep(0); setCycle(c => c + 1); }, total));
    return () => timers.forEach(clearTimeout);
  }, [cycle]); // eslint-disable-line react-hooks/exhaustive-deps
  return step;
}
function replay(fen, sans) { const chess = new Chess(fen); const moves = sans.map(san => chess.move(san)); return { chess, last: moves.at(-1) || null }; }
function DemoBoard({ fen, sans, marks = [], label, line }) {
  const { chess, last } = useMemo(() => replay(fen, sans), [fen, sans]);
  return <div className="demo-board-wrap">{line !== undefined && <EvaluationBar line={line} flipped={false} thinking={false} />}<Board chess={chess} flipped={false} settings={SETTINGS} lastMove={last} annotations={marks} onAnnotate={noop} mode="move" tool="arrow" ink="var(--action)" engineArrows={[]} onMove={noop} announce={noop} resetKey={0} onInteraction={noop} />{label && <span className="demo-corner">{label}</span>}</div>;
}
export default function DemoRecorder() {
  // 0 initial · 1..5 moves · 6 label+caption+f7 · 7 trail hold
  const line = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'];
  const step = useTimeline([0, 1000, 2000, 3000, 4000, 5000, 6000, 8500], 10500);
  const played = line.slice(0, Math.min(step, 5));
  const start = new Chess().fen();
  const f7Attacked = useMemo(() => replay(start, line).chess.attackers('f7', 'w').includes('c4'), [start]); // eslint-disable-line react-hooks/exhaustive-deps
  const marks = step >= 6 && f7Attacked ? [{ type: 'arrow', from: 'c4', to: 'f7', color: 'var(--action)' }, { type: 'square', from: 'f7', to: 'f7', color: 'var(--action)' }] : [];
  return <div className="demo-stage concept">
    <DemoBoard fen={start} sans={played} marks={marks} />
    <aside className="demo-lesson">
      <span className="eyebrow">OPENING LESSON</span>
      <h2>{step >= 6 ? 'Italian Game' : 'Common openings'}</h2>
      <ol className="demo-trail">{played.map((san, i) => <li key={i}>{i % 2 === 0 ? `${i / 2 + 1}. ` : ''}{san}</li>)}</ol>
      {step >= 6 && <p className="demo-principle">Develop quickly and prepare to castle.</p>}
      {step >= 6 && f7Attacked && <p className="demo-evidence">The bishop on c4 now eyes f7.</p>}
    </aside>
  </div>;
}
