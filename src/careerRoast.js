import { groups, sum } from './career.js';
import { day, openingFamily, openingGroups, runs, score } from './careerMetrics.js';
import { formatName, gameCount } from './careerReportData.js';

const pct = (part, total) => `${Math.round(100 * part / total)}%`;
const pointsFor = games => games.reduce((total, game) => total + (game.result === 'Win' ? 1 : game.result === 'Draw' ? .5 : 0), 0);
const scoreDetails = 'A win counts as one point and a draw as half a point.';
const openingDetails = 'Only standard games with identified openings are compared. An opening family can include several variations.';

// The writing is separate from detection: choice of line or mascot cannot change
// the threshold, ranking, or games behind an observation.
const voices = {
  repeatPawn: ['king', [
    ({ file, square }) => `Your ${file}-pawn has ${square} bookmarked.`,
    ({ file, square }) => `Your ${file}-pawn no longer needs directions to ${square}.`,
    ({ file, square }) => `By now, your ${file}-pawn gets its mail at ${square}.`,
  ]],
  favorite: ['king', [
    'Your opening repertoire has a standing reservation.',
    'The bookmark in your opening book is getting suspiciously permanent.',
    'That page of your opening book has tenure.',
  ]],
  weakOpening: ['bishop', [
    'This chapter of your opening book should come with a warning.',
    'Your opening book keeps bookmarking the expensive page.',
    'Apparently that opening charges a cover fee.',
  ]],
  winStreak: ['knight', [
    'That winning streak is not a recognized time control.',
    'The win column is starting to charge you rent.',
    'Your win column needs its own piece tray.',
  ]],
  lossStreak: ['rook', [
    'The loss column is collecting loyalty points.',
    'That run gave the loss column its own season pass.',
    'A draw would have been a delightful plot twist.',
  ]],
  formats: ['bishop', [
    'Same pieces. Very different reviews.',
    'Your repertoire has a favorite speed limit.',
    'Same board, different time control. Somehow a different cast.',
  ]],
  flags: ['rook', [
    'The clock has filed for a material advantage.',
    'Your clock took “sudden death” a little too literally.',
    'That clock is making a strong case for player of the match.',
  ]],
  fastMoves: ['knight', [
    'The clock barely had time to blink.',
    'Your clock is starting to think it’s ornamental.',
    'The clock would like an instant replay.',
  ]],
  colors: ['bishop', [
    'One side of the board is taking most of the credit.',
    'Your two sides are not on speaking terms.',
    'Apparently the pieces came with a favorite color.',
  ]],
  rival: ['rook', [
    'This matchup is starting to look like a subscription.',
    'The pairing sheet has a very dry sense of humor.',
    'At this point, that matchup could have its own standings.',
  ]],
  upsetWin: ['knight', [
    'The rating column had one job: set expectations.',
    'The rating bar left before the credits.',
    'Apparently the rating advantage was a decorative piece.',
  ]],
  upsetLoss: ['rook', [
    'The rating bar would like to retract its prediction.',
    'The board did not read the ratings.',
    'Your rating advantage turned out to be made of paper.',
  ]],
  mate: ['knight', [
    'Checkmate after the opening credits. Efficient, if rude.',
    'The middlegame would like to know why it wasn’t invited.',
    'Your opponent ordered a full game. You served an appetizer.',
  ]],
  session: ['knight', [
    '“One more game” apparently comes in bulk.',
    'That day looks like a chess subscription with no daily limit.',
    'Your board thought it had signed up for a single shift.',
  ]],
};

function sharedPawnMove(games) {
  // The opening label alone does not tell us what the player actually moved.
  // Packed destinations below 64 are non-capturing pawn moves from the PGN.
  const first = games[0].destinations?.[0];
  if (!Number.isInteger(first) || first < 0 || first >= 64 || !games.every(game => game.destinations?.[0] === first)) return null;
  const file = 'abcdefgh'[first % 8];
  return { file, square: file + (8 - Math.floor(first / 8)) };
}

function writeRoast({ kind, games, template, supportingText, details }, position) {
  const pawn = template === 'favorite' ? sharedPawnMove(games) : null;
  const [mascot, headlines] = voices[pawn ? 'repeatPawn' : template];
  // Keep a given report stable, while different evidence can get different copy.
  const ends = [games[0], games.at(-1)].map(game => game.url || game.end).join('|');
  let variant = games.length;
  for (const char of ends) variant = (variant * 31 + char.charCodeAt(0)) >>> 0;
  const line = headlines[variant % headlines.length];
  return {
    kind, games, supportingText,
    headline: pawn ? line(pawn) : line,
    actionLabel: `View ${gameCount(games.length)}`,
    mascot: position === 0 ? 'king' : mascot,
    details: pawn ? `In every matching game, your first move sent a pawn to ${pawn.square}. ${details}` : details,
  };
}

// Detect stories first, then choose the strongest evidence. Raw lifetime totals
// should not crowd out a habit that really distinguishes this player's games.
export function careerRoast(rows) {
  if (!rows.length) return [];
  const candidates = [];
  const add = (kind, strength, games, template, supportingText, { details, focus = games } = {}) => {
    candidates.push({ kind, strength, games, template, supportingText, details, focus });
  };
  const { best, days } = runs(rows);
  let losing = 0, longestLoss = 0, lossEnd = 0;
  rows.forEach((game, index) => {
    losing = game.result === 'Loss' ? losing + 1 : 0;
    if (losing > longestLoss) { longestLoss = losing; lossEnd = index + 1; }
  });
  const worst = rows.slice(lossEnd - longestLoss, lossEnd);
  if (best.length >= 4) add('streak', 55 + Math.min(30, best.length * 2), best, 'winStreak',
    `You won ${best.length} games in a row.`);
  if (worst.length >= 5) add('streak', 55 + Math.min(32, worst.length * 2), worst, 'lossStreak',
    `You lost ${worst.length} games in a row.`);

  const formats = groups(rows.filter(g => g.format && (!g.rules || g.rules === 'chess')), g => g.format);
  const comparable = formats.filter(([, games]) => games.length >= 8)
    .map(([format, games]) => ({ format, games, points: score(games) }))
    .sort((a, b) => b.points - a.points);
  if (comparable.length >= 2) {
    const [high, low] = [comparable[0], comparable.at(-1)];
    const gap = high.points - low.points;
    if (gap >= 24) add('format', 66 + Math.min(25, gap / 2), [...high.games, ...low.games], 'formats',
      `You scored ${high.points}% in ${formatName(high.format)} and ${low.points}% in ${formatName(low.format)}.`,
      { details: scoreDetails, focus: low.games });
  }

  for (const [format, games] of formats) {
    const kind = formatName(format);
    const defeats = games.filter(g => g.result === 'Loss');
    const flags = defeats.filter(g => g.reason === 'timeout');
    if (flags.length >= 3 && flags.length / defeats.length >= .38) add('clock', 75 + Math.min(18, 20 * flags.length / defeats.length), flags, 'flags',
      `${flags.length} of your ${defeats.length} ${kind} losses were on time.`,
      { details: 'This list shows the losses on time. The comparison total includes all losses in this format.' });

    const withClocks = games.filter(g => g.timed > 0);
    const timed = sum(withClocks, 'timed'), fast = sum(withClocks, 'fast');
    if (withClocks.length >= 4 && timed >= 60 && fast / timed >= .25) add('clock', 63 + Math.min(15, 20 * fast / timed), withClocks, 'fastMoves',
      `${pct(fast, timed)} of your timed ${kind} moves took 0.1 seconds.`,
      { details: 'Time per move comes from usable clock records and accounts for increment. It does not tell us whether a move was pre-moved.' });

    const white = games.filter(g => g.side === 'white'), black = games.filter(g => g.side === 'black');
    if (white.length >= 8 && black.length >= 8) {
      const w = score(white), b = score(black), gap = Math.abs(w - b);
      if (gap >= 26) add('color', 66 + Math.min(23, gap / 2), [...white, ...black], 'colors',
        `In ${kind}, you scored ${w}% as White and ${b}% as Black.`,
        { details: scoreDetails, focus: w > b ? black : white });
    }

    for (const [side, group] of groups(games.filter(g => g.rules === 'chess' && g.opening && g.opening !== 'Unknown' && g.side), g => g.side)) {
      if (group.length < 10) continue;
      const color = formatName(side);
      const openings = openingGroups(group, 'Popular');
      const groupPoints = pointsFor(group);
      const weakest = openings.filter(([, list]) => list.length >= 5 && group.length - list.length >= 6);
      for (const [, list] of weakest) {
        const linePoints = pointsFor(list);
        const points = Math.round(100 * linePoints / list.length);
        const baseline = Math.round(100 * (groupPoints - linePoints) / (group.length - list.length));
        const gap = baseline - points;
        if (gap < 24) continue;
        const opening = openingFamily(list);
        add('opening', 72 + Math.min(21, gap / 2), group, 'weakOpening',
          `${opening}: ${points}% score versus ${baseline}% in your other ${kind} openings as ${color}.`,
          { details: `${openingDetails} ${scoreDetails}`, focus: list });
      }
      const [, favorite] = openings[0];
      if (favorite.length / group.length >= .62) {
        const family = openingFamily(favorite);
        const opening = /^(ECO|the)\b/i.test(family) ? family : `the ${family}`;
        const complete = group.length === rows.filter(g => g.format === format && g.side === side).length;
        add('opening', 57 + Math.min(14, 15 * favorite.length / group.length), favorite, 'favorite',
          `You played ${opening} in ${favorite.length} of ${group.length} ${kind} games as ${color}${complete ? '' : ' with recorded standard openings'}.`,
          { details: openingDetails });
      }
    }
  }

  const rivals = groups(rows.filter(g => g.opponent && (!g.rules || g.rules === 'chess')), g => g.opponent.toLowerCase());
  for (const [, games] of rivals) {
    if (games.length < 5) continue;
    const defeats = games.filter(g => g.result === 'Loss');
    if (defeats.length / games.length >= .7) add('rival', 71 + Math.min(20, defeats.length * 2), games, 'rival',
      `You lost ${defeats.length} of ${games.length} games against ${games[0].opponent}.`, { focus: defeats });
  }

  const upsets = rows.filter(g => g.rules === 'chess' && g.rated !== false && Number.isFinite(g.rating) && Number.isFinite(g.strength) &&
    (g.result === 'Win' ? g.strength - g.rating >= 220 : g.result === 'Loss' && g.rating - g.strength >= 220))
    .sort((a, b) => Math.abs(b.rating - b.strength) - Math.abs(a.rating - a.strength));
  const upset = upsets[0];
  if (upset) {
    const gap = Math.abs(upset.rating - upset.strength), won = upset.result === 'Win';
    add('upset', 58 + Math.min(24, gap / 20), [upset], won ? 'upsetWin' : 'upsetLoss',
      `You ${won ? 'beat' : 'lost to'} ${upset.opponent || 'an opponent'} rated ${gap} points ${won ? 'higher' : 'lower'}.`);
  }
  const quickMate = rows.filter(g => g.rules === 'chess' && g.result === 'Win' && g.reason === 'checkmated' && g.length > 0 && g.length <= 10)
    .sort((a, b) => a.length - b.length)[0];
  if (quickMate) add('mate', 66 + (10 - quickMate.length) * 3, [quickMate], 'mate',
    `You checkmated ${quickMate.opponent || 'your opponent'} in ${quickMate.length} ${quickMate.length === 1 ? 'move' : 'moves'}.`);

  const busiest = [...days].sort((a, b) => b[1].length - a[1].length)[0]?.[1];
  if (days.length >= 6 && busiest?.length >= 12 && busiest.length >= 3 * (rows.length - busiest.length) / (days.length - 1)) {
    add('session', 60 + Math.min(17, busiest.length / 2), busiest, 'session',
      `You played ${gameCount(busiest.length)} on ${day(busiest[0])}, at least triple your average on other active days.`);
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
  return unique.slice(0, 8).map(writeRoast);
}
