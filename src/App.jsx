import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Target, Check, CircleHelp, Clipboard, CornerUpRight, Download, Eraser, FileText, Grid3X3, Keyboard, Maximize2, Minimize2, Moon, Sun, PencilLine, Settings2, ShieldCheck, SlidersHorizontal, Square, Trash2, Upload, X } from 'lucide-react';
import Board, { EvaluationBar, Piece } from './Board';
import { EnginePanel } from './Panels';
import MovesPanel from './MovesPanel';
import NavigationBar from './NavigationBar';
import { useImports } from './useImports';
import { useWorkspaceLayout } from './useWorkspaceLayout';
import { useOpening } from './useOpening';
import OpeningInfo from './OpeningInfo';
import { ExportDialog, HelpDialog, IconButton, Modal, PromotionDialog, SettingsDialog, copyText } from './UI';
import { usePositionEngine } from './useEngine';
import PracticeDialog from './PracticeDialog';
import ReviewControls from './review/ui/ReviewControls';
import { useReview } from './review/ui/useReview';
import { readDisplaySettings, saveDisplaySettings } from './displaySettings';
import { createSample, DEFAULT_POSITION, gameFromFen, materialInfo, moveLabel, parseGame, positionChess, toUci, uciMove, PIECE_NAMES } from './chess';
import { createEngineCoordinator } from './engineCoordinator';
import { useLocalLibrary } from './useLocalLibrary';
import { safeWorkspaceDraft } from './workspaceDraft';
import LibraryDialog from './LibraryDialog';
import { createGameBrowser } from './gameBrowser';
import GamesPage from './GamesPage';
import ProductImportDialog from './ProductImportDialog';
import OverflowMenu from './OverflowMenu';
import { readWorkspaceRoute, writeWorkspaceRoute } from './workspaceRoute';
import HomePage from './HomePage';
import { offlineStatus } from './offline';

// Manual ink keeps its original colors and separate meaning from engine arrows.
const COLORS = [
  { name: 'Fern', value: 'var(--annotation-fern)' },
  { name: 'Blue', value: 'var(--annotation-blue)' },
  { name: 'Amber', value: 'var(--annotation-amber)' },
  { name: 'Rose', value: 'var(--annotation-rose)' },
];
function clockLabel(clock) { return clock?.replace(/^0:(\d\d:\d\d(?:\.\d+)?)$/, '$1') || '—'; }

function PlayerRow({ color, game, chess, history, mainPly, settings, material }) {
  const name = game.headers[color === 'w' ? 'White' : 'Black'] || (color === 'w' ? 'White' : 'Black');
  const rating = game.headers[color === 'w' ? 'WhiteElo' : 'BlackElo'];
  const clock = game.moves.slice(0, mainPly).filter(move => move.color === color && move.clock).at(-1)?.clock;
  const captures = history.filter(move => move.color === color && move.captured).map(move => ({ color: color === 'w' ? 'b' : 'w', type: move.captured })).sort((a, b) => 'pbnrq'.indexOf(a.type) - 'pbnrq'.indexOf(b.type));
  const ahead = color === 'w' ? material.balance : -material.balance;
  return <div className={`player-row player-${color} ${chess.turn() === color ? 'player-to-move' : ''}`}>
    <div className={`player-avatar ${color === 'w' ? 'white-avatar' : 'black-avatar'}`}><Piece piece={{ color, type: 'k' }} style={settings.pieces} /></div>
    <div className="player-details"><div className="player-name"><strong>{name}</strong><span className="player-rating">{rating && rating !== '?' && rating !== '-' ? rating : 'Unrated'}</span></div><div className="captured-pieces" aria-label={`Pieces captured by ${name}: ${captures.length ? captures.map(piece => PIECE_NAMES[piece.type]).join(', ') : 'none'}`}>
      {captures.length ? captures.map((piece, index) => <span className={captures[index - 1]?.type === piece.type ? 'same-piece' : undefined} key={`${piece.type}-${index}`}><Piece piece={piece} style={settings.pieces} /></span>) : null}{ahead > 0 && <b className="material-plus" title={`${color === 'w' ? 'White' : 'Black'} has a ${ahead}-point material advantage`}>+{ahead}</b>}
    </div></div>
    <div className={`player-clock ${clock ? '' : 'no-clock'}`} title={clock ? 'Recorded PGN clock time, not a live countdown. Analysis variations keep the last recorded clock at their starting point.' : 'No recorded clock for this player at this position'}><span className="clock-status" />{clockLabel(clock)}<span className="sr-only">{clock ? ' recorded clock' : ' no recorded clock'}</span></div>
  </div>;
}

const darkPreference = window.matchMedia('(prefers-color-scheme: dark)');
function subscribeAppearance(notify) {
  darkPreference.addEventListener('change', notify);
  return () => darkPreference.removeEventListener('change', notify);
}

export default function App() {
  const [appearance, setAppearance] = useState(() => document.documentElement.dataset.appearance || 'light');
  const systemDark = useSyncExternalStore(subscribeAppearance, () => darkPreference.matches);
  const dark = appearance === 'system' ? systemDark : appearance === 'dark';
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.appearance = appearance;
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--canvas').trim();
    try { localStorage.setItem('linea.appearance', appearance); } catch { /* Session only. */ }
  }, [appearance, dark]);
  const appearanceButton = <IconButton className="appearance-button" icon={dark ? Sun : Moon}
    label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    onClick={() => setAppearance(dark ? 'light' : 'dark')} />;
  const [screen, setScreen] = useState(() => { const route = readWorkspaceRoute(); return route.kind === 'saved' ? 'opening' : route.kind === 'sample' ? 'board' : route.kind === 'games' ? 'games' : 'home'; });
  const [openError, setOpenError] = useState('');
  const [coordinator] = useState(() => createEngineCoordinator());
  const [offlineNotice, setOfflineNotice] = useState(() => import.meta.env.DEV ? 'Offline reload is prepared by the production build, not this development server.' : offlineStatus() || 'Preparing offline assets…');
  useEffect(() => { const status = event => setOfflineNotice(event.detail); window.addEventListener('linea-offline-status', status); if (offlineStatus()) setOfflineNotice(offlineStatus()); return () => window.removeEventListener('linea-offline-status', status); }, []);
  const [game, setGame] = useState(createSample), [ply, setPly] = useState(28);
  const opening = useOpening(game);
  const [variation, setVariation] = useState(null), [variationPly, setVariationPly] = useState(0);
  const [settings, setSettings] = useState(readDisplaySettings), [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState('move'), [annotationTool, setAnnotationTool] = useState('free'), [ink, setInk] = useState(COLORS[0].value);
  const [annotationMap, setAnnotationMap] = useState({});
  const [engineEnabled, setEngineEnabled] = useState(false), [candidateCount, setCandidateCount] = useState(1), [depth, setDepth] = useState(16);
  const [bestArrow, setBestArrow] = useState(true), [multiArrows, setMultiArrows] = useState(false);
  const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(1);
  const [enteredGame, setEnteredGame] = useState(null);
  const [mobileTab, setMobileTab] = useState('board');
  const layout = useWorkspaceLayout();
  const [focusMode, setFocusMode] = useState(false), [modal, setModal] = useState(null), [promotion, setPromotion] = useState(null);
  const [toast, setToast] = useState(null), [announcement, setAnnouncement] = useState('');
  const [boardReset, setBoardReset] = useState(0);
  const audio = useRef(null), toastTimer = useRef(null);
  const chess = useMemo(() => positionChess(game, ply, variation, variationPly), [game, ply, variation, variationPly]);
  const fen = chess.fen();
  const history = useMemo(() => chess.history({ verbose: true }), [chess]);
  const position = useMemo(() => `position fen ${game.initialFen}${history.length ? ` moves ${history.map(toUci).join(' ')}` : ''}`, [game.initialFen, history]);
  const engine = usePositionEngine({ chess, position, count: candidateCount, enabled: engineEnabled, depth, coordinator });
  useEffect(() => { const timer = setTimeout(() => setEnteredGame(game.id), 600); return () => clearTimeout(timer); }, [game.id]);
  useEffect(() => {
    const hide = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  useEffect(() => () => coordinator.dispose(), [coordinator]);
  const draft = useMemo(() => ({ ply, variation, variationPly, flipped, annotations: Object.fromEntries(Object.entries(annotationMap).filter(([key]) => key.startsWith(`${game.id}|`)).map(([key, value]) => [key.slice(game.id.length + 1), value])) }), [ply, variation, variationPly, flipped, annotationMap, game.id]);
  const local = useLocalLibrary({ game, draft,
    onOpen(next, value) {
      setOpenError('');
      const saved = safeWorkspaceDraft(next, value);
      setEngineEnabled(false); setFocusMode(false); setGame(next); setPly(saved.ply); setVariation(saved.variation); setVariationPly(saved.variationPly);
      setFlipped(value.flipped ?? (next.source?.color === 'b'));
      setAnnotationMap(Object.fromEntries(Object.entries(saved.annotations).map(([fen, marks]) => [`${next.id}|${fen}`, marks])));
      setPlaying(false); setModal(null); setMobileTab('board'); setPromotion(null); setMode('move'); setScreen('board');
    },
    onRoute(route, { initial = false } = {}) {
      setPlaying(false); setFocusMode(false); setPromotion(null); if (!initial) setModal(null); setEngineEnabled(false);
      if (route.kind === 'unavailable') {
        setOpenError(route.message || 'This game is no longer saved in this browser.');
        setScreen('home'); setModal('library');
        return;
      }
      if (route.kind === 'root') { setScreen('home'); return; }
      if (route.kind === 'games') { setScreen('games'); browser.search(route.provider, route.username, { restore: true }); return; }
      if (route.kind === 'sample') {
        const sample = createSample();
        setGame(sample); setPly(Math.min(sample.moves.length, route.ply ?? 28));
        setAnnotationMap({}); setFlipped(false);
      } else if (route.ply !== null) setPly(Math.min(game.moves.length, route.ply));
      setScreen('board'); setVariation(null); setVariationPly(0); setMobileTab('board');
    },
    onLibrary() { setPlaying(false); setEngineEnabled(false); setModal('library'); },
  });
  const review = useReview({ game, local, coordinator, active: screen === 'board' }), [reviewMarks, setReviewMarks] = useState([]);
  const [browser] = useState(() => createGameBrowser({ library: local.library }));
  const browseState = useSyncExternalStore(browser.subscribe, browser.getSnapshot);
  const lastGameId = useRef(game.id);
  useEffect(() => { if (lastGameId.current !== game.id) { lastGameId.current = game.id; document.getElementById('analysis-board')?.focus({ preventScroll: true }); window.scrollTo(0, 0); } }, [game.id]);
  useEffect(() => () => browser.dispose(), [browser]);
  const goHome = () => { setPlaying(false); setEngineEnabled(false); setScreen('home'); writeWorkspaceRoute('/'); };
  const goGames = () => {
    const { provider, username } = browseState;
    setPlaying(false); setEngineEnabled(false);
    if (!provider || !username) { goHome(); return; }
    if (!browseState.account) browser.search(provider, username, { restore: true });
    setScreen('games'); writeWorkspaceRoute(`/games/${provider}/${encodeURIComponent(username)}`);
  };
  const firstLine = engine.data?.lines?.[0];
  const lastMove = history.at(-1);
  const material = materialInfo(chess);
  const annotationKey = `${game.id}|${fen}`, annotations = annotationMap[annotationKey] || [];
  const currentIndex = variation ? variationPly : ply, maxIndex = variation ? variation.moves.length : game.moves.length;
  const topColor = flipped ? 'w' : 'b', bottomColor = flipped ? 'b' : 'w';
  const mainPly = variation ? variation.basePly : ply;
  const validArrow = uci => {
    if (typeof uci !== 'string' || uci.length < 4) return null;
    const from = uci.slice(0, 2), to = uci.slice(2, 4), piece = chess.get(from);
    return piece?.color === chess.turn() && chess.moves({ square: from, verbose: true }).some(move => move.to === to) ? { from, to } : null;
  };
  const engineArrows = (engineEnabled && bestArrow ? engine.data?.lines || [] : []).slice(0, multiArrows ? candidateCount : 1).map(line => validArrow(line.pv[0])).filter(Boolean);
  const notify = useCallback((message, type = 'success') => {
    clearTimeout(toastTimer.current); setToast({ message, type }); setAnnouncement(message);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);
  useEffect(() => () => { clearTimeout(toastTimer.current); }, []);
  // Chess.com sound set (user-specified, downloaded to public/sounds/): check > capture > move.
  // Plays for the move now shown whenever the displayed position changes by one move.
  const lastMoveShown = useMemo(() => { const history = chess.history({ verbose: true }); return history.at(-1) || null; }, [chess]);
  const soundKey = `${chess.fen()}`, previousSoundKey = useRef(soundKey);
  useEffect(() => {
    if (!settings.sound) return;
    audio.current ||= {};
    for (const name of ['move-self', 'capture', 'move-check']) {
      const clip = audio.current[name] ||= new Audio(`/sounds/${name}.mp3`);
      clip.preload = 'auto';
    }
    // Safari and Chrome may reject play() from the render effect even though the position
    // change followed a click/key press. Unlock the reusable media elements on the next
    // direct interaction, before that interaction's move navigation runs.
    const unlock = () => {
      const clip = audio.current?.['move-self'];
      if (clip) { const volume = clip.volume; clip.volume = 0; clip.play()?.then(() => { clip.pause(); clip.currentTime = 0; clip.volume = volume; }).catch(() => { clip.volume = volume; }); }
      window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true);
    };
    window.addEventListener('pointerdown', unlock, true); window.addEventListener('keydown', unlock, true);
    return () => { window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true); };
  }, [settings.sound]);
  useEffect(() => {
    if (previousSoundKey.current === soundKey) return;
    previousSoundKey.current = soundKey;
    if (!settings.sound || !lastMoveShown) return;
    const name = /[+#]$/.test(lastMoveShown.san) ? 'move-check' : lastMoveShown.captured ? 'capture' : 'move-self';
    try {
      audio.current ||= {};
      const clip = audio.current[name] ||= new Audio(`/sounds/${name}.mp3`);
      clip.currentTime = 0; clip.play()?.catch(() => {});
    } catch { /* Sound is an optional enhancement; board interaction stays available. */ }
  }, [soundKey, lastMoveShown, settings.sound]);
  const updateSetting = (key, value) => {
    setSettings(previous => {
      const next = { ...previous, [key]: value };
      saveDisplaySettings(next); // In-memory preferences still work when storage is unavailable.
      return next;
    });
  };
  // Keep notation for the last explored line separate from active board navigation.
  const [lastLine, setLastLine] = useState(null);
  const rememberLine = useCallback(() => {
    if (variation) setLastLine({ game, line: variation });
  }, [game, variation]);
  const returnToGame = useCallback(() => {
    if (!variation) return;
    rememberLine();
    setPly(variation.basePly); setVariation(null); setVariationPly(0); setPlaying(false); setMode('move');
    setAnnouncement('Back to the original game. Your recorded moves are unchanged.');
  }, [variation, rememberLine]);
  const navigate = useCallback((index, pause = true) => {
    const next = Math.max(0, Math.min(maxIndex, index));
    if (pause) setPlaying(false);
    if (variation && pause && next === 0) returnToGame();
    else if (variation) setVariationPly(next); else setPly(next);
  }, [variation, maxIndex, returnToGame]);
  const navigateGame = index => {
    if (variation) { rememberLine(); setMode('move'); }
    setPlaying(false); setVariation(null); setVariationPly(0);
    setPly(Math.max(0, Math.min(game.moves.length, index)));
  };
  const togglePlayback = useCallback(() => {
    if (!maxIndex) return;
    if (!playing && currentIndex === maxIndex) { if (variation) setVariationPly(0); else setPly(0); }
    setPlaying(value => !value);
  }, [playing, currentIndex, maxIndex, variation]);
  useEffect(() => {
    if (!playing) return;
    if (currentIndex >= maxIndex) { setPlaying(false); return; }
    const next = currentIndex + 1;
    const timer = setTimeout(() => navigate(next, false), 1500 / speed);
    return () => clearTimeout(timer);
  }, [playing, speed, currentIndex, maxIndex, navigate]);
  const explore = (uciMoves) => {
    setPlaying(false);
    const nextChess = positionChess(game, ply, variation, variationPly), added = [];
    for (const uci of uciMoves) {
      try {
        const move = nextChess.move(uciMove(uci));
        added.push({ ...move, uci: toUci(move), number: Number(move.before.split(' ')[5]) });
      } catch { break; }
    }
    if (!added.length) { notify('That continuation is no longer legal at this position.', 'error'); return; }
    if (!variation && added.every((move, index) => game.moves[ply + index]?.uci === move.uci)) {
      setPly(ply + added.length);
      setAnnouncement(`Recorded game: ${moveLabel(added.at(-1))}.`);
    } else if (variation) {
      setEngineEnabled(false);
      setVariation({ ...variation, moves: [...variation.moves.slice(0, variationPly), ...added] });
      setVariationPly(variationPly + added.length);
      setAnnouncement(`Analysis line: ${moveLabel(added.at(-1))}. Original game unchanged.`);
    } else {
      setEngineEnabled(false);
      setVariation({ basePly: ply, moves: added }); setVariationPly(added.length);
      setAnnouncement(`New analysis variation: ${moveLabel(added.at(-1))}. Original game unchanged.`);
    }
  };
  const movePiece = (from, to, promoted) => {
    if (mode !== 'move') return;
    const options = chess.moves({ square: from, verbose: true }).filter(move => move.to === to);
    if (!options.length) return;
    if (options.some(move => move.promotion) && !promoted) {
      setPlaying(false); setPromotion({ from, to, color: chess.turn() }); return;
    }
    explore([from + to + (promoted || '')]);
  };
  const importGame = (type, source, metadata = null) => {
    const next = { ...(type === 'fen' ? gameFromFen(source) : parseGame(source)), source: metadata };
    setFlipped(metadata?.color === 'b');
    setFocusMode(false); setEngineEnabled(false); setScreen('board');
    setGame(next); setPly(0); setVariation(null); setVariationPly(0); setPlaying(false); setAnnotationMap({});
    setMode('move'); setPromotion(null); setModal(null); setMobileTab('board');
    notify(type === 'fen' ? 'Position loaded. Start exploring.' : 'Game loaded.');
  };
  const imports = useImports(importGame);
  const newAnalysis = () => {
    imports.store.resetLoaded();
    importGame('fen', DEFAULT_POSITION);
    setBoardReset(value => value + 1);
    notify('New analysis started. Import drafts are retained; the previous board was closed.');
  };
  const requestNewAnalysis = () => {
    const transient = !game.isSample || variation || Object.values(annotationMap).some(marks => marks.length);
    if (transient) { setPlaying(false); setModal('new-analysis'); } else newAnalysis();
  };
  const toggleAnnotate = () => { setMode(value => value === 'move' ? 'annotate' : 'move'); setPlaying(false); };
  const annotate = (shape, erase = false) => {
    setAnnotationMap(previous => {
      const current = previous[annotationKey] || [];
      const same = mark => mark.type === shape.type && mark.from === shape.from && mark.to === shape.to;
      let next;
      if (erase) next = current.filter(mark => ![shape.from, shape.to].some(square => mark.from === square || mark.to === square));
      else {
        const existing = current.find(same);
        next = current.filter(mark => !same(mark));
        if (!existing || existing.color !== shape.color) next.push(shape);
      }
      return { ...previous, [annotationKey]: next };
    });
  };
  const clearAnnotations = () => {
    setAnnotationMap(previous => ({ ...previous, [annotationKey]: [] }));
    notify('Manual annotations cleared for this position. Engine arrows are unchanged.');
  };
  const copy = async (kind) => {
    try { await copyText(kind === 'FEN' ? fen : game.rawPgn); notify(`${kind} copied to clipboard.`); }
    catch (reason) { notify(reason.message, 'error'); setModal('export'); }
  };
  useEffect(() => {
    const keydown = event => {
      if (screen !== 'board' || event.defaultPrevented || modal || promotion || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || event.target.isContentEditable) return;
      const key = event.key.toLowerCase();
      if (key === 'arrowleft') { event.preventDefault(); navigate(currentIndex - 1); }
      else if (key === 'arrowright') { event.preventDefault(); navigate(currentIndex + 1); }
      else if (key === 'home') { event.preventDefault(); navigate(0); }
      else if (key === 'end') { event.preventDefault(); navigate(maxIndex); }
      else if (key === 'f') { event.preventDefault(); setFlipped(value => !value); }
      else if (key === 'a') { event.preventDefault(); toggleAnnotate(); }
      else if (key === 'c') { event.preventDefault(); updateSetting('coordinates', !settings.coordinates); }
      else if (key === '?' || key === 'h') { event.preventDefault(); setModal('help'); }
      else if (key === ' ' && tag !== 'BUTTON') { event.preventDefault(); togglePlayback(); }
      else if (key === 'escape') { setMode('move'); setPlaying(false); setBoardReset(value => value + 1); setAnnouncement('Move mode. Selection cancelled.'); }
    };
    window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown);
  });
  const resultLabel = game.headers.Result === '1-0' ? 'White wins · 1–0' : game.headers.Result === '0-1' ? 'Black wins · 0–1' : game.headers.Result === '1/2-1/2' ? 'Draw · ½–½' : 'Unfinished game';
  const statusText = chess.isCheckmate() ? `Checkmate · ${chess.turn() === 'w' ? 'Black' : 'White'} wins` : chess.isStalemate() ? 'Draw · stalemate' : chess.isThreefoldRepetition() ? 'Draw by repetition (claimable)' : chess.isDrawByFiftyMoves() ? 'Draw by fifty-move rule (claimable)' : chess.isInsufficientMaterial() ? 'Draw · insufficient material' : `${chess.turn() === 'w' ? 'White' : 'Black'} to move${chess.isCheck() ? ' · in check' : ''}`;
  const filename = `${game.headers.White || 'White'}-vs-${game.headers.Black || 'Black'}`.replace(/[^a-z0-9-]/gi, '-');
  const engineElement = <EnginePanel engine={engine} fen={fen} enabled={engineEnabled} setEnabled={setEngineEnabled} count={candidateCount} setCount={setCandidateCount} depth={depth} setDepth={setDepth} bestArrow={bestArrow} setBestArrow={setBestArrow} multiArrows={multiArrows} setMultiArrows={setMultiArrows} onExplore={uciMoves => { explore(uciMoves); setMobileTab('board'); setModal(null); }} />;
  const navigation = <NavigationBar playing={playing} variation={variation} maxIndex={maxIndex} currentIndex={currentIndex} speed={speed} setSpeed={setSpeed} togglePlayback={togglePlayback} navigate={navigate} flipped={flipped} onFlip={() => setFlipped(value => !value)} />;
  const practiceButton = <button className="text-button practice-trigger" onClick={() => { setPlaying(false); setModal('practice'); }} aria-label="Practice" title="Practice">
    <Target size={16} aria-hidden="true"/><span>Practice</span>
  </button>;
  return <div className={`app workspace-new ${screen === 'home' ? 'home-screen' : ''} ${focusMode ? 'focus-view' : ''} ${screen === 'board' && layout.short ? 'layout-short' : ''} ${settings.animation ? '' : 'motion-off'}`}>
    <a className="skip-link" href={screen === 'board' ? '#analysis-board' : '#product-main'}>{screen === 'board' ? 'Skip to chessboard' : 'Skip to content'}</a>
    {screen !== 'board' && <header className="app-header">
      <div className="header-inner">
        <a href="/" className="brand" aria-label="Linea chess analysis" onClick={event => { event.preventDefault(); goHome(); }}><img alt="" src="/favicon.svg" /><span>linea<span className="brand-dot">.</span></span></a>
        <span className="header-divider" /><span className="brand-caption">Analysis studio</span>
        <nav className="header-actions" aria-label="Workspace controls">
          <span className="privacy-label"><ShieldCheck size={15} />Local analysis</span>
          {practiceButton}
          <a className="text-button learn-link" href="/learn/gambits">Learn</a>
          <button className="text-button recent-games-button" aria-label="Recent local games" onClick={() => local.show()}>Recent<span> local games</span></button>
          <IconButton icon={Keyboard} label="Keyboard shortcuts and help (?)" onClick={() => setModal('help')} />
          {appearanceButton}
          <IconButton icon={Settings2} label="Display settings" onClick={() => setModal('settings')} />
          <button className="button primary import-button" aria-label={screen === 'home' ? 'Open a game' : 'Import game'} onClick={() => { setPlaying(false); setModal('import'); }}>
            <Upload size={16} /><span>{screen === 'home' ? <>Open<span className="import-word"> a game</span></> : <>Import<span className="import-word"> game</span></>}</span>
          </button>
        </nav>
      </div>
    </header>}
    <div id="product-main" tabIndex={-1}>
    {screen === 'opening' && <p role="status">Opening saved game…</p>}
    {screen === 'home' && <HomePage paused={Boolean(modal)} motionEnabled={settings.animation} onImport={() => setModal('import')} />}
    {screen === 'games' && <GamesPage state={browseState} browser={browser} onImport={() => setModal('import')} onOpen={row => importGame('pgn', row.pgn, { provider: row.provider, id: row.id, url: row.url, username: row.username || browseState.username, color: row.color })} />}
    {screen === 'board' && <main className="workspace">
      <h1 className="sr-only">{game.isSample ? 'Ruy Lopez · an open-ended study' : game.headers.Event && game.headers.Event !== '?' ? game.headers.Event : 'Your game'} · {resultLabel}</h1>
      <div className="workspace-actions workspace-topbar">
        <a href="/" className="workspace-brand" aria-label="Linea chess analysis" onClick={event => { event.preventDefault(); goHome(); }}><img alt="" src="/favicon.svg" /><strong>linea<span>.</span></strong></a>
        <button className="text-button workspace-back" onClick={goGames}>← Back</button>
        <span className="workspace-game"><span className="sample-badge">{game.isSample ? 'SAMPLE GAME' : game.source?.provider === 'chess.com' ? 'CHESS.COM' : game.source?.provider === 'lichess' ? 'LICHESS' : !game.moves.length ? 'POSITION' : 'IMPORTED PGN'}</span><OpeningInfo opening={opening} /></span>
        <span className="workspace-actions-spacer" />
        {!layout.condensed && appearanceButton}
        {practiceButton}
        <button className="text-button workspace-tools" aria-label="Analysis tools" title="Analysis tools" onClick={() => setModal('tools')}><SlidersHorizontal size={14} aria-hidden="true" /><span>Analysis tools</span></button>
        {/* Narrow screens keep one row: Practice and Analysis tools stay, the rest moves into More. */}
        {layout.condensed ? <OverflowMenu label="More actions" items={[
          { key: 'export', icon: Download, label: 'Export', onSelect: () => setModal('export') },
          { key: 'new', icon: FileText, label: 'New analysis', onSelect: requestNewAnalysis },
          { key: 'appearance', icon: dark ? Sun : Moon, label: dark ? 'Switch to light mode' : 'Switch to dark mode', onSelect: () => setAppearance(dark ? 'light' : 'dark') },
        ]} /> : <>
          <button className="text-button workspace-export" onClick={() => setModal('export')}><Download size={14} />Export</button>
          <button className="button primary workspace-new-analysis" title="Start again on an empty board. To open a different game, choose Import another game." onClick={requestNewAnalysis}>New analysis</button>
        </>}
      </div>
      {(local.error || local.notice) && <div className={`local-save-notice ${local.error ? 'inline-error' : ''}`} role={local.error ? 'alert' : 'status'}>{local.error || local.notice}{local.error && <button className="text-button" onClick={() => local.retry()}>Retry saving</button>}</div>}
      <nav className="mobile-tabs" aria-label="Analysis workspace views">{[['board', Grid3X3, 'Board'], ['moves', FileText, 'Moves']].map(([key, Icon, label]) => <button key={key} className={mobileTab === key ? 'selected' : ''} aria-pressed={mobileTab === key} onClick={() => setMobileTab(key)}><Icon size={16} />{label}</button>)}</nav>
      <div className={`analysis-layout ${variation ? 'has-variation' : ''}`}>
        <section id="analysis-board" tabIndex={-1} hidden={layout.phone && mobileTab !== 'board'} className="board-column" aria-label="Interactive analysis board">
          <div className="player-align"><PlayerRow color={topColor} game={game} chess={chess} history={history} mainPly={mainPly} settings={settings} material={material} /></div>
          <div className={`board-and-eval ${enteredGame !== game.id ? 'board-enter' : ''}`}><EvaluationBar line={firstLine} flipped={flipped} thinking={engine.status === 'thinking'} /><Board chess={chess} flipped={flipped} settings={settings} lastMove={lastMove} annotations={annotations} explanationMarks={reviewMarks} onAnnotate={annotate} mode={mode} tool={annotationTool} ink={ink} engineArrows={engineArrows} onMove={movePiece} announce={setAnnouncement} resetKey={boardReset} onInteraction={() => setPlaying(false)} /></div>
          <div className="player-align"><PlayerRow color={bottomColor} game={game} chess={chess} history={history} mainPly={mainPly} settings={settings} material={material} /></div>
          {mode !== 'move' && <div className="annotation-notice"><PencilLine size={14} /><span><strong>{mode === 'erase' ? 'Eraser mode.' : 'Annotation mode.'}</strong> {mode === 'erase' ? 'Tap a square to erase its marks.' : annotationTool === 'arrow' ? 'Tap a start, then a destination.' : 'Tap to highlight. Drag to draw.'} Moves are locked.</span><IconButton icon={X} label="Exit annotation mode" onClick={() => setMode('move')} /></div>}
          {navigation}
          {variation && (layout.phone || focusMode) && <button className="text-button" onClick={returnToGame}>Return to game</button>}
          {focusMode && <button className="text-button exit-focus" onClick={() => setFocusMode(false)}><Minimize2 size={14} />Exit focus view</button>}
          <span className="sr-only">{statusText}. {material.label}</span>
        </section>
        {!focusMode && <div className="notation-column card" hidden={layout.phone && mobileTab === 'board'}>
          {!variation && lastLine?.game === game && lastLine.line.basePly === ply &&
            <button className="text-button" onClick={() => {
              setPlaying(false); setEngineEnabled(false); setVariation(lastLine.line);
              setVariationPly(lastLine.line.moves.length); setMobileTab('board');
            }}>Reopen analysis line</button>}
          <ReviewControls review={review} onStart={() => { setEngineEnabled(false); review.start(); }} onChecks={() => { setEngineEnabled(false); review.startChecks(); }}
            game={game} ply={mainPly} exploring={Boolean(variation)} onNavigate={navigateGame} onMarks={setReviewMarks} />
          <MovesPanel game={game} grades={review.grades.moves} ply={ply} variation={variation} variationPly={variationPly}
            onNavigate={navigateGame} onVariationNavigate={navigate} onReturn={returnToGame} scrollKey={mobileTab} />
        </div>}
      </div>
    </main>}
    </div>
    <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
    {toast && <div className={`toast ${toast.type}`} role="status">{toast.type === 'error' ? <CircleHelp size={17} /> : <Check size={17} />}<span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={14} /></button></div>}
    {modal === 'practice' && <PracticeDialog onClose={() => setModal(null)} />}
    {modal === 'import' && <ProductImportDialog onClose={() => setModal(null)} imports={imports} onBrowse={(provider, username) => { setPlaying(false); setEngineEnabled(false); browser.search(provider, username); setScreen('games'); setModal(null); writeWorkspaceRoute(`/games/${provider}/${encodeURIComponent(username)}`); }} />}
    {modal === 'library' && <LibraryDialog local={{ ...local, notice: openError || local.notice }} offlineNotice={offlineNotice} onClose={() => { local.close(); setOpenError(''); setModal(null); }} />}
    {modal === 'tools' && <Modal title="Analysis tools" subtitle="Position engine and board marks. Closing this does not stop or restart analysis." onClose={() => setModal(null)} className="tools-drawer">
      <div className="tools-section"><h3>Board</h3><div className="board-toolbar"><button className={`tool-label ${mode === 'annotate' ? 'active' : ''}`} aria-pressed={mode === 'annotate'} onClick={() => { toggleAnnotate(); setModal(null); }}><PencilLine size={16} /><span>Annotate</span><kbd>A</kbd></button><div className="annotation-colors" aria-label="Annotation colors">{COLORS.map(color => <button key={color.name} aria-label={`${color.name} annotation color`} aria-pressed={ink === color.value} className={ink === color.value ? 'chosen' : ''} style={{ '--ink': color.value }} onClick={() => { setInk(color.value); setMode('annotate'); setPlaying(false); setModal(null); }} />)}</div><span className="toolbar-divider" /><IconButton icon={CornerUpRight} label="Two-tap arrow tool: choose the start, then the destination" active={mode === 'annotate' && annotationTool === 'arrow'} onClick={() => { setAnnotationTool(annotationTool === 'arrow' ? 'free' : 'arrow'); setMode('annotate'); setPlaying(false); setModal(null); }} /><IconButton icon={Square} label="Square highlight tool" active={mode === 'annotate' && annotationTool === 'square'} onClick={() => { setAnnotationTool(annotationTool === 'square' ? 'free' : 'square'); setMode('annotate'); setPlaying(false); setModal(null); }} /><IconButton icon={Eraser} label="Eraser: remove annotations touching a square" active={mode === 'erase'} onClick={() => { setMode(mode === 'erase' ? 'move' : 'erase'); setPlaying(false); setModal(null); }} /><IconButton icon={Trash2} label="Clear annotations for this position" onClick={clearAnnotations} disabled={!annotations.length} /><IconButton icon={Grid3X3} label="Toggle board coordinates (C)" active={settings.coordinates} onClick={() => updateSetting('coordinates', !settings.coordinates)} /><IconButton icon={focusMode ? Minimize2 : Maximize2} label={focusMode ? 'Exit expanded board view' : 'Expand board into focus view'} active={focusMode} onClick={() => { setFocusMode(!focusMode); setMobileTab('board'); setModal(null); }} /></div>
        <div className="tools-copy"><button className="text-button" onClick={() => { setModal(null); copy('FEN'); }}><Clipboard size={14} />Copy FEN</button><button className="text-button" onClick={() => { setModal(null); copy('PGN'); }}><FileText size={14} />Copy PGN</button><button className="text-button" onClick={() => { imports.store.setTab('fen'); imports.store.setProductDraft({ productSource: 'secondary' }); setModal('import'); }}>Load FEN</button><button className="text-button" onClick={() => local.show()}>Recent local games</button>
          <button className="text-button" onClick={() => setModal('settings')}>Display settings</button>
          <button className="text-button" onClick={() => setModal('help')}>Keyboard shortcuts and help (?)</button>
        </div></div>
      {engineElement}
    </Modal>}
    {modal === 'new-analysis' && <Modal title="Start a new analysis?" subtitle="This clears the current board, variations and marks. Export the original PGN first if you need it. Import drafts are retained." onClose={() => setModal(null)}><div className="modal-actions"><button className="button secondary" onClick={() => setModal(null)}>Keep current analysis</button><button className="button secondary" onClick={() => setModal('import')}>Import another game</button><button className="button primary" onClick={newAnalysis}>Create new analysis</button></div></Modal>}
    {modal === 'export' && <ExportDialog onClose={() => setModal(null)} fen={fen} pgn={game.rawPgn} filename={filename} notify={notify} isVariation={!!variation} sourceUrl={game.source?.url || game.headers.Link || null} sourceProvider={game.source?.provider || (game.headers.Site === 'Chess.com' ? 'Chess.com' : /lichess\.org/i.test(game.headers.Site || '') ? 'Lichess' : null)} />}
    {modal === 'settings' && <SettingsDialog appearance={appearance} setAppearance={setAppearance} settings={settings} update={updateSetting} onClose={() => setModal(null)} />}
    {modal === 'help' && <HelpDialog onClose={() => setModal(null)} />}
    {promotion && <PromotionDialog color={promotion.color} style={settings.pieces} onChoose={type => { const pending = promotion; setPromotion(null); movePiece(pending.from, pending.to, type); }} onClose={() => setPromotion(null)} />}
  </div>;
}
