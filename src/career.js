import { parseChessComUrl } from './chesscom.js';

const seconds = (value) => value?.split(':').reduce((sum, n) => sum * 60 + Number(n), 0);
export function summarize(game, name) {
  const side = ['white', 'black'].find((s) => game[s]?.username?.toLowerCase() === name);
  if (!side || !game.end_time) return null;
  const mine = game[side],
    other = game[side === 'white' ? 'black' : 'white'];
  const { url } = parseChessComUrl(game.url);
  const headers = Object.fromEntries(
    [...game.pgn.matchAll(/^\[(\w+)\s+"(.*)"\]\s*$/gm)].map((m) => [m[1], m[2]]),
  );
  const result =
    mine.result === 'win'
      ? 'Win'
      : other.result === 'win'
        ? 'Loss'
        : ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'].includes(
              mine.result,
            )
          ? 'Draw'
          : null;
  if (!result) return null;
  const start = Date.parse((headers.UTCDate || '').replaceAll('.', '-') + 'T' + headers.UTCTime + 'Z') / 1000;
  const elapsed = game.end_time - start;
  const g = {
    url,
    rules: game.rules || 'chess',
    rated: game.rated !== false,
    control: game.time_control,
    eco: headers.ECO,
    side,
    result,
    end: game.end_time,
    format: game.time_class,
    rating: mine.rating,
    opponent: other.username,
    strength: other.rating,
    reason: result === 'Win' ? other.result : mine.result,
    otherAccuracy: game.accuracies?.[side === 'white' ? 'black' : 'white'],
    accuracy: game.accuracies?.[side],
    duration: elapsed >= 0 && elapsed < 86400 && game.time_class !== 'daily' ? elapsed : null,
    opening:
      headers.Opening || headers.ECOUrl?.split('/').pop()?.replaceAll('-', ' ') || headers.ECO || 'Unknown',
  };
  if (g.rules !== 'chess' || headers.SetUp === '1' || headers.FEN) return g;
  const tc = /^(\d+)(?:\+(\d+))?$/.exec(game.time_control);
  let previous = tc ? +tc[1] : null,
    ply = 0,
    depth = 0,
    own = false;
  const m = {
    times: [],
    destinations: [],
    pieces: [0, 0, 0, 0, 0, 0],
    castle: 'Uncastled',
    checks: 0,
    captures: 0,
    promotions: 0,
    timed: 0,
    spent: 0,
    fast: 0,
  };
  const body = game.pgn.replace(/^\[.*\]\s*$/gm, '').replace(/;[^\n]*/g, '');
  for (const [raw] of body.matchAll(/\{[^}]*\}|[()]|[^\s{}()]+/g)) {
    if (raw === '(') {
      depth++;
      continue;
    }
    if (raw === ')') {
      depth--;
      continue;
    }
    if (depth) continue;
    if (raw.startsWith('{')) {
      const clock = seconds(raw.match(/\[%clk\s+([\d:.]+)\]/)?.[1]);
      if (tc && own && Number.isFinite(clock)) {
        const used = previous - clock + Number(tc[2] || 0);
        if (previous !== null && used >= 0) {
          m.timed++;
          m.spent += used;
          m.times[m.moves - 1] = used;
          if (Math.abs(used - 0.1) < 0.00001) m.fast++;
        }
        if (ply === 39 || ply === 40) m.clock20 = clock;
        previous = clock;
        m.lastClock = true;
        own = false;
      }
      continue;
    }
    const san = raw
      .replace(/^\d+\.+/, '')
      .replace(/[!?]+$/, '')
      .replaceAll('0', 'O');
    if (!san || /^(1-O|O-1|1\/2-1\/2|\*|\$\d+)$/.test(san)) continue;
    if (!/^(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?$/.test(san)) return g;
    own = (ply++ % 2 === 0) === (side === 'white');
    if (!own) continue;
    if (m.moves && !m.lastClock) previous = null;
    m.lastClock = false;
    m.moves = (m.moves || 0) + 1;
    const piece = Math.max(0, 'PNBRQK'.indexOf(san[0] === 'O' ? 'K' : san[0]));
    m.pieces[piece]++;
    // Pack destination, piece and capture flag without retaining full PGNs.
    const square = san.startsWith('O')
      ? (san.startsWith('O-O-O') ? 'c' : 'g') + (side === 'white' ? '1' : '8')
      : san.match(/[a-h][1-8](?=(?:=[QRBN])?[+#]?$)/)[0];
    const index = (8 - Number(square[1])) * 8 + square.charCodeAt(0) - 97;
    m.destinations.push(index + 64 * piece + (san.includes('x') ? 512 : 0));
    if (san.startsWith('O')) m.castle = san.startsWith('O-O-O') ? 'Queenside' : 'Kingside';
    if (san.includes('x')) m.captures++;
    if (/[+#]/.test(san)) m.checks++;
    if (san.includes('=')) m.promotions++;
  }
  return m.moves && !depth ? { ...g, ...m, length: Math.ceil(ply / 2) } : g;
}

export const sum = (rows, key) => rows.reduce((a, g) => a + (g[key] || 0), 0);
export const winRate = (rows) =>
  rows.length ? Math.round((100 * rows.filter((g) => g.result === 'Win').length) / rows.length) + '%' : '—';
export function groups(rows, key) {
  const buckets = new Map();
  for (const g of rows) {
    const label = key(g);
    if (!buckets.has(label)) buckets.set(label, []);
    buckets.get(label).push(g);
  }
  return [...buckets].sort((a, b) => b[1].length - a[1].length);
}
export function sessions(rows) {
  let last,
    streak = 0,
    best = 0,
    worst = 0,
    index = 0;
  const stages = [],
    after = [];
  for (const g of rows) {
    if (g.format === 'daily') continue;
    if (!last || g.end - (g.duration || 0) - last.end > 1800) index = 0;
    if (index) after.push({ ...g, label: 'After a ' + last.result.toLowerCase() });
    stages.push({ ...g, label: index < 3 ? 'Games 1–3' : index < 6 ? 'Games 4–6' : 'Games 7+' });
    index++;
    last = g;
    streak = g.result === 'Win' ? Math.max(0, streak) + 1 : g.result === 'Loss' ? Math.min(0, streak) - 1 : 0;
    best = Math.max(best, streak);
    worst = Math.max(worst, -streak);
  }
  return { best, worst, stages, after };
}
