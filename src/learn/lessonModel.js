import { Chess } from 'chess.js';

// Pure lesson logic shared by the Learn pages, the unit tests and the Stockfish
// verification script. A lesson is plain data; nothing here touches the DOM.
export const START_FEN = new Chess().fen();
export const CHAPTER_KINDS = { main: 'Main line', strategy: 'Strategy', accepted: 'Accepted', declined: 'Declined', counter: 'Counterplay', trap: 'Trap', defense: 'Defence', risk: 'Risk' };

// Replays SAN moves from the start. Throws on the first illegal move, naming it.
export function replay(sans) {
  const chess = new Chess(), positions = [{ fen: chess.fen(), move: null }];
  for (const [index, san] of sans.entries()) {
    let move;
    try { move = chess.move(san); } catch { move = null; }
    if (!move || move.san !== san) throw new Error(`Illegal or non-canonical move ${index + 1}: ${san}${move ? ` (canonical ${move.san})` : ''}`);
    positions.push({ fen: chess.fen(), move: { san: move.san, from: move.from, to: move.to, color: move.color, piece: move.piece, number: Math.floor(index / 2) + 1 } });
  }
  return positions;
}
export const chapterMoves = chapter => chapter.moves.map(entry => Array.isArray(entry) ? entry[0] : entry);
export const chapterNote = (chapter, index) => { const entry = chapter.moves[index]; return Array.isArray(entry) ? entry[1] || '' : ''; };
export function moveText(sans, from = 0) {
  return sans.map((san, index) => index % 2 === 0 ? `${index / 2 + 1}. ${san}` : index === from ? `${(index + 1) / 2}... ${san}` : san).slice(from).join(' ');
}
// The moves a learner must find: their own colour, from the exercise's first ply.
export function learnerPlies(practice) {
  return practice.moves.map((_, index) => index).filter(index => index >= practice.start && (index % 2 === 0 ? 'w' : 'b') === practice.side);
}
export function judgeMove(practice, ply, san) {
  if (san === practice.moves[ply]) return 'correct';
  return (practice.also?.[ply] || []).includes(san) ? 'playable' : 'wrong';
}

// Every structural rule a lesson must satisfy. Returns human-readable problems.
export function validateLesson(lesson) {
  const problems = [], fail = message => problems.push(`${lesson.id}: ${message}`);
  const legal = (label, sans) => { try { return replay(sans); } catch (error) { fail(`${label}: ${error.message}`); return null; } };
  for (const field of ['id', 'name', 'eco', 'side', 'tagline']) if (!lesson[field]) fail(`missing ${field}`);
  if (!legal('setup', lesson.setup)) return problems;
  for (const list of ['idea', 'compensation', 'risks', 'sources', 'chapters', 'practice', 'quiz']) if (!lesson[list]?.length) fail(`${list} is empty`);
  const ids = new Set();
  for (const chapter of lesson.chapters || []) {
    if (ids.has(chapter.id)) fail(`duplicate chapter ${chapter.id}`); ids.add(chapter.id);
    if (!CHAPTER_KINDS[chapter.kind]) fail(`${chapter.id}: unknown kind ${chapter.kind}`);
    const sans = chapterMoves(chapter);
    if (!legal(`chapter ${chapter.id}`, sans)) continue;
    if (lesson.setup.some((san, index) => sans[index] !== san)) fail(`${chapter.id}: does not start from the gambit position`);
    if (!chapter.verdict?.text) fail(`${chapter.id}: missing verdict`);
    if (!chapter.verdict?.mate && !(chapter.verdict?.white?.length === 2 && chapter.verdict.white[0] <= chapter.verdict.white[1])) fail(`${chapter.id}: verdict needs an evaluation range`);
    if (!chapter.moves.some(entry => Array.isArray(entry) && entry[1])) fail(`${chapter.id}: no move is explained`);
  }
  for (const kind of ['main', 'trap']) if (!(lesson.chapters || []).some(chapter => chapter.kind === kind)) fail(`no ${kind} chapter`);
  if (!(lesson.chapters || []).some(chapter => ['declined', 'counter'].includes(chapter.kind))) fail('no declined or counter chapter');
  const sides = new Set();
  for (const practice of lesson.practice || []) {
    if (ids.has(practice.id)) fail(`duplicate id ${practice.id}`); ids.add(practice.id); sides.add(practice.side);
    const positions = legal(`practice ${practice.id}`, practice.moves);
    if (!positions) continue;
    const plies = learnerPlies(practice);
    if (plies.length < 3) fail(`${practice.id}: fewer than three moves to find`);
    if (plies.at(-1) !== practice.moves.length - 1) fail(`${practice.id}: must end on the learner's move`);
    for (const ply of plies) {
      if (!practice.hints?.[ply]) fail(`${practice.id}: no hint for ply ${ply}`);
      const before = new Chess(positions[ply].fen);
      for (const san of practice.also?.[ply] || []) { try { before.move(san); before.undo(); } catch { fail(`${practice.id}: alternative ${san} is illegal at ply ${ply}`); } }
    }
  }
  if (lesson.practice?.length && sides.size < 2) fail('practice must cover both sides');
  for (const [index, item] of (lesson.quiz || []).entries()) {
    if (!item.q || !item.why || !(item.options?.length >= 3)) fail(`quiz ${index + 1}: incomplete`);
    if (!(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < (item.options?.length || 0))) fail(`quiz ${index + 1}: answer out of range`);
  }
  for (const source of lesson.sources || []) if (!source.label || source.url && !/^https:\/\//.test(source.url)) fail('source needs a label and an https link');
  return problems;
}

// Local progress. One versioned key; a damaged value reads as no progress.
export const PROGRESS_KEY = 'linea-learn-v1';
export function readProgress(storage = globalThis.localStorage) {
  try { const value = JSON.parse(storage.getItem(PROGRESS_KEY)); return value && typeof value === 'object' && !Array.isArray(value) && value.lessons && typeof value.lessons === 'object' ? value : { lessons: {} }; }
  catch { return { lessons: {} }; }
}
export function writeProgress(progress, storage = globalThis.localStorage) {
  try { storage.setItem(PROGRESS_KEY, JSON.stringify(progress)); return true; } catch { return false; }
}
export function recordProgress(progress, lessonId, change) {
  const current = progress.lessons[lessonId] || { chapters: {}, practice: {}, quiz: null };
  return { ...progress, lessons: { ...progress.lessons, [lessonId]: change({ chapters: { ...current.chapters }, practice: { ...current.practice }, quiz: current.quiz }) } };
}
// Works from a loaded lesson or from the catalogue's summary of one
// ({ chapters: [ids], practice: [ids], quiz: count }), so the explorer can show
// progress for every lesson without loading any of them.
export const lessonSummary = lesson => ({ chapters: lesson.chapters.map(chapter => chapter.id), practice: lesson.practice.map(item => item.id), quiz: lesson.quiz.length });
export function lessonProgress(lesson, progress, id = lesson.id) {
  const summary = Array.isArray(lesson.quiz) ? lessonSummary(lesson) : lesson;
  const saved = progress.lessons[id] || { chapters: {}, practice: {}, quiz: null };
  const chapters = summary.chapters.filter(chapter => saved.chapters?.[chapter]).length;
  const practice = summary.practice.filter(item => saved.practice?.[item]?.solved).length;
  const quiz = saved.quiz ? Math.min(summary.quiz, saved.quiz.best) : 0;
  const done = chapters + practice + quiz, total = summary.chapters.length + summary.practice.length + summary.quiz;
  return { chapters, practice, quiz, done, total, percent: total ? Math.round(done / total * 100) : 0 };
}

// Evaluation text for a stored Stockfish result (White's point of view, pawns).
export function evaluationText(result) {
  if (!result) return 'Not evaluated';
  if (result.mate !== null && result.mate !== undefined) return result.mate === 0 ? 'Checkmate' : `Mate in ${Math.abs(result.mate)} for ${result.mate > 0 ? 'White' : 'Black'}`;
  const pawns = result.cp / 100;
  return `${pawns > 0 ? '+' : pawns < 0 ? '−' : ''}${Math.abs(pawns).toFixed(2)}`;
}
export function withinVerdict(verdict, result) {
  if (!result) return false;
  if (verdict.mate) return result.mate !== null && result.mate !== undefined;
  if (result.mate !== null && result.mate !== undefined) return result.mate > 0 ? verdict.white[1] >= 99 : verdict.white[0] <= -99;
  return result.cp / 100 >= verdict.white[0] && result.cp / 100 <= verdict.white[1];
}
