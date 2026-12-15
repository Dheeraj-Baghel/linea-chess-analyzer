import { Chess } from 'chess.js';
import { PIECE_NAMES } from './chess.js';
import { fact, list, side } from './endgameFacts.js';
import { isPassed, kingOf, other, passedPawns, pieces, progress, squareAhead } from './pawnEndings.js';
import { wrongBishop } from './minorEndings.js';

// Bishop and knight endings. The wrong-colored bishop is a tablebase-checked
// definition; everything else is square colors and legal moves on the board.
const bishops = (board, color) => pieces(board).filter(piece => piece.type === 'b' && piece.color === color);
const pawnsOf = (board, color) => pieces(board).filter(piece => piece.type === 'p' && piece.color === color).map(piece => piece.square);
const opposite = color => color === 'light' ? 'dark' : 'light';
const loose = (board, square, me) => board.isAttacked(square, other(me)) && !board.isAttacked(square, me);

// One bishop each and nothing else but kings and pawns.
export function bishopEnding(board) {
  if (pieces(board).some(piece => !'kbp'.includes(piece.type))) return null;
  const white = bishops(board, 'w'), black = bishops(board, 'b');
  if (white.length !== 1 || black.length !== 1) return null;
  const colors = { w: board.squareColor(white[0].square), b: board.squareColor(black[0].square) };
  return { colors, opposite: colors.w !== colors.b, squares: { w: white[0].square, b: black[0].square } };
}

function wrongCorner({ move, before, after }) {
  const now = wrongBishop(after);
  if (!now) return null;
  const me = move.color, them = side(other(me)), tone = after.squareColor(now.bishop), was = wrongBishop(before);
  const marks = [[now.corner, 'plan'], [now.defenderKing, me === now.defender ? 'preferred' : 'threat'], [now.bishop, me === now.defender ? 'threat' : 'plan']];
  const evidence = { basis: 'tablebase-checked-definition', corner: now.corner };
  if (me === now.defender) {
    if (was) return fact('wrong-bishop', 'proven', 'Wrong-colored bishop', `${move.san} stays by the corner. ${them}'s bishop moves on ${tone} squares and can never control ${now.corner}, so the rook pawn cannot be forced through: a known draw.`, marks, { evidence, brief: `${move.san} stays by the corner: still the same known draw.` });
    const how = move.captured ? `takes the ${PIECE_NAMES[move.captured]} and leaves` : 'reaches the corner against';
    return fact('wrong-bishop', 'proven', 'Wrong-colored bishop', `${move.san} ${how} bishop and rook pawn. ${them}'s bishop moves on ${tone} squares and can never control ${now.corner}, so your king cannot be driven out: a known draw.`, marks, { evidence });
  }
  if (was) return fact('wrong-bishop', 'proven', 'Wrong-colored bishop', `No move wins here: your bishop moves on ${tone} squares and can never control ${now.corner}, and ${them}'s king already holds that corner. A known draw.`, marks, { evidence, brief: `Still no way to win: the bishop cannot control ${now.corner}.` });
  return fact('wrong-bishop', 'proven', 'Wrong-colored bishop', `${move.san} leaves bishop and rook pawn against the bare king, but the bishop is the wrong color: it moves on ${tone} squares and can never control ${now.corner}, where ${them}'s king already stands. A known draw.`, marks, { evidence });
}

function bishopFacts({ move, before, after }) {
  const me = move.color, foe = other(me), them = side(foe), now = bishopEnding(after);
  if (!now) return null;
  // A capture that leaves one bishop each.
  if (move.captured && !bishopEnding(before)) {
    if (now.opposite) return fact('opposite-bishops', 'observed', 'Opposite-colored bishops',
      `${move.san} leaves bishops of opposite colors: your bishop moves on ${now.colors[me]} squares and ${them}'s on ${now.colors[foe]} squares, so neither can attack what the other defends.`,
      [[now.squares[me], 'plan'], [now.squares[foe], 'threat']], { evidence: { colors: now.colors } });
    const tone = now.colors[me], count = color => pawnsOf(after, color).filter(square => after.squareColor(square) === tone).sort();
    const mine = count(me), theirs = count(foe);
    const tally = (owner, squares) => `${owner} ${squares.length === 1 ? 'pawn' : 'pawns'} on ${list(squares)}`;
    const targets = [theirs.length && tally(`${them}'s`, theirs), mine.length && tally('your', mine)].filter(Boolean);
    return fact('same-bishops', 'observed', 'Bishop ending',
      `${move.san} leaves bishops that both move on ${tone} squares.${targets.length ? ` Pawns on that color can be attacked by a bishop: ${targets.join(', and ')}.` : ''}`,
      [[now.squares[me], 'plan'], ...theirs.map(square => [square, 'threat'])], { evidence: { color: tone, mine, theirs } });
  }
  // A blockade on a square the enemy bishop can never attack.
  const front = move.piece === 'p' ? null : squareAhead(move.to, me);
  if (front && after.get(front)?.color === foe && after.get(front).type === 'p' && isPassed(after, front) &&
      after.squareColor(move.to) !== now.colors[foe] && (move.piece === 'k' || !loose(after, move.to, me))) {
    return fact('bishop-blockade', 'observed', now.opposite ? 'Opposite-colored bishops' : 'Bishop ending',
      `${move.san} blockades the passed pawn on ${front} from a ${after.squareColor(move.to)} square, which ${them}'s ${now.colors[foe]}-squared bishop can never attack.`,
      [[move.to, 'defense'], [front, 'threat']], { evidence: { pawn: front } });
  }
  if (move.piece === 'b') {
    // A new attack on a pawn that cannot step off the bishop's color.
    const fixed = pawnsOf(after, foe).filter(square => after.attackers(square, me).includes(move.to) && !before.attackers(square, me).includes(move.from) &&
      after.get(squareAhead(square, foe))).sort();
    if (fixed.length && !loose(after, move.to, me)) {
      const target = fixed[0], defended = after.isAttacked(target, foe);
      return fact('fixed-pawn-target', 'observed', 'Bishop ending',
        `${move.san} attacks the pawn on ${target}, which is blocked on a ${after.squareColor(target)} square and cannot step away from your bishop.${defended ? '' : ' It has no defender.'}`,
        [[move.to, 'preferred'], [target, 'threat']], { evidence: { pawn: target, defended } });
    }
  }
  // A pawn that steps off the enemy bishop's color.
  if (move.piece === 'p' && !move.captured && !move.promotion && before.squareColor(move.from) === now.colors[foe] && after.squareColor(move.to) !== now.colors[foe] &&
      !after.isAttacked(move.to, foe)) {
    return fact('pawn-off-color', 'observed', 'Bishop ending',
      `${move.san} moves the pawn onto a ${after.squareColor(move.to)} square, where ${them}'s ${now.colors[foe]}-squared bishop can never attack it.`,
      [[move.to, 'plan'], [now.squares[foe], 'threat']], { evidence: { color: after.squareColor(move.to) } });
  }
  return null;
}

// A piece that takes control of the square in front of an advanced passed pawn.
function stopsPawn({ move, before, after }) {
  if (!'nbr'.includes(move.piece) || move.promotion) return null;
  const me = move.color, foe = other(me), them = side(foe);
  if (loose(after, move.to, me)) return null;
  for (const pawn of passedPawns(after, foe)) {
    const front = squareAhead(pawn, foe);
    if (progress(pawn, foe) < 5 || !front || after.get(front) || !after.attackers(front, me).includes(move.to) || before.isAttacked(front, me)) continue;
    // The pawn steps forward and the piece really can take it.
    const push = after.moves({ square: pawn, verbose: true }).find(item => item.to === front && (!item.promotion || item.promotion === 'q'));
    if (!push || !new Chess(push.after).moves({ verbose: true }).some(item => item.from === move.to && item.to === front)) continue;
    const guarded = move.piece === 'n' && after.attackers(move.to, me).includes(kingOf(after, me));
    return fact('stops-pawn', 'observed', move.piece === 'n' ? 'Knight ending' : 'Stopping the pawn',
      `${move.san} covers ${front}, the square in front of ${them}'s passed pawn on ${pawn}: if the pawn steps forward, your ${PIECE_NAMES[move.piece]} can take it.${guarded ? ' Your king protects the knight.' : ''}`,
      [[move.to, 'preferred'], [front, 'defense'], [pawn, 'threat']], { evidence: { pawn, front, kingGuards: guarded } });
  }
  return null;
}

export const minorNamed = context => wrongCorner(context);
export const minorObserved = context => bishopFacts(context) || stopsPawn(context);
