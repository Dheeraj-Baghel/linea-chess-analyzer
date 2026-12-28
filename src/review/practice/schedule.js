// A practice position has its own schedule. Updating it must never write a game,
// a review, or the original practice archive. A session gets one outcome, not one
// failure for every move a player tries while working through the position.
const DAY = 24 * 60 * 60 * 1000;
const DAYS = [1, 3, 7, 16, 35];
const date = ms => new Date(ms).toISOString();

export function newItem(exercise, now) {
  return { exercise, attempts: [], box: 0, due: date(now), createdAt: date(now) };
}

export function finishItem(item, outcome, now) {
  const { tries, hints, revealed } = outcome;
  const solved = outcome.solved && !revealed;
  const clean = solved && tries === 1 && !hints;
  const box = solved ? Math.min(item.box + Number(clean), DAYS.length - 1) : 0;
  const attempt = { at: date(now), solved, tries, hints, revealed };
  return { ...item, box, due: date(now + DAYS[box] * DAY), attempts: [...item.attempts, attempt] };
}

export function practiceList(items, now) {
  const rows = Object.values(items).sort((a, b) => Date.parse(a.due) - Date.parse(b.due)
    || (b.exercise.loss ?? 0) - (a.exercise.loss ?? 0) || a.exercise.id.localeCompare(b.exercise.id));
  const due = rows.filter(item => Date.parse(item.due) <= now);
  const tried = rows.filter(item => item.attempts.length);
  const first = tried.filter(({ attempts: [a] }) => a.solved && a.tries === 1 && !a.hints).length;
  const solved = tried.filter(item => item.attempts.at(-1).solved).length;
  return { rows, due, first, solved, tried: tried.length, learned: rows.filter(item => item.box >= 3).length };
}
