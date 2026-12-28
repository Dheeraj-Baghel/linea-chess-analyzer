import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { coach } from '../../src/review/coach/comment.js';
import { amount, base, openingName, san, side } from '../../src/review/coach/words.js';
import { moveFacts } from '../../src/review/facts/index.js';
import { findMove, legalMoves, parse } from '../../src/review/facts/position.js';

// Seventeen moves of real games, one or more for every label, with their saved results. The texts
// are the owner's approved samples as the coach words them.
const samples = JSON.parse(readFileSync(new URL('../fixtures/coach-samples.json', import.meta.url)));
const input = number => samples.find(item => item.sample === number).input, text = comment => comment.sentences.join(' ');
const TEXTS = {
  1: ['fact', 'Nxe5 wins a piece for a pawn.'],
  2: ['fact', 'Nc3 brings the knight out. It also attacks the unprotected pawn on d5.'],
  4: ['fact', 'This still wins, but h2 was quicker: the pawn becomes a queen in two moves.'],
  5: ['fact', 'The only good move. e3 protects the pawn on d4. If White plays Nc3 instead, Black can take the pawn on d4.'],
  6: ['fact', 'White offers the knight on e6. If Black takes it with dxe6, White can play Qxd8, which wins the queen. If not, the knight attacks the queen on d8.'],
  7: ['A', 'The knight on b4 was free: you could play Qxb4.'],
  8: ['A', 'Black had mate in 2: Qxd3+ cxd3 Rb1#. After Rab2 the chance is gone.'],
  9: ['A', 'This loses a piece: you can play Bxd4. a6 was much better: it attacks the knight on b5.'],
  10: ['A', 'The queen on e1 was free: you could play Rxe1.'],
  11: ['A', 'This loses a piece: Rf6 Ne4 Rf1+ Kd2 Kxb7. Be4 was better: it puts the bishop in the centre.'],
  12: ['A', 'This loses a piece for a pawn: Qa4+ Bd7 Qxc4. Castling was better.'],
  13: ['B', 'Now Black can give three checks in a row: Qb1+, Qb4+ and Qb2+. Bd3 was much better: it brings the bishop out, connecting the rooks.'],
  15: ['book', 'This is the Scotch Game. d4 puts a pawn in the centre, and it attacks the pawn on e5.'],
  16: ['book', 'This is the Englund Gambit. It is a risky one. Now you can play dxe5, which wins a pawn.'],
  17: ['forced', 'The only legal move.'],
};

const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, lead = (fen, color) => new Chess(fen).board().flat().filter(Boolean).reduce((sum, piece) => sum + (piece.color === color ? 1 : -1) * WORTH[piece.type], 0);

// Comments that a careful reader of 200 found misleading, as saved from the games they come from.
const cases = JSON.parse(readFileSync(new URL('../fixtures/coach-cases.json', import.meta.url))), told = about => { const { input: move } = cases.find(item => item.about === about); return coach(move); };
describe('what a reader found misleading', () => {
  it.each([
    ['names the queen that falls, not the pawn before it', 'sheet 50', /^This loses the queen for a bishop: Nxc3\+ Be2 Nxd1\+ Nxb4\./],
    ['names the rook that falls, not the pawn before it', 'Bxb7', /^This loses a rook for a bishop: Bxb7 Nc6 Bxa8 Qxa8\./],
    ['names the queen that the line costs, not a pawn', 'Nxb3+', /^This loses the queen (?:and a pawn )?for a knight: Nxb3\+ cxb3 Bxf5/],
    ['does not call a piece safe that is taken in the better line', 'sheet 36', /^(?!.*safe)/],
    ['does not call a pawn safe that is traded', 'sheet 63', /^(?!.*safe)/],
    ['does not call a bishop lost that is taken back', 'sheet 38', /^(?!.*loses the bishop)/],
    ['does not call a pawn lost that is taken back', 'sheet 107', /^(?!.*can take the pawn on f5)/],
    ['tells both sides of a large loss', 'Kf1', /^This loses the queen and a rook for a knight: Rxc1\+ Ne1 Nxd3 Bxd3\./],
    ['does not say that a better move only supports a piece', 'sheet 82', /^(?!.*it supports the (?:pawn|knight|bishop|rook|queen) on)/],
    ['does not explain a blunder by what every castling gives', 'second 57', /^(?!.*fewer pawns).*Castling was much better\.$/],
    ['calls a trade a trade', 'second 63', /Nxe5 was better: it trades knights/],
    ['calls a trade of a knight for a bishop a trade', 'second 94', /it trades the knight for the bishop/],
    ['tells one capture once', 'second 15', /^(?!.*wins a piece for a pawn and takes)/],
    ['names a pawn once', 'second 39', /^(?!.*pawn on c7.*pawn on c7)/],
    ['names the better move of a mistake', 'second 71', /Bc3 was better: it attacks the rook on d2\.$/],
    ['opens no path for a bishop that is out', 'second 124', /^(?!.*opens a path)/],
    ['does not call it a piece for a pawn when a piece is lost for it', 'second 15', /^(?!.*Qxe3\+, which wins a piece for a pawn).*Qxe3\+, which takes a bishop/],
    ['tells what stands in the way of an attack', 'second 12', /blocks the attack on the queen on c7\./],
    ['gives a better king move a reason of its own', 'second 88', /^(?!.*out of check)Kc5 was a little better/],
    ['names the move that would have drawn', 'second 37', /could have drawn by repeating moves\. Qc8\+ was much better\./],
    ['tells the capture of a reply first', 'sheet 71', /Rxc3 takes a bishop and attacks/],
    ['tells what a missed capture takes', 'sheet 80', /missed Qxf6, taking the bishop/],
    ['tells the free rook first', 'sheet 52', /^The rook on a8 was free: you could play Nxa8\./],
    ['tells the capture before the check', 'sheet 199', /^gxf5\+ trades pawns with check\./],
    ['tells how a check is answered', 'sheet 9', /blocks the check, bringing the bishop out\./],
    ['tells that the king leaves the check', 'sheet 191', /steps out of check/],
    ['does not name a side twice', 'sheet 136', /^Qe2 lets White castle next\.$/],
    ['tells a mate before a pawn', 'sheet 200', /^White can force mate, in 2 moves at most\./],
    ['tells the first move of a mate', 'sheet 57', /^Now Qg6\+ starts a forced mate\./],
  ])('%s', (_, about, words) => { const comment = told(about); expect(comment.sentences.length).toBeGreaterThan(0); expect(text(comment)).toMatch(words); });
});

describe('comments', () => {
  it.each(Object.entries(TEXTS))('sample %s', (number, [level, words]) => { const comment = coach(input(+number)); expect([comment.level, text(comment)]).toEqual([level, words]); expect(comment.failed).toEqual([]); });
  it('says the same every time, and something else for a neighbour with the same first word', () => {
    const move = input(2), [first] = coach(move).sentences[0].split(' '); expect(coach(move)).toEqual(coach(move)); expect(text(coach({ ...move, avoid: first })).split(' ')[0]).not.toBe(first);
  });
  it.each([['w', 'You', 'White'], ['b', 'White', 'You']])('calls the reader you: %s', user => {
    for (const { input: move } of samples) { const words = text(coach({ ...move, user })), own = user === 'w' ? /\bWhite\b/ : /\bBlack\b/; expect(words).not.toMatch(own); }
  });
  it('names nobody you when the reader is not known', () => { for (const { input: move } of samples) expect(text(coach({ ...move, user: null }))).not.toMatch(/\byou\b/i); });
  it('has legal moves to show, and squares and arrows on the board', () => {
    for (const { input: move } of samples) {
      const { squares, arrows, punishment, better, sentences } = coach(move), play = (fen, line) => { const game = new Chess(fen); for (const item of line) game.move({ from: item.slice(0, 2), to: item.slice(2, 4), promotion: item[4] }); };
      expect(() => { play(move.after.fen, punishment); play(move.before.fen, better); }).not.toThrow(); for (const square of [...squares, ...arrows.flat()]) expect(square).toMatch(/^[a-h][1-8]$/); expect(sentences.length).toBeLessThanOrEqual(3); expect(sentences.join(' ').split(' ').length).toBeLessThanOrEqual(40);
    }
  });
  it('never gives a reason that is not proven', () => {
    const open = samples.filter(({ input: move }) => ['inaccuracy', 'mistake', 'blunder'].includes(move.label) && !moveFacts(move).error.complete); expect(open.length).toBeGreaterThanOrEqual(3);
    let shown = 0;
    for (const { input: move } of open) {
      const { sentences, level } = coach(move), loss = /^This loses [a-z ]+: (.+)\.$/.exec(sentences[0]);
      if (level !== 'A') { expect(sentences.join(' ')).not.toMatch(/\bloses\b|\bbecause\b/); continue; }
      // Without a proven fact only a loss that the quoted moves show, counted here on another board.
      expect(loss, sentences[0]).not.toBeNull(); shown++; expect(sentences.join(' ')).not.toMatch(/\bbecause\b/); const mover = move.before.fen.split(' ')[1], game = new Chess(move.after.fen);
      for (const [i, san] of loss[1].split(' ').entries()) { const made = game.move(san); expect(made.from + made.to + (made.promotion ?? '')).toBe(move.after.result.line[i]); }
      expect(lead(game.fen(), mover)).toBeLessThanOrEqual(lead(move.before.fen, mover) - 1);
    }
    expect(shown).toBeLessThan(open.length);
  });
  it('takes the next comment when the check refuses one, and keeps what was refused', () => {
    let calls = 0; const comment = coach(input(12), { check: () => ({ ok: ++calls > 1, problems: [{ sentence: 'x', reason: 'refused' }] }) });
    expect(comment.failed).toHaveLength(1); expect(text(comment)).not.toBe(comment.failed[0].text);
    expect(coach(input(12), { check: () => ({ ok: false, problems: [] }) }).sentences).toEqual([]);
  });
  it('has a comment without lines, threats or deep results', () => { const move = input(2), bare = coach({ ply: 1, user: null, label: 'excellent', before: { fen: move.before.fen, played: move.before.played, result: null }, after: { fen: move.after.fen, result: null } }); expect(bare.sentences.length).toBeGreaterThan(0); });
});

describe('words', () => {
  it('writes every legal move as chess.js does', () => {
    for (const { input: move } of samples) for (const fen of [move.before.fen, move.after.fen]) { const position = parse(fen), game = new Chess(fen); expect(legalMoves(position).map(item => san(position, item)).sort()).toEqual(game.moves().sort()); }
    const twins = '4k3/8/8/8/R6R/8/8/R3K3 w - - 0 1', position = parse(twins); expect(san(position, findMove(position, 'a4d4'))).toBe(new Chess(twins).move({ from: 'a4', to: 'd4' }).san);
  });
  it('bends verbs for you', () => { expect(['attacks x', 'pushes x', 'goes x', 'castles', 'gives check'].map(base)).toEqual(['attack x', 'push x', 'go x', 'castle', 'give check']); expect(side(0, 'w').name).toBe('you'); expect(side(8, 'w').name).toBe('Black'); expect(side(0, null).own).toBe("White's"); });
  it('puts an article before openings but not before a person', () => { expect(openingName({ name: 'Scotch Game', variation: null })).toBe('the Scotch Game'); expect(openingName({ name: "Alekhine's Defense", variation: 'Exchange' })).toBe("Alekhine's Defense, Exchange"); expect(openingName({ name: "King's Gambit", variation: null })).toBe("the King's Gambit"); });
  it('names an amount only when the pieces fit', () => { expect(amount(1, [1])).toBe('a pawn'); expect(amount(3, [2])).toBe('a piece'); expect(amount(2, [4], [3])).toBe('the exchange'); expect(amount(2, [2], [1])).toBe('a piece for a pawn'); expect(amount(2, [4], [1])).toBeNull(); expect(amount(4, [2, 1])).toBeNull(); });
});
