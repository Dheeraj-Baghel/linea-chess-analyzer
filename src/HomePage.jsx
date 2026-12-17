import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { SAMPLE_PGN } from './chess';

const loadHeroScene = () => import('./HeroChessScene');
// Warm the 3D module only when the homepage is the first screen.
const startsAtHome = () => !/^\/(insights$|sample$|review\/|games\/|player-report\/)/.test(window.location.pathname);
const motionPreference = '(prefers-reduced-motion: reduce)';
if (typeof window !== 'undefined' && startsAtHome() && !matchMedia(motionPreference).matches) loadHeroScene();
const HeroChessScene = lazy(loadHeroScene);
class SceneBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
function StaticBoard({ fen }) {
  const board = useMemo(() => new Chess(fen).board(), [fen]);
  return <div className="hero-static" role="img" aria-label="Static preview of a legal illustrative midgame"><div className="hero-static-board">{board.flat().map((piece, index) => <span className={(Math.floor(index / 8) + index % 8) % 2 ? 'dark' : 'light'} key={index}>{piece && <img src={`/pieces/cburnett/${piece.color}${piece.type}.svg`} alt="" />}</span>)}</div></div>;
}
function supportsWebGL() {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch { return false; }
}

export default function HomePage({ onImport, paused, motionEnabled }) {
  const root = useRef(null);
  const [reduced, setReduced] = useState(() => matchMedia(motionPreference).matches);
  const [supported] = useState(supportsWebGL);
  const [failed, setFailed] = useState(false);
  const failure = useCallback(() => setFailed(true), []);
  const fen = useMemo(() => { const board = new Chess(); board.loadPgn(SAMPLE_PGN); return board.history({ verbose: true })[31].after; }, []);
  useEffect(() => {
    const preference = matchMedia(motionPreference), change = () => setReduced(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  const interactive = motionEnabled && supported && !failed && !reduced;
  // Cue the headline on the first 3D frame, with a short deadline for slow connections.
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    if (!interactive || reveal) return;
    const hero = root.current;
    const start = () => setReveal(true);
    hero.addEventListener('linea-board-ready', start);
    const timer = setTimeout(start, 380);
    if (hero.querySelector('.hero-scene[data-ready="true"]')) start();
    return () => {
      clearTimeout(timer);
      hero.removeEventListener('linea-board-ready', start);
    };
  }, [interactive, reveal]);
  const fallback = <StaticBoard fen={fen} />;

  return <main className="homepage" ref={root}>
    <section className="home-hero" aria-labelledby="home-title">
      <div className="hero-copy" data-intro={interactive ? (reveal ? 'play' : 'waiting') : undefined}>
        <span className="beta-badge">FREE DURING BETA</span>
        <h1 id="home-title"><span>Turn your mistakes</span> <em>into better moves.</em></h1>
        <p>Review your chess games, understand key mistakes, and find what to work on next.<br />{' '}Import from Chess.com or Lichess, or upload a PGN.</p>
        <div className="hero-actions">
          <button className="button primary" onClick={() => onImport()}>Review my game <span aria-hidden="true">↗</span></button>
          <button className="button primary" onClick={() => location.assign('/insights')}>Analyze my chess life <span aria-hidden="true">↗</span></button>
        </div>
      </div>
      <div className="hero-stage">
        {/* Phones only (the header has no room there). Kept out of .hero-copy, which holds exactly the two main actions. */}
        <a className="hero-learn" href="/learn/gambits">Learn gambits <span aria-hidden="true">→</span></a>
        {interactive ? <SceneBoundary fallback={fallback}><Suspense fallback={null}><HeroChessScene fen={fen} container={root} onFailure={failure} paused={paused} /></Suspense></SceneBoundary> : fallback}
        {interactive && <span className="hero-rotate-hint"><span className="hero-wheel-hint">Scroll to rotate</span><span className="hero-touch-hint">Swipe to rotate</span></span>}
      </div>
    </section>
  </main>;
}
