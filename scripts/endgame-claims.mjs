// Development-only. Writes every position that satisfies one of Linea's named
// endgame rules, with the result the rule claims, so that an independent
// tablebase can confirm or refute the rule (scripts/syzygy-check.py).
//
//   node scripts/endgame-claims.mjs <rule> <output.tsv>
//   python scripts/syzygy-check.py <tablebase-folder> <output.tsv>
//
// Each line: FEN <tab> claimed result (w, b or d). The rules are the same
// functions the app uses, so a passing check validates the shipped code.
import { createWriteStream } from 'node:fs';
import { Chess } from 'chess.js';
import { bridgeMove, lucena, philidor, philidorChecks } from '../src/rookEndings.js';
import { wrongBishop } from '../src/minorEndings.js';
import { queenAgainstPawn } from '../src/fortress.js';

const name = index => 'abcdefgh'[index & 7] + ((index >> 3) + 1);
const near = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3))) <= 1;
function fen(placed, turn) {
  const rows = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = '', empty = 0;
    for (let file = 0; file < 8; file++) {
      const piece = placed.get(rank * 8 + file);
      if (!piece) { empty++; continue; }
      if (empty) { row += empty; empty = 0; }
      row += piece;
    }
    rows.push(row + (empty || ''));
  }
  return `${rows.join('/')} ${turn} - - 0 1`;
}
// A legal position for the claim: distinct squares, kings apart, and the side that just moved is not in check.
function position(entries, turn) {
  const placed = new Map();
  for (const [square, piece] of entries) { if (placed.has(square)) return null; placed.set(square, piece); }
  const board = new Chess(fen(placed, turn), { skipValidation: true });
  const waiting = turn === 'w' ? 'b' : 'w';
  const king = board.board().flat().find(piece => piece?.type === 'k' && piece.color === waiting).square;
  return board.isAttacked(king, turn) ? null : board;
}
// The same position with colors swapped and the board flipped, to exercise the Black-attacker code path.
function mirrored(board) {
  const [rows, turn] = board.fen().split(' ');
  const swapped = rows.split('/').reverse().join('/').replace(/[a-z]/gi, letter => letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase());
  return new Chess(`${swapped} ${turn === 'w' ? 'b' : 'w'} - - 0 1`, { skipValidation: true });
}

const RULES = {
  // White: king, rook, pawn on the seventh. Claim: White wins, whoever is to move.
  lucena(emit) {
    for (let file = 1; file <= 6; file++) {
      const pawn = 48 + file, king = 56 + file;
      for (let defender = 0; defender < 64; defender++) {
        if (Math.abs((defender & 7) - file) < 2 || near(defender, king)) continue;
        for (let rook = 0; rook < 64; rook++) for (let enemy = 0; enemy < 64; enemy++) for (const turn of ['w', 'b']) {
          const board = position([[pawn, 'P'], [king, 'K'], [defender, 'k'], [rook, 'R'], [enemy, 'r']], turn);
          if (board && lucena(board)) emit(board, 'w');
        }
      }
    }
  },
  // From a Lucena position with White to move, the rook steps to the fourth rank on its file. Claim: still a win.
  bridge(emit) {
    RULES.lucena(board => {
      const step = bridgeMove(board);
      if (step) emit(new Chess(step.after), 'w', true);
    });
  },
  // Black defends with the rook on the sixth rank. Claim: draw. Pawn on files a-d (the rest by symmetry).
  philidor(emit) {
    for (let pawn = 24; pawn < 40; pawn++) {
      if ((pawn & 7) > 3) continue;
      for (let king = 0; king < 40; king++) for (let defender = 48; defender < 64; defender++) {
        if (Math.abs((defender & 7) - (pawn & 7)) > 1 || near(king, defender)) continue;
        for (let enemy = 40; enemy < 48; enemy++) for (let rook = 0; rook < 48; rook++) for (const turn of ['w', 'b']) {
          const board = position([[pawn, 'P'], [king, 'K'], [defender, 'k'], [rook, 'R'], [enemy, 'r']], turn);
          if (board && philidor(board)) emit(board, 'd');
        }
      }
    }
  },
  // The pawn has reached the sixth and the defending rook checks from the far side. Claim: draw.
  'philidor-checks'(emit) {
    for (let file = 0; file <= 3; file++) {
      const pawn = 40 + file, defender = 56 + file;
      for (let king = 0; king < 48; king++) for (let enemy = 0; enemy < 16; enemy++) for (let rook = 0; rook < 48; rook++) for (const turn of ['w', 'b']) {
        if (near(king, defender)) continue;
        const board = position([[pawn, 'P'], [king, 'K'], [defender, 'k'], [rook, 'R'], [enemy, 'r']], turn);
        if (board && philidorChecks(board)) emit(board, 'd');
      }
    }
  },
  // Black: a rook or bishop pawn one step from promotion with its king beside it; White's queen to move
  // and White's king far away. Claim: draw.
  'queen-pawn'(emit) {
    for (const file of [0, 2, 5, 7]) {
      const pawn = 8 + file;
      for (let defender = 0; defender < 24; defender++) {
        if (!near(defender, pawn)) continue;
        for (let king = 0; king < 64; king++) for (let queen = 0; queen < 64; queen++) {
          if (near(king, defender)) continue;
          const board = position([[pawn, 'p'], [defender, 'k'], [king, 'K'], [queen, 'Q']], 'w');
          if (board && queenAgainstPawn(board)) emit(board, 'd');
        }
      }
    }
  },
  // White: king, bishop and a rook pawn whose promotion square the bishop cannot control. Claim: draw.
  'wrong-bishop'(emit) {
    for (const file of [0, 7]) for (let rank = 1; rank <= 6; rank++) {
      const pawn = rank * 8 + file;
      for (let king = 0; king < 64; king++) for (let defender = 0; defender < 64; defender++) {
        if (near(king, defender)) continue;
        for (let bishop = 0; bishop < 64; bishop++) for (const turn of ['w', 'b']) {
          const board = position([[pawn, 'P'], [king, 'K'], [defender, 'k'], [bishop, 'B']], turn);
          if (board && wrongBishop(board)) emit(board, 'd');
        }
      }
    }
  },
};

const [rule, output] = process.argv.slice(2);
if (!RULES[rule] || !output) { console.error(`usage: node scripts/endgame-claims.mjs <${Object.keys(RULES).join('|')}> <output.tsv>`); process.exit(2); }
const out = createWriteStream(output);
let count = 0;
RULES[rule]((board, claim, plain) => {
  out.write(`${board.fen()}\t${claim}\n`); count++;
  // Every seventh position is also written from Black's side with the claim swapped.
  if (!plain && count % 7 === 0) { out.write(`${mirrored(board).fen()}\t${claim === 'w' ? 'b' : claim}\n`); count++; }
});
out.end(() => console.log(`${rule}: ${count} claims`));
