import { groups } from './career.js';
import { counts, day, openingFamily } from './careerMetrics.js';
import { dateSpan, formatName, gameCount } from './careerReportData.js';

export function frequentOpening(rows) {
  const standard = rows.filter(g => g.rules === 'chess');
  const candidates = [];
  for (const [, games] of groups(standard, g => `${g.format}:${g.side}`)) {
    // Descriptive thresholds, not significance tests. Missing codes must not be
    // able to overturn the lead. The denominator includes the whole cohort.
    if (games.length < 10) continue;
    const known = games.filter(g => /^[A-E]\d{2}$/.test(g.eco));
    const [top, next] = groups(known, g => g.eco);
    if (!top || top[1].length < 5 || top[1].length <= (next?.[1].length || 0) + games.length - known.length) continue;
    candidates.push({ family: top[1], total: games.length });
  }
  const match = candidates.sort((a, b) => b.family.length - a.family.length || a.total - b.total)[0];
  if (!match) return null;
  const { family, total } = match;
  const format = formatName(family[0].format), side = formatName(family[0].side);
  const name = openingFamily(family);
  const defence = side === 'Black' && / Defen[cs]e$/.test(name) && family.length > total / 2;
  const [won, drawn, lost] = counts(family);
  const losses = family.filter(game => game.result === 'Loss');
  return {
    kind: 'opening', category: `Openings · ${format}`,
    headline: defence ? `The ${name.replace(/ Defen[cs]e$/, '')} is your go-to defence` : `Most played as ${side}: ${name}`,
    lead: 'You played it in ', figure: `${family.length} of ${total}`,
    detail: ` ${format} games as ${side}. You won ${won}, drew ${drawn} and lost ${lost}.`,
    action: lost ? `View ${lost} ${lost === 1 ? 'loss' : 'losses'}` : 'View games',
    title: `${name} · ${format} as ${side}${lost ? ' · Losses' : ''}`,
    games: lost ? losses : family,
  };
}

const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export function streakHighlight(best) {
  if (best.length < 2) return null;
  const onOneDay = day(best[0]) === day(best.at(-1));
  const when = onOneDay ? new Date(best[0].end * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : dateSpan(best);
  return {
    kind: 'streak', category: 'Records', headline: `${words[best.length] || best.length} wins in a row`,
    detail: `Your longest winning streak in this period was ${onOneDay ? 'on ' : ''}${when}.`,
    action: 'View streak', title: 'Best win streak', games: best,
  };
}

export function overviewHighlights(rows, pool, record) {
  const stories = [frequentOpening(rows)];
  // Report a measured change, not a long-term trend. Keep tiny samples to the cards.
  if (pool?.rated.length >= 10 && pool.delta !== 0) {
    const name = formatName(pool.mode), gain = pool.delta > 0;
    stories.push({
      kind: 'rating', category: `Rating · ${name}`,
      headline: `${name}: ${pool.first} to ${pool.last}`,
      lead: `Your recorded ${name} rating ${gain ? 'increased' : 'decreased'} by `,
      figure: `${Math.abs(pool.delta)} ${Math.abs(pool.delta) === 1 ? 'point' : 'points'}`,
      detail: ` across ${gameCount(pool.rated.length)} with a rating.`,
      action: `View ${name} games`, title: `Rated ${name} games`, games: pool.rated,
    });
  }
  if (record) stories.push(record);
  if (stories.some(Boolean)) return stories.filter(Boolean);
  return [{
    kind: 'games', category: 'Results', headline: 'Explore your games',
    detail: 'Open your games to see the opponents, openings and results behind these numbers.',
    action: 'View games', title: 'Games in this period', games: rows,
  }];
}
