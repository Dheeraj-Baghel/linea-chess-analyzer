import { moveKeyTarget } from './moveKeys.js';
import SiteHeader, { SiteLogo, ThemeButton } from './SiteHeader';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Sparkles, Target, Check, CircleHelp, Clipboard, CornerUpRight, Download, Eraser, FileText, Grid3X3, History, ChartNoAxesColumn, ArrowLeft, Maximize2, Minimize2, PencilLine, SlidersHorizontal, Square, Trash2, Upload, X } from 'lucide-react';
import Board, { EvaluationBar, Piece } from './Board';
import { EnginePanel } from './Panels';
import PlaybackSettings from './PlaybackSettings';
import { useImports } from './useImports';
import { useWorkspaceLayout } from './useWorkspaceLayout';
import { useOpening } from './useOpening';
import OpeningInfo from './OpeningInfo';
import { ExportDialog, HelpDialog, IconButton, Modal, PromotionDialog, SettingsDialog, copyText } from './UI';
import { usePositionEngine } from './useEngine';
import PracticeDialog from './PracticeDialog';
import { usePractice } from './review/practice/usePractice.js';
import { createReportBatch } from './review/reports/batch.js';
import BoardReview from './review/ui/BoardReview';
import ReviewPanel from './review/ui/ReviewPanel';
import { useReviewLayout } from './review/ui/useReviewLayout';
import CoachFocus from './review/ui/CoachFocus.jsx';
import { useReviewScreen } from './review/ui/useReviewScreen';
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

const PracticeSession = lazy(() => import('./review/practice/PracticeSession.jsx'));
const PlayerReportPage = lazy(() => import('./review/reports/PlayerReportPage.jsx'));
const SavedReportsDialog = lazy(() => import('./review/reports/SavedReportsDialog.jsx'));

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
    <div className="player-details"><div className="player-name"><strong>{name}</strong><span className="player-rating">{rating && rating !== '?' && rating !== '-' ? rating : 'Unrated'}</span></div><div className="captured-pieces" role="group" aria-label={`Pieces captured by ${name}: ${captures.length ? captures.map(piece => PIECE_NAMES[piece.type]).join(', ') : 'none'}`}>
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
  const toggleTheme = () => setAppearance(dark ? 'light' : 'dark');
  const appearanceButton = <ThemeButton dark={dark} toggle={toggleTheme} />;
  const [screen, setScreen] = useState(() => { const route = readWorkspaceRoute(); return route.kind === 'saved' ? 'opening' : route.kind === 'sample' ? 'board' : ['games', 'player-report', 'missing'].includes(route.kind) ? route.kind : 'home'; });
  const [drill, setDrill] = useState(null);
  const [openError, setOpenError] = useState('');
  const [coordinator] = useState(() => createEngineCoordinator());
  const [offlineNotice, setOfflineNotice] = useState(() => import.meta.env.DEV ? 'Offline reload is prepared by the production build, not this development server.' : offlineStatus() || 'Preparing offline assets…');
  useEffect(() => { const status = event => setOfflineNotice(event.detail); window.addEventListener('linea-offline-status', status); if (offlineStatus()) setOfflineNotice(offlineStatus()); return () => window.removeEventListener('linea-offline-status', status); }, []);
  const [game, setGame] = useState(createSample), [ply, setPly] = useState(28);
  const opening = useOpening(game);
  const [variation, setVariation] = useState(null), [variationPly, setVariationPly] = useState(0), [guided, setGuided] = useState(false), [restored, setRestored] = useState(null);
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
  useEffect(() => { const timer = setTimeout(() => setEnteredGame(game.id), 600); return () => clearTimeout(timer); }, [game.id]);
  useEffect(() => {
    const hide = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  useEffect(() => () => coordinator.dispose(), [coordinator]);
  const draft = useMemo(() => ({ ply, variation, variationPly, flipped, guided, annotations: Object.fromEntries(Object.entries(annotationMap).filter(([key]) => key.startsWith(`${game.id}|`)).map(([key, value]) => [key.slice(game.id.length + 1), value])) }), [ply, variation, variationPly, flipped, guided, annotationMap, game.id]);
  const local = useLocalLibrary({ game, draft,
    onOpen(next, value) {
      setDrill(null);
      setOpenError('');
      const saved = safeWorkspaceDraft(next, value);
      // Opening a whole game shows its last recorded move. Keep an explored
      // line available at its original move without putting it on the board.
      if (value.wholeGame && next.moves.length) {
        if (saved.variation) setLastLine({ game: next, line: saved.variation, records: {} });
        saved.variation = null;
        saved.variationPly = 0;
        saved.guided = false;
        saved.ply = next.moves.length;
      }
      setEngineEnabled(false); setFocusMode(false); setGame(next); setPly(saved.ply); setVariation(saved.variation); setVariationPly(saved.variationPly); setGuided(saved.guided); setRestored(saved.variation);
      setFlipped(value.flipped ?? (next.source?.color === 'b'));
      setAnnotationMap(Object.fromEntries(Object.entries(saved.annotations).map(([fen, marks]) => [`${next.id}|${fen}`, marks])));
      setPlaying(false); setModal(null); setMobileTab('board'); setPromotion(null); setMode('move'); setScreen('board');
    },
    onRoute(route, { initial = false } = {}) {
      setDrill(null);
      setPlaying(false); setFocusMode(false); setPromotion(null); if (!initial) setModal(null); setEngineEnabled(false);
      if (route.kind === 'missing') { setScreen('missing'); return; }
      if (route.kind === 'unavailable') {
        setOpenError(route.message || 'This game is no longer saved in this browser.');
        setScreen('home'); setModal('library');
        return;
      }
      if (route.kind === 'practice') {
        setScreen('home');
        if (!initial) { practice.store.load(); setModal('practice'); }
        return;
      }
      if (route.kind === 'root') { setScreen('home'); return; }
      if (route.kind === 'player-report') { setScreen(route.kind); batch.restore(route.key); return; }
      if (route.kind === 'games') { setScreen('games'); browser.search(route.provider, route.username, { restore: true }); return; }
      if (route.kind === 'sample') {
        const sample = createSample();
        setGame(sample); setPly(Math.min(sample.moves.length, route.ply ?? 28));
        setAnnotationMap({}); setFlipped(false); setGuided(false);
      } else if (route.ply !== null) setPly(Math.min(game.moves.length, route.ply));
      setScreen('board'); setVariation(null); setVariationPly(0); setMobileTab('board');
    },
    onLibrary() { batch.pause(); setPlaying(false); setEngineEnabled(false); setModal('library'); },
  });
  const analysis = useReviewScreen({ game, ply, variation, variationPly, local, coordinator, active: screen === 'board' && !drill, engineEnabled, guided, restored });
  const practice = usePractice(game, analysis, ply, variation);
  useEffect(() => {
    if (readWorkspaceRoute().kind !== 'practice') return;
    practice.store.load();
    setModal('practice');
  }, [practice.store]);
  const view = useReviewLayout({ review: analysis, game, guided, phone: layout.phone, tab: mobileTab, setTab: setMobileTab, setPlaying });
  const review = practice.preview ? {
    ...analysis, preview: practice.preview, reveal: practice.reveal, marks: { marks: [], arrows: [] },
  } : analysis;
  const [batch] = useState(() => createReportBatch({ library: local.library, coordinator }));
  const batchState = useSyncExternalStore(batch.subscribe, batch.getSnapshot);
  useEffect(() => () => batch.dispose(), [batch]);
  useEffect(() => { if (screen !== 'player-report') batch.pause(); }, [screen, batch]);
  // A line of the review is played on the board without becoming part of the game.
  const { line } = review, shownVariation = useMemo(() => line ? { basePly: variation ? variation.basePly : ply - 1, moves: [...(variation ? variation.moves.slice(0, variationPly - 1) : []), ...line.lines[line.mode]] } : variation, [line, variation, variationPly, ply]);
  const shownPly = line ? (variation ? variationPly - 1 : 0) + line.step : variationPly;
  const chess = useMemo(() => positionChess(game, ply, shownVariation, shownPly), [game, ply, shownVariation, shownPly]);
  const fen = chess.fen();
  const history = useMemo(() => chess.history({ verbose: true }), [chess]);
  const position = useMemo(() => `position fen ${game.initialFen}${history.length ? ` moves ${history.map(toUci).join(' ')}` : ''}`, [game.initialFen, history]);
  const engine = usePositionEngine({ chess, position, count: candidateCount, enabled: engineEnabled && !line, depth, coordinator });
  const [browser] = useState(() => createGameBrowser({ library: local.library }));
  const browseState = useSyncExternalStore(browser.subscribe, browser.getSnapshot);
  const lastGameId = useRef(game.id);
  useEffect(() => { if (lastGameId.current !== game.id) { lastGameId.current = game.id; document.getElementById('analysis-board')?.focus({ preventScroll: true }); window.scrollTo(0, 0); } }, [game.id]);
  useEffect(() => () => browser.dispose(), [browser]);
  const openReport = key => {
    setScreen('player-report'); setEngineEnabled(false); setPlaying(false); setModal(null); setFocusMode(false);
    if (batch.getSnapshot().manifest?.key !== key || !batch.getSnapshot().running) batch.restore(key);
    writeWorkspaceRoute(`/player-report/${encodeURIComponent(key)}`);
  };
  const analyze = async sample => {
    const route = location.href;
    const key = await batch.start(sample);
    if (key && location.href === route) openReport(key);
    else batch.pause();
  };
  const openMoment = (key, target, reportKey) => {
    const item = batchState.manifest?.selectedGames.find(g => g.key === key);
    if (item) local.openSaved(key, { ply: target, reportKey, color: item.color });
  };
  const startPractice = (queue, fromReview = false) => {
    if (!queue.length) return;
    const session = review.review;
    const resume = session.status === 'running' ? session.start : [session.deep, session.special, session.threats].some(stage => stage.status === 'running') ? session.startChecks : null;
    batch.pause(); session.pause(); setPlaying(false); setEngineEnabled(false); setModal(null);
    if (fromReview) practice.store.add(queue, true);
    setDrill({ queue, fromReview, resume });
  };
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
  const currentIndex = line ? line.step : variation ? variationPly : ply, maxIndex = line ? line.lines[line.mode].length : variation ? variation.moves.length : game.moves.length;
  const topColor = flipped ? 'w' : 'b', bottomColor = flipped ? 'b' : 'w';
  const mainPly = variation ? variation.basePly : ply;
  const validArrow = uci => {
    if (typeof uci !== 'string' || uci.length < 4) return null;
    const from = uci.slice(0, 2), to = uci.slice(2, 4), piece = chess.get(from);
    return piece?.color === chess.turn() && chess.moves({ square: from, verbose: true }).some(move => move.to === to) ? { from, to } : null;
  };
  const liveArrows = (engineEnabled && bestArrow && !line ? engine.data?.lines || [] : []).slice(0, multiArrows ? candidateCount : 1).map(item => validArrow(item.pv[0])).filter(Boolean);
  // What the board shows beside the pieces: the line that is played, the moves of the live engine, the
  // marks of the comment, or in the overview the best move from here.
  const lineNext = line?.lines[line.mode][line.step], lineArrow = lineNext && { from: lineNext.from, to: lineNext.to, illustrative: true, explanationKind: !line.step ? (line.mode === 'better' ? 'alternative' : 'played') : lineNext.color === line.lines.played[0].color ? 'continuation' : 'reply', label: lineNext.san };
  const coaching = guided || Boolean(variation), bestNext = !line && !coaching && !engineEnabled && bestArrow && !practice.hideArrow ? validArrow(review.next?.pv[0]) : null;
  const engineArrows = line ? [lineArrow].filter(Boolean) : liveArrows.length ? liveArrows : bestNext ? [{ ...bestNext, best: true, recommendation: true, label: 'The best move from here' }] : [];
  const boardRecord = line ? line.mode === 'played' && line.step === 1 ? line.record : null : review.record;
  const boardEvaluation = line ? line.step === 0 ? line.record.before : line.mode === 'played' && line.step === 1 ? line.record.after : null : variation ? review.branch.evaluation || (engineEnabled ? firstLine : null) : firstLine || review.evaluationAt(ply);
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
  const [lastLine, setLastLine] = useState(null), branchRecords = review.branch.records, { setStep, closeLine } = review;
  const rememberLine = useCallback(() => {
    if (variation) setLastLine({ game, line: variation, records: branchRecords });
  }, [game, variation, branchRecords]);
  const returnToGame = useCallback(() => {
    if (!variation) return;
    rememberLine();
    setPly(variation.basePly); setVariation(null); setVariationPly(0); setPlaying(false); setMode('move'); setGuided(true);
    setAnnouncement('Back to the original game. Your recorded moves are unchanged.');
  }, [variation, rememberLine, setGuided]);
  const navigate = useCallback((index, pause = true) => {
    const next = Math.max(0, Math.min(maxIndex, index));
    if (pause) setPlaying(false);
    if (line) setStep(next);
    else if (variation && pause && next === 0) returnToGame();
    else if (variation) setVariationPly(next); else setPly(next);
  }, [line, setStep, variation, maxIndex, returnToGame]);
  const navigateGame = index => {
    if (variation) { rememberLine(); setMode('move'); setGuided(true); }
    setPlaying(false); closeLine(); setVariation(null); setVariationPly(0);
    setPly(Math.max(0, Math.min(game.moves.length, index)));
  };
  const goKeyMoment = () => { if (review.nextKey) { navigateGame(review.nextKey); setGuided(true); } else setAnnouncement('No later key moment.'); };
  const togglePlayback = useCallback(() => {
    if (!maxIndex) return;
    if (!playing && currentIndex === maxIndex) { if (line) setStep(0); else if (variation) setVariationPly(0); else setPly(0); }
    setPlaying(value => !value);
  }, [playing, currentIndex, maxIndex, variation, line, setStep]);
  useEffect(() => {
    if (!playing) return;
    if (currentIndex >= maxIndex) { setPlaying(false); return; }
    const next = currentIndex + 1;
    const timer = setTimeout(() => navigate(next, false), 1500 / speed);
    return () => clearTimeout(timer);
  }, [playing, speed, currentIndex, maxIndex, navigate]);
  const explore = (uciMoves) => {
    setPlaying(false);
    const nextChess = positionChess(game, ply, shownVariation, shownPly), added = [];
    for (const uci of uciMoves) {
      try {
        const move = nextChess.move(uciMove(uci));
        added.push({ ...move, uci: toUci(move), number: Number(move.before.split(' ')[5]) });
      } catch { break; }
    }
    if (!added.length) { notify('That continuation is no longer legal at this position.', 'error'); return; }
    if (line) {
      setEngineEnabled(false); closeLine(); setPly(shownVariation.basePly);
      setVariation({ basePly: shownVariation.basePly, moves: [...shownVariation.moves.slice(0, shownPly), ...added] }); setVariationPly(shownPly + added.length);
      setAnnouncement(`Your own line: ${moveLabel(added.at(-1))}. Original game unchanged.`); return;
    }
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
  // "Try Bd5 instead": the better line from the position before the move, at its first move.
  const tryLine = (basePly, moves) => {
    setPlaying(false); setMode('move'); setEngineEnabled(false); setPly(basePly); setVariation({ basePly, moves }); setVariationPly(1); setMobileTab('board');
    setAnnouncement('Exploring the better move. The original game is unchanged.');
  };
  const keptLine = !variation && lastLine?.game === game && lastLine.line.basePly === ply ? lastLine : null;
  const reopenLine = index => { if (!keptLine || !index) return; setPlaying(false); setEngineEnabled(false); setMode('move'); setVariation(keptLine.line); setVariationPly(index); };
  const replayLine = () => { setStep(0); setPlaying(true); };
  const importGame = (type, source, metadata = null) => {
    const next = { ...(type === 'fen' ? gameFromFen(source) : parseGame(source)), source: metadata };
    setFlipped(metadata?.color === 'b');
    setFocusMode(false); setEngineEnabled(false); setScreen('board');
    if (type !== 'fen') review.reviewOnImport(next.id); setGuided(false); closeLine(); setGame(next); setPly(next.moves.length); setVariation(null); setVariationPly(0); setPlaying(false); setAnnotationMap({});
    setMode('move'); setPromotion(null); setModal(null); setMobileTab('board');
    notify(type === 'fen' ? 'Position loaded. Start exploring.' : 'Game loaded. The review starts by itself.');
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
      if (screen !== 'board' || drill || event.defaultPrevented || modal || promotion || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || event.target.isContentEditable) return;
      const key = event.key.toLowerCase();
      const target = moveKeyTarget(event, currentIndex, maxIndex);
      if (target !== null) { event.preventDefault(); navigate(target); }
      else if (key === 'f') { event.preventDefault(); if (!event.repeat) setFlipped(value => !value); }
      else if (key === 'k') { event.preventDefault(); goKeyMoment(); }
      else if (key === 'a') { event.preventDefault(); toggleAnnotate(); }
      else if (key === 'c') { event.preventDefault(); updateSetting('coordinates', !settings.coordinates); }
      else if (key === '?' || key === 'h') { event.preventDefault(); setModal('help'); }
      else if (key === ' ' && tag !== 'BUTTON') { event.preventDefault(); togglePlayback(); }
      else if (key === 'escape') { if (line) { view.closeLine(); return; } setMode('move'); setPlaying(false); setBoardReset(value => value + 1); setAnnouncement('Move mode. Selection cancelled.'); }
    };
    window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown);
  });
  const resultLabel = game.headers.Result === '1-0' ? 'White wins · 1–0' : game.headers.Result === '0-1' ? 'Black wins · 0–1' : game.headers.Result === '1/2-1/2' ? 'Draw · ½–½' : 'Unfinished game';
  const statusText = chess.isCheckmate() ? `Checkmate · ${chess.turn() === 'w' ? 'Black' : 'White'} wins` : chess.isStalemate() ? 'Draw · stalemate' : chess.isThreefoldRepetition() ? 'Draw by repetition (claimable)' : chess.isDrawByFiftyMoves() ? 'Draw by fifty-move rule (claimable)' : chess.isInsufficientMaterial() ? 'Draw · insufficient material' : `${chess.turn() === 'w' ? 'White' : 'Black'} to move${chess.isCheck() ? ' · in check' : ''}`;
  const filename = `${game.headers.White || 'White'}-vs-${game.headers.Black || 'Black'}`.replace(/[^a-z0-9-]/gi, '-');
  const engineElement = <EnginePanel engine={engine} fen={fen} enabled={engineEnabled} setEnabled={setEngineEnabled} count={candidateCount} setCount={setCandidateCount} depth={depth} setDepth={setDepth} bestArrow={bestArrow} setBestArrow={setBestArrow} multiArrows={multiArrows} setMultiArrows={setMultiArrows} onExplore={uciMoves => { explore(uciMoves); setMobileTab('board'); setModal(null); }} />;
  const stopEngine = () => setEngineEnabled(false);
  const explainMove = open => { if (open) practice.reveal(); view.setExplain(open); };
  const showReview = explain => { setFocusMode(false); setMobileTab('review'); explainMove(explain); };
  const retry = practice.exercise ? () => startPractice([practice.exercise], true) : null;
  const openPractice = () => {
    // In-game practice is an overlay. Keep the active review and its exact move.
    if (screen === 'home' && location.pathname === '/') {
      window.history.pushState({ practiceFromHome: true }, '', '/practice');
    }
    setPlaying(false); practice.store.load(); setModal('practice');
  };
  const closePractice = (next = null) => {
    if (location.pathname === '/practice') {
      if (!next && window.history.state?.practiceFromHome) { window.history.back(); return; }
      writeWorkspaceRoute('/' + location.search + location.hash, { replace: true });
    }
    setModal(next);
  };
  // Automatic engine analysis can run before the player enters guided review.
  const reviewing = game.moves.length > 0 && Boolean(guided || variation || line);
  const showExport = !reviewing && !layout.condensed;
  const openExport = () => setModal('export');
  const backLabel = game.source?.returnReportId ? '← Back to player report' : '← Back';
  if (drill) return <Suspense fallback={<p role="status">Opening practice…</p>}>
    <PracticeSession queue={drill.queue} coordinator={coordinator} practice={practice} settings={settings} appearance={appearanceButton}
      back={drill.fromReview ? 'Back to the review' : 'Back to practice'}
      onClose={answered => { setDrill(null); if (!drill.fromReview) setModal('practice'); else if (answered) practice.reveal(); drill.resume?.(); }} />
  </Suspense>;
  return <div className={`app workspace-new ${screen === 'home' ? 'home-screen' : screen === 'games' ? 'history-screen' : ''} ${focusMode ? 'focus-view' : ''} ${screen === 'board' && layout.short ? 'layout-short' : ''} ${settings.animation ? '' : 'motion-off'}`}>
    <a className="skip-link" href={screen === 'board' ? '#analysis-board' : '#product-main'}>{screen === 'board' ? 'Skip to chessboard' : 'Skip to content'}</a>
    {screen !== 'board' && <SiteHeader dark={dark} toggle={toggleTheme} onHome={goHome}
      onPractice={openPractice} tools={{
        onRecent: screen === 'home' ? () => local.show() : null,
        onSettings: () => setModal('settings'), onHelp: () => setModal('help'),
      }}>
      {(screen === 'games' || screen === 'player-report') && <>
        {screen === 'games'
          ? <button aria-label="Import game" title="Import a game or switch account" onClick={() => setModal('import')}><Upload size={17} />Import</button>
          : <button aria-label="← Back to games" onClick={() => { batch.pause(); goGames(); }}><ArrowLeft size={17} />Games</button>}
        <button aria-label={screen === 'games' ? 'Recent games' : 'Recent local games'} onClick={() => local.show()}><History size={17} />Recent</button>
        <button aria-label="Recent player reports" onClick={() => setModal('reports')}><ChartNoAxesColumn size={17} />Reports</button>
      </>}
    </SiteHeader>}
    <div id="product-main" tabIndex={-1}>
    {screen === 'missing' && <main className="product-page">
      <h1>Page not found</h1>
      <p>This address doesn’t match a Linea page. Check the link or choose a destination above.</p>
      <a className="button primary" href="/">Return home</a>
    </main>}
    {screen === 'opening' && <p role="status">Opening saved game…</p>}
    {screen === 'home' && <HomePage paused={Boolean(modal)} motionEnabled={settings.animation} onImport={() => setModal('import')} />}
    {screen === 'games' && <GamesPage state={browseState} browser={browser} onAnalyze={analyze} onOpen={row => importGame('pgn', row.pgn, { provider: row.provider, id: row.id, url: row.url, username: row.username || browseState.username, color: row.color })} />}
    {screen === 'player-report' && <Suspense fallback={<p role="status">Opening player report…</p>}>
      <PlayerReportPage state={batchState} batch={batch} onOpen={openMoment}
        onPractise={positions => { practice.store.add(positions, true); setModal('practice'); }} />
    </Suspense>}
    {screen === 'board' && <main className="workspace">
      <h1 className="sr-only">{game.isSample ? 'Ruy Lopez · an open-ended study' : game.headers.Event && game.headers.Event !== '?' ? game.headers.Event : 'Your game'} · {resultLabel}</h1>
      <nav className="workspace-actions workspace-topbar" aria-label="Game controls" data-stage={reviewing ? 'review' : 'overview'}>
        <SiteLogo className="workspace-brand" onHome={goHome} />
        <button className="text-button workspace-back" title={backLabel} aria-label={backLabel}
          onClick={game.source?.returnReportId ? () => openReport(game.source.returnReportId) : goGames}>
          <ArrowLeft size={17} aria-hidden="true" /><span>{game.source?.returnReportId ? 'Back to report' : 'Back'}</span>
        </button>
        <div className="workspace-game">
          <span className="sample-badge sr-only">{game.isSample ? 'SAMPLE GAME' : game.source?.provider === 'chess.com' ? 'CHESS.COM' : game.source?.provider === 'lichess' ? 'LICHESS' : !game.moves.length ? 'POSITION' : 'IMPORTED PGN'}</span>
          <div className={reviewing || !game.moves.length ? 'sr-only' : 'game-opening'}><OpeningInfo opening={opening} /></div>
          {!game.moves.length && <strong>Position analysis</strong>}
          {reviewing && <div className="game-progress">
            <span><b>Review</b> {mainPly} / {game.moves.length}</span>
            <progress aria-label="Review progress" value={mainPly} max={game.moves.length} />
          </div>}
        </div>
        {reviewing && <button className="text-button practice-trigger" onClick={openPractice} aria-label="Practice" title="Practice">
          <Target size={17} aria-hidden="true"/><span>Practice</span>
        </button>}
        <button className="text-button workspace-tools" aria-label="Analysis tools" title="Analysis tools" onClick={() => setModal('tools')}><SlidersHorizontal size={17} aria-hidden="true" /><span>Analysis tools</span></button>
        {showExport && <button className="text-button workspace-export" onClick={openExport}><Download size={17} />Export</button>}
        <OverflowMenu label="More actions" items={[
          ...(!showExport ? [{ key: 'export', icon: Download, label: 'Export', onSelect: openExport }] : []),
          { key: 'new', icon: FileText, label: 'New analysis', onSelect: requestNewAnalysis },
          ...(!reviewing ? [{ key: 'practice', icon: Target, label: 'Practice', onSelect: openPractice }] : []),
        ]} />
        {appearanceButton}
      </nav>
      {(local.error || local.notice) && <div className={`local-save-notice ${local.error ? 'inline-error' : ''}`} role={local.error ? 'alert' : 'status'}>{local.error || local.notice}{local.error && <button className="text-button" onClick={() => local.retry()}>Retry saving</button>}</div>}
      <nav className="mobile-tabs" aria-label="Analysis workspace views">{[['board', Grid3X3, 'Board'], ['review', Sparkles, 'Review']].map(([key, Icon, label]) => <button key={key} className={mobileTab === key ? 'selected' : ''} aria-pressed={mobileTab === key} onClick={() => view.showTab(key)}><Icon size={16} />{label}</button>)}</nav>
      <CoachFocus comment={review.comment} diagram={review.marks} played={review.lines.played[0]} boardOnly={layout.phone}
        position={`${game.id}/${ply}/${variation ? variationPly : 'game'}/${review.record?.type}/${review.lines.played[0]?.before}/${review.lines.played[0]?.uci}`}
        hiddenBoard={layout.phone && mobileTab!=='board'} onShowBoard={()=>view.showTab('board')}
        enabled={coaching && !modal && !promotion && !review.preview && !line && !liveArrows.length}>
      <div className={`analysis-layout ${!focusMode && !game.isSample && game.moves.length ? 'full-review' : ''} ${variation ? 'has-variation' : ''}`}>
        <section id="analysis-board" tabIndex={-1} hidden={layout.phone && mobileTab !== 'board'} className="board-column" aria-label="Interactive analysis board">
          <div className="player-align"><PlayerRow color={topColor} game={game} chess={chess} history={history} mainPly={mainPly} settings={settings} material={material} /></div>
          <div className={`board-and-eval ${enteredGame !== game.id ? 'board-enter' : ''}`}><EvaluationBar line={boardEvaluation} flipped={flipped} thinking={!line && (engine.status === 'thinking' || Boolean(variation) && review.branch.status === 'thinking')} /><Board chess={chess} flipped={flipped} settings={settings} lastMove={lastMove} annotations={annotations} feedback={boardRecord} explanationMarks={line || !coaching ? [] : review.marks.marks} explanationArrows={line || !coaching || liveArrows.length ? [] : review.marks.arrows} onAnnotate={annotate} mode={mode} tool={annotationTool} ink={ink} engineArrows={engineArrows} onMove={movePiece} announce={setAnnouncement} resetKey={boardReset} onInteraction={() => setPlaying(false)} /></div>
          <div className="player-align"><PlayerRow color={bottomColor} game={game} chess={chess} history={history} mainPly={mainPly} settings={settings} material={material} /></div>
          {mode !== 'move' && <div className="annotation-notice"><PencilLine size={14} /><span><strong>{mode === 'erase' ? 'Eraser mode.' : 'Annotation mode.'}</strong> {mode === 'erase' ? 'Tap a square to erase its marks.' : annotationTool === 'arrow' ? 'Tap a start, then a destination.' : 'Tap to highlight. Drag to draw.'} Moves are locked.</span><IconButton icon={X} label="Exit annotation mode" onClick={() => setMode('move')} /></div>}
          <span className="sr-only move-counter" aria-live="polite">Move <strong>{currentIndex}</strong> of {maxIndex}</span>
          {(layout.phone || focusMode) && <BoardReview onNavigate={navigateGame} onRetry={retry} game={game} screen={review} ply={ply} variation={variation} variationPly={variationPly} playing={playing} onTogglePlay={togglePlayback} onReplay={replayLine}
            onShowLine={view.showLine} onCloseLine={view.closeLine} onTry={tryLine} onDetails={showReview} onReturn={returnToGame} onSearch={stopEngine} />}
          {focusMode && <button className="text-button exit-focus" onClick={() => setFocusMode(false)}><Minimize2 size={14} />Exit focus view</button>}
          <span className="sr-only">{statusText}. {material.label}</span>
        </section>
        {!focusMode && <div className="review-column" hidden={layout.phone && mobileTab === 'board'}>
          <ReviewPanel onRetry={retry} game={game} screen={review} ply={ply} variation={variation} variationPly={variationPly} lastLine={keptLine} playing={playing} onTogglePlay={togglePlayback}
            onStart={() => { setPlaying(false); setGuided(true); }} onOverview={() => { setPlaying(false); setGuided(false); view.setExplain(false); }} onNavigate={navigateGame} onVariationNavigate={navigate} onReturn={returnToGame} onReopenLine={reopenLine} onTry={tryLine} onReplay={replayLine} onSearch={stopEngine}
            onShowLine={view.showLine} onCloseLine={view.closeLine} lineAtBoard={layout.phone} compactLine={!layout.desktop || layout.short} explain={view.explain} onExplain={explainMove} onKeyMoment={goKeyMoment} />
        </div>}
      </div>
      </CoachFocus>
    </main>}
    </div>
    <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
    {toast && <div className={`toast ${toast.type}`} role="status">{toast.type === 'error' ? <CircleHelp size={17} /> : <Check size={17} />}<span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={14} /></button></div>}
    {modal === 'practice' && <PracticeDialog practice={practice} onClose={() => closePractice()} onStart={startPractice} onImport={() => closePractice('import')} />}
    {modal === 'reports' && <Suspense fallback={null}><SavedReportsDialog batch={batch} onOpen={openReport} onClose={() => setModal(null)} /></Suspense>}
    {modal === 'import' && <ProductImportDialog onClose={() => setModal(null)} imports={imports} onBrowse={(provider, username) => { setPlaying(false); setEngineEnabled(false); browser.search(provider, username); setScreen('games'); setModal(null); writeWorkspaceRoute(`/games/${provider}/${encodeURIComponent(username)}`); }} />}
    {modal === 'library' && <LibraryDialog local={{ ...local, notice: openError || local.notice }} offlineNotice={offlineNotice}
      onReports={() => { local.close(); setModal('reports'); }} clearPractice={practice.store.clear}
      onClose={() => { local.close(); setOpenError(''); setModal(null); }} />}
    {modal === 'tools' && <Modal title="Analysis tools" subtitle="Position engine and board marks. Closing this does not stop or restart analysis." onClose={() => setModal(null)} className="tools-drawer">
      <div className="tools-section"><h3>Board</h3><div className="board-toolbar"><button className={`tool-label ${mode === 'annotate' ? 'active' : ''}`} aria-pressed={mode === 'annotate'} onClick={() => { toggleAnnotate(); setModal(null); }}><PencilLine size={16} /><span>Annotate</span><kbd>A</kbd></button><div className="annotation-colors" aria-label="Annotation colors">{COLORS.map(color => <button key={color.name} aria-label={`${color.name} annotation color`} aria-pressed={ink === color.value} className={ink === color.value ? 'chosen' : ''} style={{ '--ink': color.value }} onClick={() => { setInk(color.value); setMode('annotate'); setPlaying(false); setModal(null); }} />)}</div><span className="toolbar-divider" /><IconButton icon={CornerUpRight} label="Two-tap arrow tool: choose the start, then the destination" active={mode === 'annotate' && annotationTool === 'arrow'} onClick={() => { setAnnotationTool(annotationTool === 'arrow' ? 'free' : 'arrow'); setMode('annotate'); setPlaying(false); setModal(null); }} /><IconButton icon={Square} label="Square highlight tool" active={mode === 'annotate' && annotationTool === 'square'} onClick={() => { setAnnotationTool(annotationTool === 'square' ? 'free' : 'square'); setMode('annotate'); setPlaying(false); setModal(null); }} /><IconButton icon={Eraser} label="Eraser: remove annotations touching a square" active={mode === 'erase'} onClick={() => { setMode(mode === 'erase' ? 'move' : 'erase'); setPlaying(false); setModal(null); }} /><IconButton icon={Trash2} label="Clear annotations for this position" onClick={clearAnnotations} disabled={!annotations.length} /><IconButton icon={Grid3X3} label="Toggle board coordinates (C)" active={settings.coordinates} onClick={() => updateSetting('coordinates', !settings.coordinates)} /><IconButton icon={focusMode ? Minimize2 : Maximize2} label={focusMode ? 'Exit expanded board view' : 'Expand board into focus view'} active={focusMode} onClick={() => { setFocusMode(!focusMode); setMobileTab('board'); setModal(null); }} /></div>
        <div className="tools-copy">
          <button className="text-button" aria-label="Flip board (F)" aria-pressed={flipped} onClick={() => { setFlipped(value => !value); setModal(null); }}>Flip board <kbd>F</kbd></button>
          {maxIndex > 0 && <PlaybackSettings speed={speed} setSpeed={setSpeed} playing={playing} current={currentIndex} total={maxIndex}
            onSelect={index => { navigate(index); setModal(null); }} onToggle={() => { togglePlayback(); setModal(null); }} />}
          <button className="text-button" onClick={() => { setModal(null); copy('FEN'); }}><Clipboard size={14} />Copy FEN</button><button className="text-button" onClick={() => { setModal(null); copy('PGN'); }}><FileText size={14} />Copy PGN</button><button className="text-button" onClick={() => { imports.store.setTab('fen'); imports.store.setProductDraft({ productSource: 'secondary' }); setModal('import'); }}>Load FEN</button><button className="text-button" onClick={() => local.show()}>Recent local games</button>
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
