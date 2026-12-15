import { Chess } from 'chess.js';
import { moveLabel, parseGame, uciMove } from './chess.js';
import { accuracyFromLoss, whiteWinPercent } from './accuracy.js';
import { reportPhase } from './playerReport.js';
import { standingThreat, threatStatus, winningCaptures } from './coachTeach.js';
import { missedMateInOne } from './classificationRules.js';
import { exerciseFromRecord } from './exercises.js';

// A player's profile over several reviewed games. Everything is counted from
// the stored review records of those games; nothing is fetched and nothing is
// fitted. Every figure carries its sample size, and a figure from too small a
// sample is marked as not reliable so that it is shown as an observation only.
export const PLAYER_PROFILE_VERSION = 'linea-player-profile-1';
export const PROFILE_MINIMUM = Object.freeze({
  games: 5,          // games for a per-game rate (by color, time control, opening)
  decisions: 30,     // moves for an accuracy figure
  chances: 4,        // games in the denominator of conversion and defence rates
  pattern: 3,        // occurrences of a mistake pattern...
  patternGames: 2,   // ...in at least this many games
  trend: 6,          // dated games for a trend
  clockMoves: 40,    // moves with a clock reading for time figures
});
const SERIOUS = new Set(['mistake', 'blunder', 'miss']);
const ERRORS = new Set(['inaccuracy', 'mistake', 'blunder', 'miss']);
const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const round = (value, digits = 1) => value === null || value === undefined ? null : Math.round(value * 10 ** digits) / 10 ** digits;
const chance = (score, color) => { const white = whiteWinPercent(score); return white === null ? null : color === 'w' ? white : 100 - white; };

// The mistake patterns, each with what it means and what to do about it.
export const PATTERNS = Object.freeze({
  'missed-mate': { name: 'Missed checkmates', area: 'tactics', advice: 'Before every move in a winning attack, list the checks. A mate in one or two is found by looking, not by calculating.' },
  'allowed-mate': { name: 'Walking into mate', area: 'defence', advice: 'When your king is short of squares, check every enemy check before you move.' },
  'missed-win': { name: 'Winning chances not taken', area: 'tactics', advice: 'After an opponent’s mistake, stop and ask what has changed. The winning move is usually forcing.' },
  'hung-piece': { name: 'Pieces left to be taken', area: 'tactics', advice: 'Before you let go of a piece, look at every capture your opponent will have afterwards.' },
  'ignored-threat': { name: 'Threats left standing', area: 'defence', advice: 'Start every move by asking what the opponent’s last move threatens.' },
  'missed-capture': { name: 'Free material not taken', area: 'tactics', advice: 'Ask of every enemy piece whether it is defended. A piece that nobody defends can simply be taken.' },
  opening: { name: 'Opening errors', area: 'opening', advice: 'In the first twelve moves, develop a new piece with each move, castle, and avoid moving a piece twice without a reason.' },
  endgame: { name: 'Endgame errors', area: 'endgame', advice: 'With few pieces left, activate the king, count pawn races, and check for stalemate before a quiet move.' },
  positional: { name: 'Quiet-position errors', area: 'positional', advice: 'When nothing is attacked, improve your worst-placed piece and compare what each candidate move controls.' },
});

// One pattern for one error, from the board and the stored lines, most specific first.
export function errorPattern(move, record) {
  const before = new Chess(move.before), after = new Chess(move.after), sign = move.color === 'w' ? 1 : -1;
  const root = record.comparisonBefore || record.before, reply = record.after?.pv?.[0], best = root?.pv?.[0];
  if (missedMateInOne(move) || (Number.isFinite(root?.mate) && root.mate !== null && root.mate * sign > 0 && record.type === 'miss')) return 'missed-mate';
  const afterScore = record.comparisonAfter || record.after;
  if (Number.isFinite(afterScore?.mate) && afterScore.mate !== null && afterScore.mate * sign < 0 && !(Number.isFinite(root?.mate) && root.mate !== null && root.mate * sign < 0)) return 'allowed-mate';
  // The opponent's stored reply takes something for nothing, or with a cheaper piece.
  const taken = reply && !after.isGameOver() ? winningCaptures(after, 2).find(item => item.move.from + item.move.to + (item.move.promotion || '') === reply) : null;
  if (taken) {
    const threat = standingThreat(before);
    return threat && threat.kind === 'capture' && threatStatus(threat, move, after) === 'remains' ? 'ignored-threat' : 'hung-piece';
  }
  if (record.type === 'miss') return 'missed-win';
  if (best && winningCaptures(before, 2).some(item => item.move.from + item.move.to + (item.move.promotion || '') === best)) return 'missed-capture';
  const phase = reportPhase(move);
  return phase === 'opening' ? 'opening' : phase === 'endgame' ? 'endgame' : 'positional';
}

// Clock readings like "0:09:58.3" in seconds.
export function clockSeconds(text) {
  const parts = typeof text === 'string' ? text.split(':').map(Number) : [];
  if (parts.length < 2 || parts.length > 3 || parts.some(value => !Number.isFinite(value) || value < 0)) return null;
  return parts.reduce((total, value) => total * 60 + value, 0);
}
function timeControl(headers) {
  const match = /^(\d+)(?:\+(\d+))?$/.exec(headers?.TimeControl || '');
  return match ? { base: Number(match[1]), increment: Number(match[2] || 0) } : null;
}

// Reviewed games ready for the profile, from a batch manifest and its report.
export function profileGames(manifest, report) {
  const ready = new Map(report.games.filter(game => game.ready).map(game => [game.key, game]));
  return manifest.selectedGames.flatMap(item => {
    const entry = ready.get(item.key);
    if (!entry) return [];
    const game = parseGame(item.pgn);
    return [{ key: item.key, signature: item.signature, game, color: item.color, records: item.snapshot.records, generation: item.snapshot.generation, result: entry.result, format: item.format || 'unknown',
      date: item.date || null, opening: item.opening?.source !== 'unavailable' && item.opening?.name ? item.opening.name : null, accuracy: entry.accuracy }];
  });
}

function group(games, keyOf) {
  const groups = new Map();
  for (const game of games) {
    const key = keyOf(game);
    if (key === null || key === undefined) continue;
    const entry = groups.get(key) || { key, games: 0, win: 0, draw: 0, loss: 0, unknown: 0, accuracies: [], serious: 0 };
    entry.games++; entry[game.result]++; if (Number.isFinite(game.accuracy)) entry.accuracies.push(game.accuracy); entry.serious += game.serious;
    groups.set(key, entry);
  }
  return [...groups.values()].map(entry => {
    const decided = entry.win + entry.draw + entry.loss;
    return { key: entry.key, games: entry.games, win: entry.win, draw: entry.draw, loss: entry.loss, score: decided ? round(100 * (entry.win + entry.draw / 2) / decided) : null,
      accuracy: round(mean(entry.accuracies)), seriousPerGame: round(entry.serious / entry.games, 2), reliable: entry.games >= PROFILE_MINIMUM.games };
  }).sort((a, b) => b.games - a.games || String(a.key).localeCompare(String(b.key)));
}

export function buildPlayerProfile(games) {
  const phases = { opening: [], middlegame: [], endgame: [] }, phaseSerious = { opening: 0, middlegame: 0, endgame: 0 };
  const patterns = {}, perGame = [], clock = { moves: 0, troubleMoves: 0, errors: 0, troubleErrors: 0, errorThink: [], soundThink: [], lostOnTime: 0, games: 0 };
  let decisions = 0;
  for (const item of games) {
    const { game, color, records } = item, control = timeControl(game.headers);
    let serious = 0, best = null, worst = null, previousClock = control?.base ?? null, clocked = 0;
    game.moves.forEach((move, index) => {
      const record = records[index + 1];
      if (!record) return;
      // The player's chances through the game, from every evaluated position.
      const now = chance(record.after, color);
      if (now !== null) { best = best === null ? now : Math.max(best, now); worst = worst === null ? now : Math.min(worst, now); }
      if (move.color !== color || !Number.isFinite(record.loss)) return;
      decisions++;
      const phase = reportPhase(move), error = ERRORS.has(record.type) && (record.loss > 3 || record.type === 'miss');
      if (!['book', 'forced'].includes(record.type)) phases[phase].push(accuracyFromLoss(record.loss));
      if (SERIOUS.has(record.type)) { serious++; phaseSerious[phase]++; }
      if (error && !record.provisional) {
        const kind = errorPattern(move, record), entry = patterns[kind] ||= { kind, count: 0, loss: 0, games: new Set(), examples: [] };
        entry.count++; entry.loss += record.loss; entry.games.add(item.key);
        entry.examples.push({ key: item.key, ply: index + 1, label: moveLabel(move), loss: round(record.loss), type: record.type, opponent: game.headers[color === 'w' ? 'Black' : 'White'] || 'Opponent', date: item.date });
      }
      // Time: how long the move took and how much was left.
      const left = clockSeconds(move.clock);
      if (left !== null && control) {
        clocked++; clock.moves++;
        const spent = previousClock === null ? null : Math.max(0, previousClock + control.increment - left);
        const trouble = left < Math.max(30, control.base * 0.1);
        if (trouble) clock.troubleMoves++;
        if (error) { clock.errors++; if (trouble) clock.troubleErrors++; if (spent !== null) clock.errorThink.push(spent); }
        else if (spent !== null) clock.soundThink.push(spent);
        previousClock = left;
      }
    });
    if (clocked) clock.games++;
    if (item.result === 'loss' && /time/i.test(game.headers.Termination || '')) clock.lostOnTime++;
    perGame.push({ ...item, serious, best, worst });
  }
  // Phases.
  const phaseList = Object.entries(phases).map(([phase, values]) => ({ phase, moves: values.length, accuracy: round(mean(values)), serious: phaseSerious[phase],
    seriousPer100: values.length ? round(100 * phaseSerious[phase] / values.length) : null, reliable: values.length >= PROFILE_MINIMUM.decisions }));
  // Converting won positions and saving lost ones, in games with a known result.
  const known = perGame.filter(item => item.result !== 'unknown');
  const ahead = known.filter(item => item.best !== null && item.best >= 85), behind = known.filter(item => item.worst !== null && item.worst <= 15);
  const rate = (list, wanted) => ({ games: list.length, count: list.filter(wanted).length, rate: list.length ? round(100 * list.filter(wanted).length / list.length) : null, reliable: list.length >= PROFILE_MINIMUM.chances,
    examples: list.filter(item => !wanted(item)).slice(0, 3).map(item => ({ key: item.key, opponent: item.game.headers[item.color === 'w' ? 'Black' : 'White'] || 'Opponent', result: item.result })) });
  // Patterns: recurring ones first, by the winning chances they cost.
  const patternList = Object.values(patterns).map(entry => ({ kind: entry.kind, ...PATTERNS[entry.kind], count: entry.count, games: entry.games.size, loss: round(entry.loss), meanLoss: round(entry.loss / entry.count),
    recurring: entry.count >= PROFILE_MINIMUM.pattern && entry.games.size >= PROFILE_MINIMUM.patternGames,
    examples: entry.examples.sort((a, b) => b.loss - a.loss).slice(0, 3) })).sort((a, b) => Number(b.recurring) - Number(a.recurring) || b.loss - a.loss);
  // Trend: the first half of the dated games against the second half.
  const dated = perGame.filter(item => Number.isFinite(Date.parse(item.date)) && Number.isFinite(item.accuracy)).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const half = Math.floor(dated.length / 2), early = dated.slice(0, half), late = dated.slice(dated.length - half);
  const trend = { games: dated.length, reliable: dated.length >= PROFILE_MINIMUM.trend,
    series: dated.map(item => ({ key: item.key, date: item.date, accuracy: round(item.accuracy), serious: item.serious })),
    earlyAccuracy: round(mean(early.map(item => item.accuracy))), lateAccuracy: round(mean(late.map(item => item.accuracy))),
    earlySerious: round(mean(early.map(item => item.serious)), 2), lateSerious: round(mean(late.map(item => item.serious)), 2) };
  trend.change = trend.earlyAccuracy === null || trend.lateAccuracy === null ? null : round(trend.lateAccuracy - trend.earlyAccuracy);
  // A change smaller than three points between two small halves is not called a direction.
  trend.direction = !trend.reliable || trend.change === null ? 'unknown' : trend.change >= 3 ? 'improving' : trend.change <= -3 ? 'declining' : 'steady';
  const time = { moves: clock.moves, games: clock.games, reliable: clock.moves >= PROFILE_MINIMUM.clockMoves,
    troubleShare: clock.moves ? round(100 * clock.troubleMoves / clock.moves) : null, errorsInTroubleShare: clock.errors ? round(100 * clock.troubleErrors / clock.errors) : null,
    errors: clock.errors, troubleErrors: clock.troubleErrors, meanThinkBeforeError: round(mean(clock.errorThink)), meanThinkOtherwise: round(mean(clock.soundThink)), lostOnTime: clock.lostOnTime };
  const profile = {
    version: PLAYER_PROFILE_VERSION, games: games.length, decisions, minimum: PROFILE_MINIMUM,
    phases: phaseList, byColor: group(perGame, item => item.color), byFormat: group(perGame, item => item.format), byOpening: group(perGame, item => item.opening),
    conversion: rate(ahead, item => item.result === 'win'), defence: rate(behind, item => item.result !== 'loss'),
    patterns: patternList, trend, time,
  };
  return { ...profile, ...recommendations(profile, perGame) };
}

// Strengths, weaknesses and what to train, each tied to games in the sample.
function recommendations(profile, perGame) {
  const strengths = [], weaknesses = [], priorities = [];
  const reliablePhases = profile.phases.filter(item => item.reliable);
  if (reliablePhases.length >= 2) {
    const ordered = [...reliablePhases].sort((a, b) => b.accuracy - a.accuracy), top = ordered[0], low = ordered.at(-1);
    if (top.accuracy - low.accuracy >= 3) {
      strengths.push({ kind: 'phase', text: `Your ${top.phase} play is your most accurate phase (${top.accuracy}% over ${top.moves} moves).` });
      weaknesses.push({ kind: 'phase', text: `Your ${low.phase} play is the least accurate (${low.accuracy}% over ${low.moves} moves, ${low.serious} serious errors).` });
    }
  }
  if (profile.conversion.reliable) (profile.conversion.rate >= 75 ? strengths : weaknesses).push({ kind: 'conversion', text: `You won ${profile.conversion.count} of the ${profile.conversion.games} games in which you were clearly winning.` });
  if (profile.defence.reliable) (profile.defence.rate >= 30 ? strengths : weaknesses).push({ kind: 'defence', text: `You saved ${profile.defence.count} of the ${profile.defence.games} games in which you were clearly losing.` });
  if (profile.time.reliable && profile.time.errors >= 5 && profile.time.errorsInTroubleShare >= 2 * Math.max(profile.time.troubleShare, 5)) {
    weaknesses.push({ kind: 'time', text: `${profile.time.troubleErrors} of your ${profile.time.errors} errors came with little time left, although only ${profile.time.troubleShare}% of your moves were made then.` });
  }
  for (const pattern of profile.patterns.filter(item => item.recurring).slice(0, 3)) {
    weaknesses.push({ kind: pattern.kind, text: `${pattern.name}: ${pattern.count} times in ${pattern.games} games.` });
    priorities.push({ kind: pattern.kind, name: pattern.name, area: pattern.area, advice: pattern.advice, count: pattern.count, games: pattern.games, loss: pattern.loss, examples: pattern.examples });
  }
  // Exercises from the example positions of the priorities, for the practice store.
  const byKey = new Map(perGame.map(item => [item.key, item]));
  const exercises = priorities.flatMap(priority => priority.examples.flatMap(example => {
    const item = byKey.get(example.key), exercise = item && exerciseFromRecord({ ...item.game, id: item.key }, item.records, example.ply, item.generation);
    return exercise ? [exercise] : [];
  }));
  const enough = profile.games >= PROFILE_MINIMUM.games;
  return { strengths, weaknesses, priorities, exercises, enough,
    note: enough ? null : `Only ${profile.games} reviewed ${profile.games === 1 ? 'game' : 'games'}: the figures below are observations, not a pattern. ${PROFILE_MINIMUM.games} or more games give a first picture.` };
}
