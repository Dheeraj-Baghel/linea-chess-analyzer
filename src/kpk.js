// Exact king-and-pawn versus king results, solved locally by retrograde analysis.
// No engine score is involved. scripts/validate-kpk.mjs writes every legal
// position so the results can be compared with Syzygy tables during development.
//
// Internally the pawn belongs to White and stands on files a-d. A black pawn is
// looked up through a vertical flip, and a pawn on e-h through a mirror.
// A stored value N > 0 means the pawn's side wins and can promote safely within
// N plies; 0 means the defender draws.
const fileOf = square => square & 7, rankOf = square => square >> 3;
const near = (a, b) => Math.abs(fileOf(a) - fileOf(b)) <= 1 && Math.abs(rankOf(a) - rankOf(b)) <= 1;
const pawnHits = (pawn, square) => rankOf(square) === rankOf(pawn) + 1 && Math.abs(fileOf(square) - fileOf(pawn)) === 1;
const KING = Array.from({ length: 64 }, (_, from) =>
  Array.from({ length: 64 }, (_, to) => to).filter(to => to !== from && near(from, to)));
const slot = (turn, king, defender, pawn) => ((turn * 64 + king) * 64 + defender) * 24 + (rankOf(pawn) - 1) * 4 + fileOf(pawn);

// A queen or rook on `from` attacks `to` unless the attacking king stands between.
function slides(type, from, to, blocker) {
  const dx = fileOf(to) - fileOf(from), dy = rankOf(to) - rankOf(from);
  if (from === to || !(dx === 0 || dy === 0 || (type === 'q' && Math.abs(dx) === Math.abs(dy)))) return false;
  const step = Math.sign(dx) + 8 * Math.sign(dy);
  for (let square = from + step; square !== to; square += step) if (square === blocker) return false;
  return true;
}

// The pawn has just promoted on `square` and the defender is to move. With the
// attacker to move, king and queen or king and rook always win, so the
// promotion fails only if the piece can be taken or the defender is stalemated.
export function promotionWins(type, king, defender, square) {
  if (near(defender, square) && !near(king, square)) return false;
  const attacked = target => near(king, target) || slides(type, square, target, king);
  if (attacked(defender)) return true;
  return KING[defender].some(target => target !== square && !attacked(target));
}

let table = null;
function solve() {
  const values = new Uint8Array(2 * 64 * 64 * 24);
  const legal = (turn, king, defender, pawn) => king !== defender && king !== pawn && defender !== pawn &&
    !near(king, defender) && !(turn === 0 && pawnHits(pawn, defender));
  const attackerWins = (king, defender, pawn) => {
    const ahead = pawn + 8, free = ahead !== king && ahead !== defender, rank = rankOf(pawn);
    if (free && rank === 6 && (promotionWins('q', king, defender, ahead) || promotionWins('r', king, defender, ahead))) return true;
    if (free && rank < 6 && values[slot(1, king, defender, ahead)]) return true;
    if (free && rank === 1 && ahead + 8 !== king && ahead + 8 !== defender && values[slot(1, king, defender, ahead + 8)]) return true;
    return KING[king].some(to => to !== pawn && !near(to, defender) && values[slot(1, to, defender, pawn)]);
  };
  const defenderLoses = (king, defender, pawn) => {
    let moves = 0;
    for (const to of KING[defender]) {
      if (near(to, king) || pawnHits(pawn, to)) continue;
      if (to === pawn || !values[slot(0, king, to, pawn)]) return false;
      moves++;
    }
    // No legal move: stalemate, unless the pawn is giving check.
    return moves > 0 || pawnHits(pawn, defender);
  };
  // Odd passes settle attacker-to-move positions and even passes defender-to-move
  // positions. A position is settled on the first pass where its result is
  // known, so the pass number is the exact distance in plies.
  for (let ply = 1, idle = 0; idle < 2; ply++) {
    const turn = ply % 2 ? 0 : 1, wins = turn ? defenderLoses : attackerWins;
    let changed = false;
    for (let pawn = 8; pawn < 56; pawn++) {
      if (fileOf(pawn) > 3) continue;
      for (let king = 0; king < 64; king++) for (let defender = 0; defender < 64; defender++) {
        const index = slot(turn, king, defender, pawn);
        if (values[index] || !legal(turn, king, defender, pawn) || !wins(king, defender, pawn)) continue;
        values[index] = ply; changed = true;
      }
    }
    idle = changed ? 0 : idle + 1;
  }
  return values;
}

const squareIndex = name => name.charCodeAt(0) - 97 + 8 * (Number(name[1]) - 1);

// Returns null unless the board holds exactly two kings and one pawn.
// `plies` counts from the side to move up to the safe promotion.
export function kpkResult(board) {
  const pieces = board.board().flat().filter(Boolean);
  if (pieces.length !== 3) return null;
  const pawn = pieces.find(piece => piece.type === 'p');
  if (!pawn || pieces.filter(piece => piece.type === 'k').length !== 2) return null;
  const attacker = pawn.color;
  const flip = attacker === 'b' ? 56 : 0, mirror = 'efgh'.includes(pawn.square[0]) ? 7 : 0;
  const place = name => squareIndex(name) ^ flip ^ mirror;
  const king = pieces.find(piece => piece.type === 'k' && piece.color === attacker).square;
  const defender = pieces.find(piece => piece.type === 'k' && piece.color !== attacker).square;
  table ??= solve();
  const plies = table[slot(board.turn() === attacker ? 0 : 1, place(king), place(defender), place(pawn.square))];
  return { attacker, defender: attacker === 'w' ? 'b' : 'w', winner: plies ? attacker : null, plies: plies || null,
    pawn: pawn.square, king, defenderKing: defender };
}
