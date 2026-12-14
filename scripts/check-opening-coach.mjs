// Replay each indexed line in full, including unnamed intermediate positions.
// Use the same guide as the app and cross-check its claims against chess.js.
import { strict as assert } from 'node:assert';
import { Chess, DEFAULT_POSITION, SQUARES } from 'chess.js';
import { uciMove } from '../src/chess.js';
import { openingGuide } from '../src/openingCoach.js';
import { positionKey } from '../src/openings.js';
import { readFileSync } from 'node:fs';

const index = JSON.parse(readFileSync('src/data/openings-index.json', 'utf8'));
const rawBook = JSON.parse(readFileSync('src/data/opening-book-positions.json', 'utf8'));
const book = { revision: rawBook.revision, keys: new Set(rawBook.positions) };
const families = new Set(), seen = new Set(), transitions = new Set(), concepts = {};
let lines = 0, plies = 0;

function verify(move, lesson) {
  const { plan } = lesson;
  assert(plan?.text && plan.kind && !/undefined|null|NaN/.test(plan.text));
  assert(plan.squares.length && plan.squares.every(sq => SQUARES.includes(sq)));
  assert.equal(lesson.before, move.before);
  assert.equal(lesson.fen, move.after);
  assert.equal(lesson.uci, move.lan);
  assert(!/\b([a-h][1-8]) and \1\b/.test(plan.text));
  if (plan.kind === 'curated') return;
  const board = new Chess(move.after);
  const [from, to, extra] = plan.squares;
  if (plan.example) {
    const take = board.move(uciMove(plan.example[0])), back = board.move(uciMove(plan.example[1]));
    assert(take.captured && back.captured && take.to === back.to && back.from === (plan.kind === 'pawn-exchange' ? extra : move.to));
    assert(plan.text.includes(take.san) && plan.text.includes(back.san));
  } else if (['pressure', 'pawn-target', 'central-control', 'mobility', 'pawn-break'].includes(plan.kind)) {
    const fields = move.after.split(' ');
    fields[1] = move.color;
    fields[3] = '-';
    const choices = new Chess(fields.join(' ')).moves({ verbose: true, square: from });
    for (const target of plan.kind === 'pawn-break' ? [to] : plan.squares.slice(1)) {
      const action = choices.find(m => m.to === target);
      assert(action && (['central-control', 'mobility'].includes(plan.kind) || action.captured));
    }
    if (plan.kind === 'pawn-break' && extra) assert(board.attackers(extra, board.turn()).includes(to));
  } else if (plan.kind === 'chain' || plan.kind === 'pawn-control') {
    assert(board.attackers(to, move.color).includes(from));
  } else if (plan.kind === 'route' || plan.kind === 'fianchetto') {
    assert(board.attackers(plan.squares.at(-1), move.color).includes(to));
    assert(!board.get(extra));
  } else if (plan.kind === 'doubled' || plan.kind === 'locked') {
    assert.equal(from[0], to[0]);
    assert.equal(board.get(to).type, 'p');
    assert.equal(board.get(to).color === move.color, plan.kind === 'doubled');
  } else if (plan.kind === 'centre') {
    if (plan.text.includes('side by side')) {
      assert.notEqual(from, to);
      assert.equal(board.get(to).type, 'p');
      assert.equal(board.get(to).color, move.color);
      assert.equal(from[1], to[1]);
    }
  } else if (plan.kind === 'long-diagonal') {
    assert(board.attackers(to, move.color).includes(from));
  } else if (['link', 'central-link', 'rook-support'].includes(plan.kind)) {
    assert(board.attackers(to, move.color).includes(from));
    assert.equal(board.get(to).color, move.color);
  } else if (plan.kind === 'pinned') {
    assert(!board.isAttacked(to, board.turn()));
    board.remove(from);
    assert(board.attackers(to, board.turn()).includes(extra));
  } else if (plan.kind === 'castle-path') {
    assert(!board.get(to));
    const wing = to[0] < 'e' ? 'q' : 'k';
    assert(board.getCastlingRights(move.color)[wing]);
  } else if (plan.kind === 'check') assert(board.isCheck());
  else if (plan.kind === 'castle') assert.equal(board.get(to).type, 'r');
  else if (plan.kind === 'evasion') assert(new Chess(move.before).isCheck() && !board.isCheck());
}

for (const [key, entries] of Object.entries(index.positions)) {
  for (const [eco, name, sequence] of entries) {
    const board = new Chess();
    const moves = sequence.split(' ').map(uci => ({ ...board.move(uciMove(uci)), uci }));
    const guide = openingGuide({ initialFen: DEFAULT_POSITION, headers: {}, moves }, index, book);
    const last = guide[moves.length]?.family;
    assert.equal(last?.eco, eco);
    assert.equal([last.name, last.variation].filter(Boolean).join(': '), name);
    assert.equal(positionKey(board.fen()), key);
    families.add(last.name);
    lines++;
    for (const [i, move] of moves.entries()) {
      const lesson = guide[i + 1];
      assert.equal(lesson?.status, 'book', name);
      assert(lesson.plan?.text, name);
      plies++;
      seen.add(positionKey(move.after));
      const transition = positionKey(move.before) + ' ' + move.uci + ' ' + lesson.plan.text;
      if (transitions.has(transition)) continue;
      transitions.add(transition);
      const kind = lesson.plan.kind;
      concepts[kind] = (concepts[kind] || 0) + 1;
      if (process.argv.includes('--examples') && (concepts[kind] <= 2 || kind === 'placement')) console.log(name, move.san, kind, lesson.plan.text);
      try { verify(move, lesson); }
      catch (error) { console.error(name, move.san, lesson.plan); throw error; }
    }
  }
}
assert.equal(lines, index.records);
assert.equal(families.size, 150);
assert.equal(lines, 3865);
assert(!concepts.placement, 'A book move has only a mobility count');
assert.equal(seen.size, book.keys.size);
console.log({ families: families.size, lines, positions: seen.size, plies, concepts });
