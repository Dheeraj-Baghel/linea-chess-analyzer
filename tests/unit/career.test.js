import { it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { parseGame } from '../../src/chess.js';
import { summarize, sessions } from '../../src/career.js';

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
  expect(lines[0].fact).toBe('19 wins in a row.');
  expect(lines[0].games).toEqual(rows);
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
  expect(clockRoast[0].fact).toBe('6 of your 6 bullet losses were on time.');
  expect(clockRoast[0].games).toEqual(flags.filter(game => game.reason === 'timeout'));
  expect(clockRoast[0].punch).not.toBe(winningRoast[0].punch);
});

it('compares openings within the same color and format, and links both samples', () => {
  const rows = roastGames(24, i => ({
    ...(i < 12 ? { side: 'black', format: 'bullet' } : {}),
    ...(i % 2 ? { opening: 'French Defense', eco: 'C00', result: 'Loss' } : { opening: 'Caro-Kann Defense', eco: 'B10', result: 'Win' }),
  }));
  const opening = careerRoast(rows).find(line => line.kind === 'opening');
  expect(opening.fact).toMatch(/French Defense: 0% score vs\. 100% in your other (bullet|rapid) openings as (Black|White)/);
  expect(opening.games).toHaveLength(12);
  expect(new Set(opening.games.map(row => `${row.side}:${row.format}`)).size).toBe(1);
  expect(opening.punch).toContain('French Defense');
});

it('does not invent a premove habit or pad ordinary histories with generic totals', () => {
  const rows = roastGames(32, i => ({ duration: 5400, timed: 40, fast: i === 0 ? 12 : 0, result: i % 2 ? 'Win' : 'Loss' }));
  expect(careerRoast(rows)).toEqual([]);
});
