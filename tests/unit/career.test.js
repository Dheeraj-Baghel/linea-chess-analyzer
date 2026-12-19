import { it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { parseGame } from '../../src/chess.js';
import { summarize, sessions } from '../../src/career.js';
import { dateSpan, inDateRange, ratingPools, ratingObservations, resultSummary } from '../../src/careerReportData.js';
import { frequentOpening, overviewHighlights, streakHighlight } from '../../src/careerHighlights.js';

const base = {
  white: { username: 'Aaa', result: 'win' },
  black: { username: 'bbb', result: 'timeout' },
  time_control: '60+1',
  time_class: 'bullet',
  end_time: 100,
  url: 'https://www.chess.com/game/live/123',
};
it('reads player clocks and ignores variations and opponent moves', () => {
  const pgn = '1. e4 {[%clk 0:00:59]} e5 {[%clk 0:00:57]} (1... c5) 2. Nf3 {[%clk 0:00:56]} Nc6 1-0';
  expect(summarize({ ...base, pgn }, 'aaa')).toMatchObject({ spent: 6, timed: 2, moves: 2, result: 'Win' });
  expect(summarize({ ...base, pgn }, 'bbb')).toMatchObject({ spent: 4, timed: 1, result: 'Loss' });
});
it('matches verbose move and capture counts for both sides', () => {
  // The optional comparison archive is excluded from Vercel uploads.
  const archive = 'tests/fixtures/review-comparison/linea-review-comparison-games.pgn';
  const games = [readFileSync('tests/fixtures/board-copy-long.pgn', 'utf8')];
  if (existsSync(archive)) games.push(...readFileSync(archive, 'utf8').trim().split(/\n(?=\[Event )/));
  for (const pgn of games)
    for (const [user, color] of [
      ['aaa', 'w'],
      ['bbb', 'b'],
    ]) {
      const moves = parseGame(pgn).moves.filter((m) => m.color === color);
      const row = summarize({ ...base, pgn }, user);
      expect(row.moves).toBe(moves.length);
      expect(row.captures).toBe(moves.filter((m) => m.captured).length);
    }
});
it('resets session comparisons across breaks', () => {
  expect(sessions([10, 100, 5000].map((end) => ({ end, result: 'Win' }))).after).toHaveLength(1);
});

import { runs, rangeFor, score, openingGroups } from '../../src/careerMetrics.js';
it('uses inclusive local dates across month and year boundaries', () => {
  expect(rangeFor('7 days', new Date(2026, 0, 3))).toEqual(['2025-12-28', '2026-01-03']);
  expect(rangeFor('Last year', new Date(2026, 0, 3))).toEqual(['2025-01-01', '2025-12-31']);
});
it('counts empty days between games separately from play and win streaks', () => {
  const rows = [1, 1, 2, 5, 6, 7].map((d, i) => ({
    end: +new Date(2026, 0, d, 12) / 1000,
    result: i < 3 ? 'Win' : 'Draw',
  }));
  const { longest, best, gap } = runs(rows);
  expect([longest.length, best.length, gap, score(rows)]).toEqual([3, 3, 2, 75]);
});
it('groups opening variations by ECO and ranks decisive outcomes', () => {
  const rows = ['Win', 'Loss', 'Win'].map((result, i) => ({
    result,
    eco: 'B01',
    opening: 'Scandinavian Defense 1.' + i,
  }));
  expect(openingGroups(rows, 'Best')[0][1]).toHaveLength(3);
  expect(openingGroups(rows, 'Worst')).toHaveLength(0);
});
it('distinguishes a tenth of a second from no time consumed', () => {
  const game = {
    ...base,
    accuracies: { white: 72, black: 69 },
    time_control: '60',
    pgn: '1. e4 {[%clk 0:00:59.9]} e5 2. Nf3 {[%clk 0:00:59.9]}',
  };
  expect(summarize(game, 'aaa')).toMatchObject({
    fast: 1,
    timed: 2,
    otherAccuracy: 69,
    accuracy: 72,
    length: 2,
  });
  expect(summarize({ ...game, rules: 'chess960' }, 'aaa').pieces).toBeUndefined();
});

it('encodes destinations, castling, promotion, and capture flags for the board', () => {
  const game = { ...base, pgn: '1. e4 e5 2. Nf3 Nc6 3. O-O O-O-O 4. exd5 cxd4 5. e8=Q+ Nf6' };
  expect(summarize(game, 'aaa').destinations).toEqual([36, 64 + 45, 320 + 62, 512 + 27, 4]);
  expect(summarize(game, 'bbb').destinations).toEqual([28, 64 + 18, 320 + 2, 512 + 35, 64 + 21]);
});

import { careerRoast } from '../../src/careerRoast.js';
it('grounds roast lines in the selected games and links the actual streak', () => {
  const rows = Array.from({ length: 19 }, (_, i) => ({
    end: 1700000000 + i * 60,
    result: 'Win',
    side: 'white',
    format: 'rapid',
  }));
  const lines = careerRoast(rows);
  expect(lines[0]).toMatchObject({
    kind: 'streak', supportingText: 'You won 19 games in a row.', actionLabel: 'View 19 games', mascot: 'king', games: rows,
  });
  expect(lines[0].headline.length).toBeLessThanOrEqual(80);
  expect(careerRoast(rows.slice(0, 1))).toEqual([]);
  expect(careerRoast([])).toEqual([]);
});

const roastGames = (count, changes) => Array.from({ length: count }, (_, i) => ({
  end: 1700000000 + i * 60, result: 'Draw', side: 'white', format: 'rapid', rules: 'chess', ...changes(i),
}));

it('same-sized histories surface different topics and punchlines', () => {
  const wins = roastGames(12, () => ({ result: 'Win' }));
  const flags = roastGames(12, i => i % 2 ? ({ result: 'Loss', reason: 'timeout', format: 'bullet' }) : ({ format: 'bullet' }));
  const winningRoast = careerRoast(wins), clockRoast = careerRoast(flags);
  expect(winningRoast.map(line => line.kind)).toEqual(['streak']);
  expect(clockRoast.map(line => line.kind)).toEqual(['clock']);
  expect(clockRoast[0].supportingText).toBe('6 of your 6 Bullet losses were on time.');
  expect(clockRoast[0].games).toEqual(flags.filter(game => game.reason === 'timeout'));
  expect(clockRoast[0].headline).not.toBe(winningRoast[0].headline);
});

it('compares openings within the same color and format, and links both samples', () => {
  const rows = roastGames(24, i => ({
    ...(i < 12 ? { side: 'black', format: 'bullet' } : {}),
    ...(i % 2 ? { opening: 'French Defense', eco: 'C00', result: 'Loss' } : { opening: 'Caro-Kann Defense', eco: 'B10', result: 'Win' }),
  }));
  const opening = careerRoast(rows).find(line => line.kind === 'opening');
  expect(opening.supportingText).toMatch(/French Defense: 0% score versus 100% in your other (Bullet|Rapid) openings as (Black|White)/);
  expect(opening.games).toHaveLength(12);
  expect(new Set(opening.games.map(row => `${row.side}:${row.format}`)).size).toBe(1);
  expect(opening.headline).not.toContain('French Defense');
  expect(opening.details).toContain('a draw as half a point');
});

it('names a pawn square only when every supporting game verifies that first move', () => {
  const known = roastGames(12, i => ({
    side: 'black',
    opening: i < 8 ? `Scandinavian Defense: Variation ${i}` : 'Caro-Kann Defense',
    eco: i < 8 ? 'B01' : 'B10',
    destinations: [i < 8 ? 27 : 18],
  }));
  const games = [...known, { ...known.at(-1), opening: 'Unknown', eco: undefined }];
  const [roast] = careerRoast(games);
  expect(roast.headline).toMatch(/d-pawn.*d5/);
  expect(roast.supportingText).toBe('You played the Scandinavian Defense in 8 of 12 Rapid games as Black with recorded standard openings.');
  expect(roast.details).toContain('first move sent a pawn to d5');
  expect(roast.games).toEqual(known.slice(0, 8));
  for (const destinations of [undefined, [28]]) {
    const [unverified] = careerRoast([{ ...games[0], destinations }, ...games.slice(1)]);
    expect(unverified.headline).not.toMatch(/d5|Scandinavian|Variation/);
    expect(unverified.details).not.toContain('first move');
  }
});

it('varies the templates with evidence but keeps repeat reads of a report stable', () => {
  const headlines = new Set();
  for (let batch = 0; batch < 10; batch++) {
    const rows = roastGames(6, i => ({ url: `https://www.chess.com/game/live/${400 + batch * 10 + i}`, result: 'Win' }));
    const [roast] = careerRoast(rows);
    expect(careerRoast(rows)).toEqual([roast]);
    expect(roast.games).toEqual(rows);
    expect(roast.headline.length).toBeLessThanOrEqual(80);
    headlines.add(roast.headline);
  }
  expect(headlines.size).toBeGreaterThan(1);
});

it('does not invent a premove habit or pad ordinary histories with generic totals', () => {
  const rows = roastGames(32, i => ({ duration: 5400, timed: 40, fast: i === 0 ? 12 : 0, result: i % 2 ? 'Win' : 'Loss' }));
  expect(careerRoast(rows)).toEqual([]);
});

const localNoon = (month, day) => +new Date(2026, month - 1, day, 12) / 1000;
const observed = (rating, date, extra) => ({
  end: localNoon(2, date), rating, rated: true, rules: 'chess', format: 'rapid', result: 'Draw', ...extra,
});

it('keeps date-scoped pools separate and uses only valid rated standard observations, first to last', () => {
  const all = [observed(980, 8), observed(700, 5, { format: 'daily' }), observed(1100, 3),
    observed(1070, 2), observed(1600, 4, { rated: false }), observed(1234, 6, { rules: 'chess960' }),
    observed(0, 6), observed(NaN, 6), observed(null, 6), observed(1010, 7),
    observed(99, 7, { format: 'bullet', rated: false }), observed(2000, 1)];
  const filtered = inDateRange(all, ['2026-02-02', '2026-02-07']);
  expect(filtered).toHaveLength(10);
  expect(dateSpan(filtered)).toBe('Feb 2–7, 2026');
  const [rapid, bullet, daily] = ratingPools(filtered);
  expect(rapid).toMatchObject({ mode: 'rapid', first: 1070, last: 1010, delta: -60, peak: 1100 });
  expect(rapid.rated.map(g => g.rating)).toEqual([1070, 1100, 1010]);
  expect(rapid.games).toHaveLength(8);
  expect(daily).toMatchObject({ mode: 'daily', last: 700, delta: null, peak: 700 });
  expect(bullet).toMatchObject({ mode: 'bullet', last: undefined, delta: null, peak: null });
  expect(inDateRange(all, ['2026-02-28', '2026-02-01'])).toEqual([]);
  expect(all[0].rating).toBe(980);
});

it('plots every game in a short range and only recorded month ends across a long history', () => {
  const observations = [observed(800, 1), observed(850, 5), observed(830, 6)];
  expect(ratingObservations(observations)).toEqual(observations);
  const later = observed(910, 1, { end: localNoon(12, 24) });
  expect(ratingObservations([...observations, later])).toEqual([observations[2], later]);
  expect(ratingObservations([later])).toEqual([later]);
});

it('keeps missing playtime distinct from zero and counts streaks in the filtered order', () => {
  const rows = [observed(900, 1, { result: 'Win', duration: 530 }), observed(850, 2, { format: 'daily', duration: 220 }),
    observed(950, 3, { result: 'Win', duration: 135 }), observed(980, 4, { result: 'Loss', duration: null })];
  expect(resultSummary(rows)).toMatchObject({ best: [rows[0]], playtime: '11m', live: [rows[0], rows[2]] });
  const { outcomes, best } = resultSummary(rows.filter(g => g.format === 'rapid'));
  expect(outcomes.map(list => list.length)).toEqual([2, 0, 1]);
  expect(best).toEqual([rows[0], rows[2]]);
  expect(streakHighlight(best).games).toEqual(best);
  expect(resultSummary([rows[1], rows[3]]).playtime).toBeNull();
  expect(resultSummary([observed(900, 1, { duration: 0 })]).playtime).toBe('0m');
});

it('links the exact ECO-family losses, not every loss or the most common subvariation', () => {
  const games = roastGames(12, i => ({
    side: 'black', result: [0, 3, 10].includes(i) ? 'Loss' : i === 1 ? 'Draw' : 'Win',
    eco: i < 8 ? 'B10' : 'D00', opening: i < 8 ? `Caro-Kann Defense: Variation ${i}` : 'Queen’s Pawn',
  }));
  const others = [{ ...games[0], format: 'blitz' }, { ...games[0], side: 'white' }, { ...games[0], rules: 'atomic' }];
  const story = frequentOpening([...games, ...others]);
  expect(story.headline).toBe('The Caro-Kann is your go-to defence');
  expect(story.figure).toBe('8 of 12');
  expect(story.detail).toContain('Rapid games as Black. You won 5, drew 1 and lost 2.');
  expect(story.action).toBe('View 2 losses');
  expect(story.games).toEqual([games[0], games[3]]);
  expect(frequentOpening(others)).toBeNull();
  const openingRoast = careerRoast(games).find(line => line.kind === 'opening');
  expect(openingRoast.supportingText).toContain('Caro-Kann Defense in 8 of 12');
  expect(openingRoast.supportingText).not.toContain('Variation');
});

it('withholds a claim on tied or insufficient samples; no losses opens only the family', () => {
  const games = roastGames(10, i => ({ eco: i < 5 ? 'A10' : 'D02', result: 'Win' }));
  expect(frequentOpening(games)).toBeNull();
  games[5].eco = 'A10';
  expect(frequentOpening(games.slice(0, 9))).toBeNull();
  expect(frequentOpening(games)).toMatchObject({ action: 'View games', games: games.slice(0, 6) });
  expect(overviewHighlights(games.slice(0, 1), null, null)).toEqual([expect.objectContaining({ kind: 'games' })]);
});
