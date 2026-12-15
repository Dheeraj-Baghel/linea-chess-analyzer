import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { PATTERNS, PROFILE_MINIMUM, buildPlayerProfile, clockSeconds, errorPattern } from '../../src/playerProfile.js';

// Stage 8: a player's profile over several reviewed games. The games here are
// built by hand, so every count below can be checked against the fixture.
const cp = (fen, value, line = '', mate = null) => { const board = new Chess(fen); return { depth: 16, cp: value, mate, fen, pv: line ? line.split(' ').map(san => board.move(san).lan) : [] }; };
// plan[ply] = { type, loss, best: 'SAN line', reply: 'SAN line', after: centipawns for White after the move }
function reviewedGame({ key, pgn, color = 'w', result = 'win', format = 'rapid', date = null, opening = null, accuracy = 80, plan = {} }) {
  const game = parseGame(pgn), records = {};
  game.moves.forEach((move, index) => {
    const item = plan[index + 1] || {};
    records[index + 1] = { type: item.type || 'good', loss: item.loss ?? 0, provisional: Boolean(item.provisional),
      before: cp(move.before, item.before ?? 0, item.best || move.san, item.mateBefore ?? null), after: cp(move.after, item.after ?? 0, item.reply || '', item.mateAfter ?? null),
      provenance: { generationId: `g-${key}`, gameSignature: `sig-${key}` } };
  });
  return { key, signature: `sig-${key}`, game, color, records, generation: { id: `g-${key}`, game: { signature: `sig-${key}` } }, result, format, date, opening, accuracy };
}
const play = (fen, san) => { const move = new Chess(fen).move(san); return { ...move, uci: move.from + move.to + (move.promotion || ''), number: Number(fen.split(' ')[5]) }; };
const record = (fen, san, { type = 'mistake', loss = 10, best, reply, mateBefore = null, mateAfter = null }) => { const move = play(fen, san); return { move, record: { type, loss, before: cp(fen, 0, best || san, mateBefore), after: cp(move.after, 0, reply || '', mateAfter) } }; };

describe('the pattern of one error', () => {
  // The knight on d4 is attacked by the rook; the king has an escape square.
  const loose = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40';
  const pattern = (fen, san, options) => { const { move, record: stored } = record(fen, san, options); return errorPattern(move, stored); };
  it('tells a threat left standing from a piece put where it can be taken', () => {
    expect(pattern(loose, 'h4', { best: 'Nf3', reply: 'Rxd4' })).toBe('ignored-threat');
    // The knight was safe on f3 and walks onto a square where the rook takes it.
    expect(pattern('3r2k1/5ppp/8/8/8/5NP1/5P1P/6K1 w - - 0 40', 'Nd4', { best: 'Kg2', reply: 'Rxd4' })).toBe('hung-piece');
  });
  it('recognises missed and allowed mates', () => {
    expect(pattern('6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1', 'Qb7', { type: 'miss', loss: 0, best: 'Qb8#' })).toBe('missed-mate');
    expect(pattern('3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 w - - 0 40', 'Nf3', { type: 'blunder', loss: 6, best: 'h3', reply: 'Rd1+ Ne1 Rxe1#', mateAfter: -2 })).toBe('allowed-mate');
  });
  it('recognises free material that was not taken', () => {
    expect(pattern('3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 40'.replace('3r2k1', '3n2k1'), 'h3', { best: 'Rxd8#' })).toBe('missed-mate');
    expect(pattern('6k1/5ppp/8/3n4/8/8/5PPP/3R2K1 w - - 0 40', 'h3', { best: 'Rxd5', reply: 'Nf6' })).toBe('missed-capture');
  });
  it('falls back to the phase of the game', () => {
    expect(pattern('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'h4', { best: 'e4', reply: 'e5' })).toBe('opening');
    expect(pattern('r2q1rk1/ppp2ppp/2n1bn2/3p4/3P4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 14', 'h3', { best: 'Bd2', reply: 'Qd7' })).toBe('positional');
    expect(pattern('6k1/5pp1/7p/8/8/8/5PPP/R5K1 w - - 0 40', 'Kf1', { best: 'Ra7', reply: 'Kf8' })).toBe('endgame');
    expect(pattern('r2q1rk1/ppp2ppp/2n1bn2/3p4/3P4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 14', 'h3', { type: 'miss', best: 'Bd2', reply: 'Qd7' })).toBe('missed-win');
  });
  it('has a name and advice for every pattern', () => {
    for (const kind of ['missed-mate', 'allowed-mate', 'missed-win', 'hung-piece', 'ignored-threat', 'missed-capture', 'opening', 'endgame', 'positional']) {
      expect(PATTERNS[kind].name.length).toBeGreaterThan(5);
      expect(PATTERNS[kind].advice).toMatch(/\.$/);
    }
  });
});

describe('clock readings', () => {
  it('reads hours, minutes, seconds and tenths', () => {
    expect(clockSeconds('0:09:58.3')).toBeCloseTo(598.3, 5);
    expect(clockSeconds('1:00:00')).toBe(3600);
    expect(clockSeconds('4:59')).toBe(299);
    for (const value of [null, '', 'soon', '1:xx:00', '-1:00']) expect(clockSeconds(value)).toBeNull();
  });
});

describe('a profile over several games', () => {
  // The same endgame, with the knight left to be taken on move 40.
  const fen = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40', pgn = extra => `[White "Me"]\n[Black "Opp"]\n${extra || ''}[SetUp "1"]\n[FEN "${fen}"]\n\n40. h4 Rxd4 41. Kg2 Rd2 42. Kf3 Rd3+ 43. Kg2 Rd2 *`;
  const hung = { 1: { type: 'blunder', loss: 30, best: 'Nf3', reply: 'Rxd4', after: -500 } };
  const clean = {};
  const games = (count, options = index => ({})) => Array.from({ length: count }, (_, index) => reviewedGame({ key: `g${index + 1}`, pgn: pgn(), plan: index % 2 ? clean : hung, accuracy: 70 + index, result: index % 2 ? 'win' : 'loss', date: `2026-11-${String(index + 1).padStart(2, '0')}`, ...options(index) }));
  it('counts decisions, phases and serious errors', () => {
    const profile = buildPlayerProfile(games(6));
    expect(profile.games).toBe(6);
    expect(profile.decisions).toBe(24);                 // four White moves in each game
    const endgame = profile.phases.find(item => item.phase === 'endgame');
    expect(endgame).toMatchObject({ moves: 24, serious: 3, reliable: false });
    expect(endgame.seriousPer100).toBe(12.5);
    expect(profile.phases.find(item => item.phase === 'opening').moves).toBe(0);
  });
  it('finds a pattern that recurs across games and links it to the positions', () => {
    const profile = buildPlayerProfile(games(6));
    expect(profile.patterns).toHaveLength(1);
    expect(profile.patterns[0]).toMatchObject({ kind: 'ignored-threat', name: 'Threats left standing', count: 3, games: 3, recurring: true, loss: 90, meanLoss: 30 });
    expect(profile.patterns[0].examples.map(item => [item.key, item.ply, item.label])).toEqual([['g1', 1, '40. h4'], ['g3', 1, '40. h4'], ['g5', 1, '40. h4']]);
    expect(profile.priorities).toHaveLength(1);
    expect(profile.priorities[0]).toMatchObject({ kind: 'ignored-threat', area: 'defence', count: 3, games: 3 });
    // The example positions become exercises with the stored engine move.
    expect(profile.exercises.map(item => [item.id, item.best.san, item.played.san])).toEqual([['sig-g1:1', 'Nf3', 'h4'], ['sig-g3:1', 'Nf3', 'h4'], ['sig-g5:1', 'Nf3', 'h4']]);
  });
  it('does not call two occurrences, or three in one game, a pattern', () => {
    const two = buildPlayerProfile(games(4));
    expect(two.patterns[0]).toMatchObject({ count: 2, recurring: false });
    expect(two.priorities).toEqual([]);
    expect(two.weaknesses.some(item => item.kind === 'ignored-threat')).toBe(false);
    const one = reviewedGame({ key: 'solo', pgn: pgn(), plan: { 1: hung[1], 3: { type: 'mistake', loss: 9, best: 'Kf1', reply: 'Rd1' }, 5: { type: 'mistake', loss: 9, best: 'Kf1', reply: 'Rd1' }, 7: { type: 'mistake', loss: 9, best: 'Ke2', reply: 'Rd1' } } });
    const solo = buildPlayerProfile([one]);
    expect(solo.patterns.every(item => !item.recurring)).toBe(true);
  });
  it('marks every figure from a small sample as not reliable and says so', () => {
    const profile = buildPlayerProfile(games(2));
    expect(profile.enough).toBe(false);
    expect(profile.note).toBe('Only 2 reviewed games: the figures below are observations, not a pattern. 5 or more games give a first picture.');
    expect(profile.byColor[0]).toMatchObject({ key: 'w', games: 2, reliable: false });
    expect(profile.trend).toMatchObject({ games: 2, reliable: false, direction: 'unknown' });
    expect(profile.conversion.reliable).toBe(false);
    expect(profile.strengths).toEqual([]);
    expect(buildPlayerProfile(games(5)).enough).toBe(true);
    expect(buildPlayerProfile([])).toMatchObject({ games: 0, decisions: 0, patterns: [], priorities: [], enough: false });
  });
  it('reports results by color, time control and opening with their sample sizes', () => {
    const profile = buildPlayerProfile(games(6, index => ({ format: index < 4 ? 'rapid' : 'blitz', opening: index < 5 ? 'Italian Game' : null })));
    expect(profile.byColor).toEqual([{ key: 'w', games: 6, win: 3, draw: 0, loss: 3, score: 50, accuracy: 72.5, seriousPerGame: 0.5, reliable: true }]);
    expect(profile.byFormat.map(item => [item.key, item.games, item.reliable])).toEqual([['rapid', 4, false], ['blitz', 2, false]]);
    // A game without an identified opening is left out of the opening table.
    expect(profile.byOpening.map(item => [item.key, item.games, item.reliable])).toEqual([['Italian Game', 5, true]]);
  });
  it('measures converting won positions and saving lost ones only where they occurred', () => {
    // After the blunder White stands at -500 (about 14%): clearly losing in three games, all lost.
    const profile = buildPlayerProfile(games(6));
    expect(profile.defence).toMatchObject({ games: 3, count: 0, rate: 0, reliable: false });
    expect(profile.conversion).toMatchObject({ games: 0, count: 0, rate: null, reliable: false });
    // Clearly winning positions (+600) in four games, three of them won.
    const won = Array.from({ length: 4 }, (_, index) => reviewedGame({ key: `w${index}`, pgn: pgn(), plan: { 2: { after: 600 } }, result: index === 3 ? 'draw' : 'win' }));
    const converted = buildPlayerProfile(won);
    expect(converted.conversion).toMatchObject({ games: 4, count: 3, rate: 75, reliable: true });
    expect(converted.conversion.examples.map(item => item.key)).toEqual(['w3']);
    expect(converted.strengths.map(item => item.kind)).toContain('conversion');
    // A game without a known result is not counted either way.
    const unknown = buildPlayerProfile([reviewedGame({ key: 'u', pgn: pgn(), plan: { 2: { after: 600 } }, result: 'unknown' })]);
    expect(unknown.conversion.games).toBe(0);
  });
  it('compares the earlier half of the dated games with the later half', () => {
    const rising = buildPlayerProfile(games(6));        // accuracies 70 to 75 in date order
    expect(rising.trend).toMatchObject({ games: 6, reliable: true, earlyAccuracy: 71, lateAccuracy: 74, change: 3, direction: 'improving' });
    expect(rising.trend.series.map(item => item.accuracy)).toEqual([70, 71, 72, 73, 74, 75]);
    const flat = buildPlayerProfile(games(6, () => ({ accuracy: 80 })));
    expect(flat.trend.direction).toBe('steady');
    const falling = buildPlayerProfile(games(6, index => ({ accuracy: 90 - 2 * index })));
    expect(falling.trend).toMatchObject({ change: -6, direction: 'declining' });
    // Undated games give no trend.
    expect(buildPlayerProfile(games(6, () => ({ date: null }))).trend).toMatchObject({ games: 0, direction: 'unknown' });
  });
  it('reads time trouble from the clocks when they exist', () => {
    const clocked = `[White "Me"]\n[Black "Opp"]\n[TimeControl "600"]\n[SetUp "1"]\n[FEN "${fen}"]\n\n40. h4 {[%clk 0:00:20]} Rxd4 {[%clk 0:05:00]} 41. Kg2 {[%clk 0:00:15]} Rd2 {[%clk 0:04:50]} 42. Kf3 {[%clk 0:00:12]} Rd3+ {[%clk 0:04:40]} 43. Kg2 {[%clk 0:00:10]} Rd2 {[%clk 0:04:30]} *`;
    const many = Array.from({ length: 12 }, (_, index) => reviewedGame({ key: `c${index}`, pgn: clocked, plan: hung, result: 'loss' }));
    const profile = buildPlayerProfile(many);
    expect(profile.time).toMatchObject({ moves: 48, games: 12, reliable: true, troubleShare: 100, errors: 12, troubleErrors: 12, errorsInTroubleShare: 100 });
    // No clocks: nothing is claimed.
    expect(buildPlayerProfile(games(6)).time).toMatchObject({ moves: 0, reliable: false, troubleShare: null, errorsInTroubleShare: null });
  });
  it('ignores provisional errors and the opponent’s moves', () => {
    const provisional = reviewedGame({ key: 'p', pgn: pgn(), plan: { 1: { ...hung[1], provisional: true }, 2: { type: 'blunder', loss: 40, best: 'Kf8', reply: 'Kg2' } } });
    expect(buildPlayerProfile([provisional]).patterns).toEqual([]);
  });
  it('uses the same minimum sample sizes everywhere', () => {
    expect(PROFILE_MINIMUM).toEqual({ games: 5, decisions: 30, chances: 4, pattern: 3, patternGames: 2, trend: 6, clockMoves: 40 });
  });
});

// The profile as it is shown on the saved report page (rendered without a browser).
describe('the profile on the report page', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { default: PlayerProfile } = await import('../../src/PlayerProfilePanel.jsx');
  const fen = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40', pgn = `[White "Me"]\n[Black "Opp"]\n[SetUp "1"]\n[FEN "${fen}"]\n\n40. h4 Rxd4 41. Kg2 Rd2 42. Kf3 Rd3+ 43. Kg2 Rd2 *`;
  const hung = { 1: { type: 'blunder', loss: 30, best: 'Nf3', reply: 'Rxd4', after: -500 } };
  const sample = count => Array.from({ length: count }, (_, index) => reviewedGame({ key: `g${index + 1}`, pgn, plan: index % 2 ? {} : hung, accuracy: 70 + index, result: index % 2 ? 'win' : 'loss', date: `2026-11-${String(index + 1).padStart(2, '0')}` }));
  const html = count => renderToStaticMarkup(createElement(PlayerProfile, { profile: buildPlayerProfile(sample(count)), onOpen() {}, onPractise() {} }));
  it('shows the priority with its positions and the practice button', () => {
    const markup = html(6);
    expect(markup).toContain('Counted from 6 fully reviewed games and 24 of your moves.');
    expect(markup).toContain('<strong>Threats left standing</strong> <span>3 times in 3 games</span>');
    expect(markup).toContain('Start every move by asking what the opponent’s last move threatens.');
    expect(markup).toContain('Add these 3 positions to practice');
    expect(markup.match(/class="report-moment"/g)).toHaveLength(3);
    expect(markup).toContain('recurring');
    expect(markup).toContain('The later games are more accurate.');
  });
  it('says plainly when the sample is too small', () => {
    const markup = html(2);
    expect(markup).toContain('Only 2 reviewed games: the figures below are observations, not a pattern.');
    expect(markup).toContain('No mistake pattern has yet occurred 3 times in 2 or more games.');
    expect(markup).toContain('2 dated games: a trend needs at least 6.');
    expect(markup).toContain('few games');
    expect(markup).toContain('seen, not yet a pattern');
    expect(markup).not.toContain('to practice');
    // No clocks in these games: no time section.
    expect(markup).not.toContain('<h3>Time</h3>');
  });
  it('renders nothing without a fully reviewed game', () => {
    expect(renderToStaticMarkup(createElement(PlayerProfile, { profile: buildPlayerProfile([]) }))).toBe('');
  });
});
