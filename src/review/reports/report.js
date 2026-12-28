import { detectOpening } from '../../openings.js';
import { readDeepRecord } from '../deep/record.js';
import { DEEP_SETTINGS } from '../deep/rules.js';
import { reviewPositions } from '../engine/positions.js';
import { readRecord, savedPosition } from '../engine/record.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from '../engine/settings.js';
import { GRADING } from '../grading/config.js';
import { PHASE_RULES, PHASES, phaseOf } from '../grading/phases.js';
import { gameScores } from '../grading/score.js';
import { SCORES } from '../grading/scoreConfig.js';
import { exerciseAt } from '../practice/exercises.js';
import { SPECIAL, SPECIAL_SEARCH } from '../special/config.js';
import { readSpecialRecord } from '../special/record.js';
import { labelDoubt, shownLabel } from '../ui/evaluation.js';
import { ERRORS, FEEDBACK } from '../ui/labels.jsx';
import { evidenceOf, reviewView } from '../ui/reviewView.js';
import { readGame } from './selection.js';

const versions = { engine: REVIEW_ENGINE.version, scan: REVIEW_SETTINGS.version, deep: DEEP_SETTINGS.version,
  search: SPECIAL_SEARCH.version, grading: GRADING.version, special: SPECIAL.version, accuracy: SCORES.version, phases: PHASE_RULES.version };

export const pending = item => ({ ...item, status: 'pending', moves: [], accuracy: null, available: false });

function clockSeconds(clock) {
  const parts = /^(\d+):([0-5]\d):([0-5]\d(?:\.\d+)?)$/.exec(clock);
  return parts ? +parts[1] * 3600 + +parts[2] * 60 + +parts[3] : null;
}

// A saved status is not evidence: validate positions and let today's deep and special
// rules decide whether more searches are needed. Coach-only threats don't affect reports.
export async function inspectGame(library, item, username, { index, book }) {
  const row = pending(item);
  const game = await readGame(library, item, username);
  if (!game) return { row: { ...row, status: 'unavailable', error: 'Saved game missing or changed.' } };
  row.available = true;
  row.opening = detectOpening(game, index).name;
  const rating = game.headers[item.color === 'w' ? 'WhiteElo' : 'BlackElo'];
  row.observedRating = /^\d{2,4}$/.test(rating) && Number(rating) > 0 ? Number(rating) : null;
  const target = { gameKey: item.key, signature: item.signature };
  const record = await library.readReview(target);
  if (!record) return { game, row };
  const plan = reviewPositions(game), context = { ...target, plan };
  const scan = readRecord(record, context);
  row.done = Object.keys(scan?.results ?? {}).length;
  row.total = plan.length;
  row.status = 'partial';
  if (row.done !== row.total) {
    // The library protects a finished scan from replacement, even if damaged.
    if (record.status === 'complete') return { row: { ...row, status: 'unavailable', error: 'Saved scan is incomplete or incompatible.' } };
    return { game, row };
  }
  const quick = plan.map(position => savedPosition(position, scan.results[position.ply]));
  const deeper = readDeepRecord(await library.readDeep(target), context)?.results ?? {};
  const special = readSpecialRecord(await library.readSpecial(target), context)?.results ?? {};
  const view = reviewView({ quick, finished: true, deeper, special, book, early: false });
  if (!view.deep.complete) return { game, row: { ...row, waiting: 'deep' } };
  if (Object.values(view.grades.moves).some(grade => grade.special?.waiting)) return { game, row: { ...row, waiting: 'special' } };

  const scores = gameScores(quick, { quick: view.quickMoves, deep: view.deep, headers: game.headers });
  const { value, reason } = scores.accuracy[item.color];
  const moves = [];
  for (const [i, move] of game.moves.entries()) {
    if (move.color !== item.color) continue;
    const grade = view.grades.moves[i + 1], label = shownLabel(grade);
    if (!label) throw new Error('Some move labels are unavailable.');
    moves.push({ ply: i + 1, number: move.number, san: move.san, phase: phaseOf(quick[i].fen), label,
      before: grade.before, loss: grade.loss, seconds: clockSeconds(move.clock), doubt: labelDoubt(grade), error: ERRORS.includes(label) });
  }
  const review = { view, grades: view.grades, special: { status: 'complete' }, evidence: ply => evidenceOf(view, deeper, ply) };
  const exercises = moves.filter(m => m.error && !m.doubt).sort((a, b) => b.loss - a.loss).slice(0, 5)
    .map(m => exerciseAt(game, review, item.signature, m.ply)).filter(Boolean);
  return { row: { ...row, status: 'reviewed', accuracy: value, accuracyReason: reason, rating: scores.rating[item.color], moves, exercises } };
}

function results(games) {
  const counts = { win: 0, draw: 0, loss: 0 };
  for (const game of games) counts[game.result]++;
  return counts;
}
function accuracy(games) {
  const scored = games.filter(game => Number.isFinite(game.accuracy));
  return { scored: scored.length, meanGameAccuracy: scored.length ? scored.reduce((sum, game) => sum + game.accuracy, 0) / scored.length : null };
}
function groups(games, field) {
  return [...new Set(games.map(game => game[field]))].map(name => {
    const group = games.filter(game => game[field] === name), moves = group.flatMap(game => game.moves);
    return { name, count: group.length, ...results(group), ...accuracy(group), moves: moves.length, errors: moves.filter(move => move.error).length };
  });
}

export function buildReport(games, bookAvailable = true) {
  const reviewed = games.filter(game => game.status === 'reviewed');
  const moves = reviewed.flatMap(({ key, opponent, color, moves }) => moves.map(move => ({ ...move, key, opponent, color })));
  const moments = moves.filter(move => move.error).sort((a, b) => b.loss - a.loss);
  const exercises = reviewed.flatMap(game => game.exercises ?? []).sort((a, b) => b.loss - a.loss).slice(0, 5);
  const ahead = reviewed.filter(g => g.moves.some(m => m.before >= 80));
  const behind = reviewed.filter(g => g.moves.some(m => m.before <= 20));
  const timed = moves.filter(m => Number.isFinite(m.seconds)), low = timed.filter(m => m.seconds <= 30);
  const dated = reviewed.filter(g => g.date && Number.isFinite(g.accuracy)).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const half = Math.floor(dated.length / 2);
  const observations = {
    ahead: ahead.length, converted: ahead.filter(g => g.result === 'win').length,
    behind: behind.length, saved: behind.filter(g => g.result !== 'loss').length,
    timed: timed.length, low: low.length, errorsLow: low.filter(m => m.error).length,
    trend: half >= 3 ? { count: half, early: accuracy(dated.slice(0, half)).meanGameAccuracy, late: accuracy(dated.slice(-half)).meanGameAccuracy } : null,
  };
  const distribution = Object.fromEntries(Object.keys(FEEDBACK).map(label => [label, 0]));
  for (const move of moves) distribution[move.label]++;
  const phases = PHASES.map(name => {
    const part = moves.filter(move => move.phase === name);
    return { name, moves: part.length, errors: part.filter(move => move.error).length,
      meanLoss: part.length ? part.reduce((sum, move) => sum + move.loss, 0) / part.length : null };
  });
  return { versions, games: games.map(({ exercises: _drills, ...game }) => game), exercises, observations,
    selected: games.length, results: results(games), completed: reviewed.length, ...accuracy(reviewed),
    unavailable: games.filter(game => game.status === 'unavailable').length, bookAvailable,
    openings: groups(games, 'opening'), distribution, moveCount: moves.length, moments, phases,
    gamesWithErrors: new Set(moments.map(move => move.key)).size, byColor: groups(reviewed, 'color'), byFormat: groups(reviewed, 'format') };
}
