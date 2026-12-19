import { groups, sum } from './career.js';
export const day = (g) => {
  const d = new Date(g.end * 1000);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
export const results = ['Win', 'Draw', 'Loss'];
export function counts(rows) {
  const values = [0, 0, 0];
  for (const g of rows) values[results.indexOf(g.result)]++;
  return values;
}
export const score = (rows) => {
  const [w, d] = counts(rows);
  return Math.round((100 * (w + d / 2)) / rows.length);
};
export const wdl = (rows) =>
  counts(rows)
    .map((n, i) => n + results[i][0])
    .join(' · ');
export const duration = (s) =>
  Math.round(s / 60) >= 60
    ? Math.floor(Math.round(s / 60) / 60) + 'h ' + (Math.round(s / 60) % 60) + 'm'
    : Math.round(s / 60) + 'm';
export const mean = (rows, key, unit = '') =>
  rows.length ? (sum(rows, key) / rows.length).toFixed(1) + unit : '—';
export function runs(rows) {
  const days = [...groups(rows, day)].sort(([a], [b]) => a.localeCompare(b));
  let play = [],
    longest = [],
    wins = [],
    best = [],
    gap = 0,
    between = '—';
  for (const [date] of days) {
    const diff = (Date.parse(date) - Date.parse(play.at(-1))) / 86400000;
    if (diff - 1 > gap) {
      gap = diff - 1;
      between = play.at(-1) + ' → ' + date;
    }
    if (diff !== 1) play = [];
    play.push(date);
    if (play.length > longest.length) longest = play;
  }
  for (const row of rows) {
    if (row.result !== 'Win') wins = [];
    else wins.push(row);
    if (wins.length > best.length) best = wins;
  }
  return { longest, gap, between, best, days };
}
export function rangeFor(preset, now = new Date()) {
  const start = new Date(now),
    end = new Date(now);
  if (preset === 'All time') return ['', ''];
  if (preset === 'This year') start.setMonth(0, 1);
  else if (preset === 'Last year') {
    start.setFullYear(now.getFullYear() - 1, 0, 1);
    end.setMonth(0, 0);
  } else start.setDate(start.getDate() - parseInt(preset) + 1);
  return [start, end].map((d) => day({ end: +d / 1000 }));
}
export const control = (g) => {
  const parts = /^(\d+)(?:\+(\d+))?$/.exec(g.control);
  if (!parts) return g.control || 'Unknown';
  return (
    (+parts[1] % 60 ? parts[1] + 's' : +parts[1] / 60 + ' min') + (parts[2] ? ' + ' + parts[2] + 's' : '')
  );
};
export function openingGroups(rows, order) {
  const i = ['Best', 'Drawn', 'Worst'].indexOf(order);
  return groups(rows, (g) => g.eco || g.opening)
    .map(([eco, list]) => {
      const label = groups(list, (g) => g.opening.replace(/\s+\d+\..*$/, '').trim())[0][0];
      return [eco === label ? label : eco + ' · ' + label, list, counts(list)];
    })
    .filter(([, , c]) => i < 0 || c[i] > Math.max(...c.filter((_, j) => i !== j)))
    .sort((a, b) => (i < 0 ? b[1].length - a[1].length : b[2][i] - a[2][i]));
}

// Reports and Roast must not describe an entire ECO family as a single
// subvariation. Fall back to the code if the supplied labels disagree.
export function openingFamily(games) {
  const code = games[0].eco;
  const label = game => (game.opening || '').split(/:|\s+\d+\./)[0].trim()
    .replace(/\b(Defen[cs]e|Opening|Gambit|System|Attack|Game)\b.*/i, '$1');
  const first = label(games[0]);
  if (!first || first === 'Unknown' || first === code || !games.every(g => label(g) === first)) {
    return code ? `ECO ${code}` : 'Unknown opening';
  }
  return first;
}
