import { groups, sum } from './career.js';
import { day, duration, results, runs } from './careerMetrics.js';

export const formatName = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Unknown';
export const gameCount = n => `${n.toLocaleString('en-US')} ${n === 1 ? 'game' : 'games'}`;
export const signed = n => `${n < 0 ? '−' : n > 0 ? '+' : ''}${Math.abs(n)}`;
export const hasRating = g => g.rules === 'chess' && g.rated && Number.isFinite(g.rating) && g.rating > 0;

const date = (g, options) => new Date(g.end * 1000).toLocaleDateString('en-US', options);
export function dateSpan(rows, compact = false) {
  if (!rows.length) return '';
  const first = rows[0], last = rows.at(-1);
  const a = day(first), b = day(last);
  const sameYear = a.slice(0, 4) === b.slice(0, 4);
  const short = { month: 'short', day: 'numeric' };
  const full = { ...short, year: 'numeric' };
  if (!sameYear) return `${date(first, full)} – ${date(last, full)}`;
  if (a === b) return date(first, compact ? short : full);
  const right = a.slice(0, 7) === b.slice(0, 7) ? { day: 'numeric' } : short;
  return `${date(first, short)}–${date(last, right)}${compact ? '' : ', ' + b.slice(0, 4)}`;
}

// Card order is stable even when a format has many fewer games in a custom range.
const order = ['rapid', 'blitz', 'bullet', 'daily'];
export function reportModes(rows) {
  const formats = new Set(rows.map(g => g.format));
  return [...order.filter(mode => formats.has(mode)), ...Array.from(formats).filter(mode => !order.includes(mode)).sort()];
}

export function inDateRange(all, [start, end]) {
  return all.filter(game => {
    if (!start && !end) return true;
    const value = day(game);
    return (!start || value >= start) && (!end || value <= end);
  }).sort((a, b) => a.end - b.end);
}

// Keep all date-scoped cards selectable. Only the chosen pools contribute to the
// report below them. Never compute a single rating across formats or variants.
export function ratingPools(dates) {
  const byMode = new Map(groups(dates, game => game.format));
  return reportModes(dates).map(mode => {
    const games = byMode.get(mode);
    const rated = games.filter(hasRating);
    const first = rated[0]?.rating, last = rated.at(-1)?.rating;
    const peak = rated.reduce((highest, game) => Math.max(highest, game.rating), 0) || null;
    return { mode, games, rated, first, last, peak, delta: rated.length > 1 ? last - first : null };
  });
}

export function resultSummary(rows) {
  const outcomes = results.map(result => rows.filter(g => g.result === result));
  const live = rows.filter(g => g.format !== 'daily' && Number.isFinite(g.duration) && g.duration >= 0);
  return { outcomes, live, playtime: live.length ? duration(sum(live, 'duration')) : null, best: runs(rows).best };
}

// Short periods need game resolution. For longer spans keep the last recorded
// value per active local month, without filling gaps with artificial ratings.
export function ratingObservations(rated) {
  const quarter = 90 * 86400;
  if (rated.length < 2 || rated.at(-1).end - rated[0].end <= quarter) return rated;
  const months = new Map();
  for (const game of rated) months.set(day(game).slice(0, 7), game);
  return [...months.values()];
}
