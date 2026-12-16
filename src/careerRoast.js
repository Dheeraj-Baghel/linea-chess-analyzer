import { groups, sum } from './career.js';
import { day, openingGroups, runs, score } from './careerMetrics.js';

const pct = (part, total) => `${Math.round(100 * part / total)}%`;
const formatName = format => format[0].toUpperCase() + format.slice(1);
const pointsFor = games => games.reduce((total, game) => total + (game.result === 'Win' ? 1 : game.result === 'Draw' ? .5 : 0), 0);

// Detect stories first, then choose the strongest evidence. Raw lifetime totals
// should not crowd out a habit that really distinguishes this player's games.
export function careerRoast(rows) {
  if (!rows.length) return [];
  const candidates = [];
  const add = (kind, strength, games, fact, punch, focus = games) => {
    candidates.push({ kind, strength, games, fact, punch, focus });
  };
  const { best, days } = runs(rows);
  let losing = 0, longestLoss = 0, lossEnd = 0;
  rows.forEach((game, index) => {
    losing = game.result === 'Loss' ? losing + 1 : 0;
    if (losing > longestLoss) { longestLoss = losing; lossEnd = index + 1; }
  });
  const worst = rows.slice(lossEnd - longestLoss, lossEnd);
  if (best.length >= 4) add('streak', 55 + Math.min(30, best.length * 2), best,
    `${best.length} wins in a row.`,
    best.length >= 10 ? 'You went on a winning streak so long the rematch button should have asked for ID.' : 'The matchmaking queue briefly became your highlight reel.');
  if (worst.length >= 5) add('streak', 55 + Math.min(32, worst.length * 2), worst,
    `${worst.length} losses in a row.`,
    worst.length >= 10 ? 'You kept hitting rematch like the next opponent owed you a refund.' : 'The board was trying to suggest a coffee break. You interpreted that as a rematch.');

  const formats = groups(rows.filter(g => g.format && (!g.rules || g.rules === 'chess')), g => g.format);
  const comparable = formats.filter(([, games]) => games.length >= 8)
    .map(([format, games]) => ({ format, games, points: score(games) }))
    .sort((a, b) => b.points - a.points);
  if (comparable.length >= 2) {
    const [high, low] = [comparable[0], comparable.at(-1)];
    const gap = high.points - low.points;
    if (gap >= 24) add('format', 66 + Math.min(25, gap / 2), [...high.games, ...low.games],
      `${formatName(high.format)}: ${high.points}% score. ${formatName(low.format)}: ${low.points}% score.`,
      `${formatName(high.format)} is your main draw. In ${low.format}, you’re the undercard.`, low.games);
  }

  for (const [format, games] of formats) {
    const kind = formatName(format);
    const defeats = games.filter(g => g.result === 'Loss');
    const flags = defeats.filter(g => g.reason === 'timeout');
    if (flags.length >= 3 && flags.length / defeats.length >= .38) add('clock', 75 + Math.min(18, 20 * flags.length / defeats.length), flags,
      `${flags.length} of your ${defeats.length} ${format} losses were on time.`,
      format === 'bullet' ? 'The pieces survived bullet. The clock filed for eviction.' : `In ${format}, the clock is your opponent’s most reliable piece.`);

    const withClocks = games.filter(g => g.timed > 0);
    const timed = sum(withClocks, 'timed'), fast = sum(withClocks, 'fast');
    if (withClocks.length >= 4 && timed >= 60 && fast / timed >= .25) add('clock', 63 + Math.min(15, 20 * fast / timed), withClocks,
      `${pct(fast, timed)} of your recorded ${format} moves took 0.1 seconds.`,
      'The board loaded, and apparently your move was already in the mail.');

    const white = games.filter(g => g.side === 'white'), black = games.filter(g => g.side === 'black');
    if (white.length >= 8 && black.length >= 8) {
      const w = score(white), b = score(black), gap = Math.abs(w - b);
      if (gap >= 26) add('color', 66 + Math.min(23, gap / 2), [...white, ...black],
        `${kind} score: ${w}% as White, ${b}% as Black.`,
        w > b ? 'Turns out the first move is doing a lot of heavy lifting.' : 'With Black you have a plan. With White you’re still deciding what to order.', w > b ? black : white);
    }

    for (const [side, group] of groups(games.filter(g => g.rules === 'chess' && g.opening && g.opening !== 'Unknown' && g.side), g => g.side)) {
      if (group.length < 10) continue;
      const openings = openingGroups(group, 'Popular');
      const groupPoints = pointsFor(group);
      const weakest = openings.filter(([, list]) => list.length >= 5 && group.length - list.length >= 6);
      for (const [label, list] of weakest) {
        const linePoints = pointsFor(list);
        const points = Math.round(100 * linePoints / list.length);
        const baseline = Math.round(100 * (groupPoints - linePoints) / (group.length - list.length));
        const gap = baseline - points;
        if (gap < 24) continue;
        const opening = label.split(' · ').at(-1);
        add('opening', 72 + Math.min(21, gap / 2), group,
          `${opening}: ${points}% score vs. ${baseline}% in your other ${format} openings as ${side === 'white' ? 'White' : 'Black'}.`,
          `The ${opening} keeps sending red flags and you keep replying “see you next game.”`, list);
      }
      const [label, favorite] = openings[0];
      if (favorite.length / group.length >= .62) add('opening', 57 + Math.min(14, 15 * favorite.length / group.length), favorite,
        `${label.split(' · ').at(-1)} in ${favorite.length} of ${group.length} ${format} games as ${side === 'white' ? 'White' : 'Black'}, among games with opening data.`,
        'That isn’t an opening repertoire. That’s a standing reservation.');
    }
  }

  const rivals = groups(rows.filter(g => g.opponent && (!g.rules || g.rules === 'chess')), g => g.opponent.toLowerCase());
  for (const [, games] of rivals) {
    if (games.length < 5) continue;
    const defeats = games.filter(g => g.result === 'Loss');
    if (defeats.length / games.length >= .7) add('rival', 71 + Math.min(20, defeats.length * 2), games,
      `${defeats.length} losses in ${games.length} games against ${games[0].opponent}.`,
      'At some point the rematch changed from a rivalry into a subscription.', defeats);
  }

  const upsets = rows.filter(g => g.rules === 'chess' && g.rated !== false && Number.isFinite(g.rating) && Number.isFinite(g.strength) &&
    (g.result === 'Win' ? g.strength - g.rating >= 220 : g.result === 'Loss' && g.rating - g.strength >= 220))
    .sort((a, b) => Math.abs(b.rating - b.strength) - Math.abs(a.rating - a.strength));
  const upset = upsets[0];
  if (upset) {
    const gap = Math.abs(upset.rating - upset.strength), won = upset.result === 'Win';
    add('upset', 58 + Math.min(24, gap / 20), [upset],
      `${won ? 'Beat' : 'Lost to'} ${upset.opponent || 'an opponent'} rated ${gap} points ${won ? 'higher' : 'lower'}.`,
      won ? 'Their rating did get a starring role. Just not in the ending.' : 'The rating bar said favorite. The board declined to endorse it.');
  }
  const quickMate = rows.filter(g => g.rules === 'chess' && g.result === 'Win' && g.reason === 'checkmated' && g.length > 0 && g.length <= 10)
    .sort((a, b) => a.length - b.length)[0];
  if (quickMate) add('mate', 66 + (10 - quickMate.length) * 3, [quickMate],
    `Checkmate in ${quickMate.length} moves${quickMate.opponent ? ` against ${quickMate.opponent}` : ''}.`,
    quickMate.length <= 5 ? 'That game had the runtime of a loading screen.' : 'Your opponent ordered a full game. You served an appetizer.');

  const busiest = [...days].sort((a, b) => b[1].length - a[1].length)[0]?.[1];
  if (days.length >= 6 && busiest?.length >= 12 && busiest.length >= 3 * (rows.length - busiest.length) / (days.length - 1)) {
    add('session', 60 + Math.min(17, busiest.length / 2), busiest,
      `${busiest.length} games on ${day(busiest[0])}, at least triple your average on other active days.`,
      '“One more game” apparently came with a bulk discount.');
  }

  const unique = [];
  for (const candidate of candidates.sort((a, b) => b.strength - a.strength)) {
    if (unique.some(other => other.kind === candidate.kind)) continue;
    // If two jokes mostly point to the same set of games, keep the stronger one.
    const focus = new Set(candidate.focus);
    if (unique.some(other => {
      const overlap = other.focus.filter(game => focus.has(game)).length;
      return overlap >= 3 && overlap / Math.max(focus.size, other.focus.length) >= .8;
    })) continue;
    unique.push(candidate);
  }
  return unique.slice(0, 8).map(({ kind, games, fact, punch }) => ({ kind, games, fact, punch }));
}
