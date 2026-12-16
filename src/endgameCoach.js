import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES, toUci } from './chess.js';
import { described, fact, list, plural, rankName, side } from './endgameFacts.js';
import { passedPawnCompany, pawnTechnique } from './pawnTechnique.js';
import { rookActivity, rookNamed } from './rookCoach.js';
import { minorNamed, minorObserved } from './minorCoach.js';
import { heavyCounted, heavyObserved } from './heavyCoach.js';
import { positionalCoach } from './positionalCoach.js';
import { fortress } from './fortress.js';
import { evaluationShift, onlyResource } from './endgameOutlook.js';
import { kpkResult } from './kpk.js';
import { opponentView } from './threatDetection.js';
import {
  distance, distantOpposition, fileOf, isPassed, keySquares, kingOf, opposition, other, outruns, passedPawns, pawnRace,
  pawnsOnly, pieces, progress, promotionSquare, squareAhead,
} from './pawnEndings.js';

// Endgame coaching. Evidence tiers and the fact builder live in endgameFacts.js.
// Engine lines are only quoted as "the engine line", and only when moveMeaning
// has already replayed them legally from this exact position.
const clock = board => Number(board.fen().split(' ')[4]);

// The exact result of a position, or undefined when it is not known exactly.
// A win is only reported while the fifty-move counter leaves room to finish it.
export function provenResult(board) {
  if (board.isCheckmate()) return { winner: other(board.turn()), basis: 'checkmate' };
  if (board.isStalemate()) return { winner: null, basis: 'stalemate' };
  if (board.isInsufficientMaterial()) return { winner: null, basis: 'material' };
  if (board.isThreefoldRepetition() || board.isDrawByFiftyMoves()) return undefined;
  const table = kpkResult(board);
  if (table) return table.winner && clock(board) + table.plies > 90 ? undefined : { winner: table.winner, basis: 'pawn', plies: table.plies, table };
  const all = pieces(board), piece = all.find(item => item.type !== 'k');
  if (all.length !== 3 || !'qr'.includes(piece.type) || clock(board) > 50) return undefined;
  // King and queen or king and rook always win with the move. Without it, the
  // lone king draws only by taking the piece (stalemate was handled above).
  const taken = board.turn() !== piece.color && board.moves({ verbose: true }).some(move => move.captured);
  return { winner: taken ? null : piece.color, basis: 'mating-piece' };
}

// Every legal move with the exact result it leads to, or null if any is unknown.
function choices(board) {
  const options = [];
  for (const raw of board.moves({ verbose: true })) {
    const outcome = provenResult(new Chess(raw.after));
    if (!outcome) return null;
    options.push({ move: described(raw), outcome });
  }
  return options;
}
// The fastest win; a queen is preferred when two promotions are equally fast.
const quickest = options => [...options].sort((a, b) => (a.outcome.plies || 0) - (b.outcome.plies || 0) ||
  (b.move.promotion === 'q') - (a.move.promotion === 'q'))[0];

// Best play from the table: the winner promotes as fast as possible and the
// defender holds out as long as possible. Stops once the pawn promotes.
function tableLine(first, winner, max = 6) {
  const line = [first];
  let board = new Chess(first.after);
  while (line.length < max && !line.at(-1).promotion && kpkResult(board)) {
    const options = choices(board);
    if (!options?.length) break;
    const winning = options.filter(option => option.outcome.winner === winner);
    const next = board.turn() === winner ? quickest(winning)
      : [...options].sort((a, b) => (b.outcome.plies || 0) - (a.outcome.plies || 0))[0];
    if (!next) break;
    line.push(next.move);
    board = new Chess(next.move.after);
  }
  return line;
}

// The opposition only matters when having to move is a disadvantage. Compare
// the table result with the same position where the other side is to move.
function oppositionMatters(board, me) {
  const idle = opponentView(board), now = kpkResult(board), then = idle && kpkResult(idle);
  if (!now || !then) return false;
  const value = result => result.winner === me ? 1 : result.winner ? -1 : 0;
  return value(then) < value(now);
}
// An exhaustive scan of the table found no king-and-pawn position where the
// distant opposition passes this test, so only the direct form is named here.
const heldOpposition = (board, me) => opposition(board)?.holder === me && oppositionMatters(board, me);
const gapText = far => `the kings stand on the same ${far.line} with ${far.between === 3 ? 'three' : 'five'} squares between them`;

// Why a move works in king and pawn against king. Only board facts; the
// caller has already taken the result from the table.
function attackerMerit(move, table) {
  if (move.piece !== 'k') return null;
  const board = new Chess(move.after), keys = keySquares(table.pawn, table.attacker), me = table.attacker;
  if (keys.includes(move.to) && !keys.includes(move.from)) return { topic: 'Key squares', text: `the king reaches ${move.to}, a key square in front of the pawn`, marks: keys.map(square => [square, 'plan']) };
  if (heldOpposition(board, me)) return { topic: 'Opposition', text: `it takes the opposition, so ${side(table.defender)}'s king has to give way`, marks: [[move.to, 'preferred'], [table.defenderKing, 'threat']] };
  // Any other position where having to move costs the defender the game.
  if (oppositionMatters(board, me)) return { topic: 'Zugzwang', text: `it puts ${side(table.defender)} in zugzwang, where every legal move gives way. If it were your move instead, the pawn could not be forced through`, marks: [[move.to, 'preferred'], [table.defenderKing, 'threat']] };
  // King on the sixth rank in front of a pawn on the fifth: a win whoever is to move.
  const idle = opponentView(board);
  if (progress(move.to, me) === 6 && progress(table.pawn, me) === 5 && Math.abs(fileOf(move.to) - fileOf(table.pawn)) <= 1 &&
      !'ah'.includes(table.pawn[0]) && idle && kpkResult(idle)?.winner === me) {
    return { topic: 'Key squares', text: `the king stands in front of its pawn on the ${rankName(move.to)}, which wins whoever is to move`, marks: [[move.to, 'preferred'], [table.pawn, 'plan']] };
  }
  return null;
}
function defenderMerit(move, table, before) {
  if (move.piece !== 'k') return null;
  const board = new Chess(move.after), me = table.defender, attacker = table.attacker;
  if (move.captured) return { topic: 'King and pawn ending', text: 'it takes the pawn', marks: [[move.to, 'preferred']] };
  if (heldOpposition(board, me)) return { topic: 'Opposition', text: `it takes the opposition, so ${side(attacker)}'s king cannot step forward`, marks: [[move.to, 'preferred'], [table.king, 'threat']] };
  if ('ah'.includes(table.pawn[0])) {
    const corner = promotionSquare(table.pawn, attacker);
    if (distance(move.to, corner) <= 1 && distance(move.from, corner) > 1) return { topic: 'Rook pawn', text: `the king reaches the corner in front of the rook pawn, and ${side(attacker)} cannot drive it out`, marks: [[move.to, 'preferred'], [corner, 'plan']] };
    if (table.king[0] === table.pawn[0] && progress(table.king, attacker) >= 7 && progress(table.king, attacker) > progress(table.pawn, attacker) &&
        Math.abs(fileOf(move.to) - fileOf(table.pawn)) === 2 && progress(move.to, attacker) >= 7) {
      return { topic: 'Rook pawn', text: `it keeps ${side(attacker)}'s king shut in on the ${table.pawn[0]}-file in front of its own pawn`, marks: [[move.to, 'preferred'], [table.king, 'threat']] };
    }
  }
  if (move.to === squareAhead(table.pawn, attacker)) return { topic: 'King and pawn ending', text: 'the king blocks the path of the pawn', marks: [[move.to, 'preferred'], [table.pawn, 'threat']] };
  const idle = opponentView(before);
  if (idle && outruns(idle, table.pawn) === true && outruns(board, table.pawn) === false) return { topic: 'Square of the pawn', text: 'the king steps into the square of the pawn', marks: [[move.to, 'preferred'], [table.pawn, 'threat']] };
  if (oppositionMatters(board, me)) return { topic: 'Corresponding squares', text: `with ${side(attacker)}'s king on ${table.king}, ${move.to} is the corresponding square for your king. ${side(attacker)} has to move and can make no progress, while if it were your move instead the pawn would get through`, marks: [[move.to, 'preferred'], [table.king, 'threat']] };
  return null;
}

// Proven outcomes: king and pawn, king and queen or king and rook against king.
function tableFact({ move, before, after, stronger, response }) {
  const start = provenResult(before);
  if (!start || !['pawn', 'mating-piece'].includes(start.basis)) return null;
  const options = choices(before), played = options?.find(option => option.move.uci === move.uci);
  if (!played) return null;
  const me = move.color, foe = other(me), them = side(foe), table = start.table;
  const value = outcome => outcome.winner === me ? 1 : outcome.winner ? -1 : 0;
  const best = Math.max(...options.map(option => value(option.outcome))), got = value(played.outcome);
  const keep = options.filter(option => value(option.outcome) === best);
  // Name the engine's choice when it keeps the result; otherwise the simplest proven move.
  const alternative = (keep.find(option => option.move.uci === stronger?.uci) || keep.find(option => option.move.captured) || quickest(keep)).move;
  const attacking = table ? table.attacker === me : best === 1;
  const merit = item => !table ? null : attacking ? attackerMerit(item, table) : defenderMerit(item, table, before);
  const because = item => { const found = merit(item); return found ? `: ${found.text}` : ''; };
  const evidence = { basis: start.basis, played: move.uci, keeps: keep.map(option => option.move.uci) };

  if (got < best) {
    const replies = choices(after) || [];
    const answers = replies.filter(option => value(option.outcome) === got);
    const reply = (answers.find(option => option.move.uci === response[0]?.uci) || answers.find(option => option.move.captured) ||
      answers.find(option => table && heldOpposition(new Chess(option.move.after), foe)) || quickest(answers))?.move;
    if (!reply) return null;
    const replyBoard = new Chess(reply.after);
    const fix = best === 1
      ? `${keep.length === 1 ? 'Only ' : ''}${alternative.san} ${keep.length === 1 ? 'wins' : 'still wins'}${because(alternative)}.`
      : `${keep.length === 1 ? `Only ${alternative.san} held` : `${alternative.san} would hold`} the draw${because(alternative)}.`;
    const fallback = table ? 'King and pawn ending' : 'Keeping the win';
    let why, topic = merit(alternative)?.topic || fallback;
    if (best === 1) {
      if (reply.captured) why = `${them}'s king takes the ${PIECE_NAMES[reply.captured]} with ${reply.san}${pieces(replyBoard).length === 2 ? ', leaving only the kings' : ''}.`;
      else if (table && heldOpposition(replyBoard, foe)) { why = `${them} holds the draw by taking the opposition with ${reply.san}, forcing your king to give way instead of advancing in front of the pawn.`; topic = 'Opposition'; }
      else if (table && 'ah'.includes(table.pawn[0]) && distance(reply.to, promotionSquare(table.pawn, me)) <= 1) { why = `${them}'s king reaches the corner with ${reply.san}, and a rook pawn cannot drive it out.`; topic = 'Rook pawn'; }
      else why = `${them} holds the draw with ${reply.san}.`;
      return fact('win-to-draw', 'proven', topic, `${move.san} throws away the win! ${why} ${fix}`,
        [[reply.to, 'threat'], [alternative.to, 'preferred']],
        { reply, causal: true, line: table && { label: 'Proven win', moves: tableLine(alternative, me), offset: -1 }, evidence: { ...evidence, reply: reply.uci, linePly: 2 } });
    }
    if (reply.promotion) why = `${them} promotes with ${reply.san}.`;
    else if (table && reply.piece === 'k' && keySquares(table.pawn, foe).includes(reply.to)) { why = `${them}'s king reaches ${reply.to}, a key square in front of the pawn, and the pawn can be forced through.`; topic = 'Key squares'; }
    else if (table && heldOpposition(replyBoard, foe)) { why = `${them} takes the opposition with ${reply.san}, and your king has to give way.`; topic = 'Opposition'; }
    else if (reply.piece === 'p' && outruns(replyBoard, reply.to) === true) { why = `After ${reply.san} your king is outside the square of the pawn and can no longer catch it.`; topic = 'Square of the pawn'; }
    else why = `${them} wins by force starting with ${reply.san}.`;
    return fact('draw-to-loss', 'proven', topic, `${move.san} turns a draw into a loss. ${why} ${fix}`,
      [[reply.to, 'threat'], [alternative.to, 'preferred']],
      { reply, causal: true, line: table && { label: `Proven win for ${them}`, moves: tableLine(reply, foe), offset: 0 }, evidence: { ...evidence, reply: reply.uci, linePly: 2 } });
  }

  const reason = merit(move), only = keep.length === 1 && options.length > 1;
  const marks = reason?.marks || [[move.to, 'preferred']];
  const topic = reason?.topic || (table ? 'King and pawn ending' : 'Keeping the win');
  if (best === 1) {
    if (only) return fact('only-winning-move', 'proven', topic, `${move.san} is the only move that wins${reason ? `: ${reason.text}.` : `. Every other move lets ${them} draw.`}`, marks, { evidence });
    if (!table || move.promotion) return null;
    const turns = played.outcome.plies / 2;
    const detail = reason ? `${reason.text}.` : `with correct play the pawn promotes within ${plural(turns, 'move')}.`;
    return fact('holds-win', 'calculated', topic, `${move.san} keeps the win: ${detail}`, marks, { evidence, brief: reason ? null : `${move.san} still keeps the win: the pawn promotes within ${plural(turns, 'move')}.` });
  }
  if (!table) return null;
  // No move changes the result. Show the concrete answer the table gives to this one.
  const answers = (choices(after) || []).filter(option => value(option.outcome) === best);
  const reply = (answers.find(option => option.move.uci === response[0]?.uci) || answers.find(option => option.move.captured) || quickest(answers))?.move;
  const ending = 'King and pawn ending';
  if (best === -1) return fact('lost-ending', 'calculated', ending,
    `No move saves this ending: ${them}'s pawn promotes by force.${reply ? ` After ${move.san}, ${them} wins with ${reply.san}.` : ''}`,
    [[table.pawn, 'threat'], reply && [reply.to, 'threat']], { reply, evidence, brief: `Still lost with correct play.${reply ? ` After ${move.san}, ${them} wins with ${reply.san}.` : ''}` });
  const corner = attacking && 'ah'.includes(table.pawn[0]) && distance(table.defenderKing, promotionSquare(table.pawn, me)) <= 1;
  if (attacking) return fact('theoretical-draw', 'calculated', corner ? 'Rook pawn' : ending,
    `No move wins here: this ending is a draw against correct defence.${corner ? ` ${them}'s king is in the corner, and a rook pawn cannot drive it out.` : reply ? ` After ${move.san}, ${them} holds with ${reply.san}.` : ''}`,
    [[table.defenderKing, 'threat'], reply && [reply.to, 'threat']], { reply, evidence, brief: `Still a draw with correct defence.${reply ? ` After ${move.san}, ${them} holds with ${reply.san}.` : ''}` });
  if (only) return fact('only-drawing-move', 'proven', topic, `${move.san} is the only move that draws${reason ? `: ${reason.text}.` : `. Every other move lets ${them} force the pawn through.`}`, marks, { evidence });
  return fact('holds-draw', 'calculated', topic, `${move.san} holds the draw${reason ? `: ${reason.text}.` : `. ${them} cannot force the pawn through.`}`, marks, { evidence, brief: reason ? null : `${move.san} still holds the draw.` });
}

// A capture that leaves king and pawn against king has an exact result.
function simplification({ move, before, after }) {
  if (!move.captured || kpkResult(before)) return null;
  const result = provenResult(after);
  // Down to king and queen or king and rook against the bare king.
  if (result?.basis === 'mating-piece' && result.winner === move.color && provenResult(before) === undefined) {
    const piece = pieces(after).find(item => item.type !== 'k');
    return fact('mating-material', 'proven', 'Simplification',
      `${move.san} leaves king and ${PIECE_NAMES[piece.type]} against the bare king, which is a forced win. Keep the ${PIECE_NAMES[piece.type]} away from ${side(other(move.color))}'s king and leave it a legal move.`,
      [[piece.square, 'preferred'], [kingOf(after, other(move.color)), 'threat']], { evidence: { basis: 'mating-piece', winner: result.winner } });
  }
  if (result?.basis !== 'pawn') return null;
  const me = move.color, table = result.table, owner = table.attacker === me ? 'Your' : `${side(other(me))}'s`;
  const text = result.winner
    ? `${move.san} leaves king and pawn against king, and that ending is a forced win for ${side(result.winner)}: with correct play the pawn promotes within ${plural(Math.ceil(result.plies / 2), 'move')}.`
    : `${move.san} leaves king and pawn against king, and that ending is a draw against correct defence. ${owner} pawn cannot be forced through.`;
  return fact('pawn-ending-result', 'proven', 'King and pawn ending', text, [[table.pawn, result.winner === me ? 'preferred' : 'threat']],
    { evidence: { basis: 'pawn', winner: result.winner } });
}

// Why the mating move works: the piece is protected next to the king, or the
// mover's own king covers the escape squares.
function mateReason(mate) {
  const board = new Chess(mate.after), me = mate.color, target = kingOf(board, other(me));
  if (distance(mate.to, target) === 1) {
    const guards = board.attackers(mate.to, me), king = kingOf(board, me);
    const guard = guards.includes(king) ? king : guards[0];
    return guard ? ` because your ${PIECE_NAMES[board.get(guard).type]} on ${guard} protects the ${PIECE_NAMES[mate.promotion || mate.piece]}` : '';
  }
  const king = kingOf(board, me);
  const covered = [];
  for (const file of [-1, 0, 1]) for (const rank of [-1, 0, 1]) {
    const square = String.fromCharCode(target.charCodeAt(0) + file) + (Number(target[1]) + rank);
    if (!/^[a-h][1-8]$/.test(square) || square === target || board.get(square)?.color === other(me)) continue;
    if (distance(square, king) === 1) covered.push(square);
  }
  covered.sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0) || progress(a, me) - progress(b, me));
  return covered.length ? ` because your king on ${king} covers ${list(covered)}` : '';
}

function stalemate({ move, before, after, legalMoves, stronger, alternatives, record }) {
  if (!after.isStalemate()) return null;
  const me = move.color, foe = other(me), them = side(foe), target = kingOf(after, foe);
  const lone = pieces(after).filter(piece => piece.color === foe).length === 1;
  const stuck = lone ? `${them}'s king has nowhere to move and isn't in check` : `${them} has no legal move and isn't in check`;
  const mates = legalMoves.filter(item => item.san.endsWith('#')).map(described);
  const mate = mates.find(item => item.uci === stronger?.uci) || mates[0];
  const options = !mate && provenResult(before)?.winner === me ? choices(before) : null;
  const winning = options?.filter(option => option.outcome.winner === me) || [];
  const tableMove = (winning.find(option => option.move.uci === stronger?.uci) || winning.find(option => option.move.from === move.from && option.move.to === move.to) || quickest(winning))?.move;
  const score = record.comparisonBefore || record.recheck?.best || record.before;
  const engineMate = Boolean(stronger && Number.isFinite(score?.mate) && score.mate * (me === 'w' ? 1 : -1) > 0 && alternatives.at(-1)?.san.endsWith('#'));
  const proof = mate ? 'mate-in-one' : tableMove ? 'exact-result' : engineMate ? 'engine-mate' : null;
  let fix = '', better = mate || tableMove || null;
  if (mate) fix = ` ${mate.san} delivers checkmate${mateReason(mate)}.`;
  else if (tableMove) {
    const reply = new Chess(tableMove.after).moves()[0];
    fix = tableMove.promotion && tableMove.to === move.to
      ? ` ${tableMove.san} wins instead: with a ${PIECE_NAMES[tableMove.promotion]} on ${tableMove.to}, ${them}'s king can still play ${reply}.`
      : ` ${tableMove.san} keeps the win.`;
  } else if (stronger && !new Chess(stronger.after).isStalemate()) {
    better = stronger;
    fix = engineMate ? ` The engine had found a forced mate starting with ${stronger.san}.` : ` The engine prefers ${stronger.san}, which leaves ${them} a legal move.`;
  }
  const text = proof ? `${move.san} throws away the win with stalemate! ${stuck}.${fix}` : `${move.san} gives stalemate: ${stuck}, so the game is drawn.${fix}`;
  return fact(proof ? 'stalemate-trap' : 'stalemate-draw', 'proven', 'Stalemate', text,
    [[target, 'threat'], better && [better.to, 'preferred']],
    { causal: Boolean(proof), line: (mate || tableMove) && { label: mate ? 'Checkmate in one' : 'Winning move', moves: [mate || tableMove], offset: -1 },
      evidence: { proof, alternative: better?.uci || null, legalReplies: 0 } });
}

function materialDraw({ move, after }) {
  if (!after.isInsufficientMaterial() || !move.captured || move.promotion) return null;
  const square = move.flags.includes('e') ? move.to[0] + move.from[1] : move.to;
  return fact('material-draw', 'proven', 'Drawn material',
    `${move.san} takes the ${PIECE_NAMES[move.captured]} on ${square}. Neither side has enough material left to give checkmate, so the game is drawn.`,
    [[move.to, 'plan']], { evidence: { reason: 'insufficient-material' } });
}

function promotion({ move, after, errors, best, stronger, response }) {
  if (!move.promotion || after.isStalemate()) return null;
  const me = move.color, them = side(other(me)), piece = PIECE_NAMES[move.promotion];
  const outcome = provenResult(after);
  const choice = { played: move.uci };
  if (move.promotion !== 'q') {
    const queenBoard = new Chess(move.before), queen = described(queenBoard.move({ from: move.from, to: move.to, promotion: 'q' }));
    if (after.isInsufficientMaterial()) {
      const wins = (choices(new Chess(move.before)) || []).filter(option => option.outcome.winner === me && option.move.from === move.from);
      const better = wins.find(option => option.move.promotion === 'q') || wins[0];
      const fix = better ? ` ${better.move.san} wins: king and ${PIECE_NAMES[better.move.promotion]} against king is a forced win.` : '';
      return fact('underpromotion-draw', 'proven', 'Promotion',
        `${move.san} leaves only a ${piece} on the board, which cannot give checkmate, so the game is drawn.${fix}`,
        [[move.to, 'threat']], { causal: Boolean(fix), evidence: { ...choice, preferred: better?.move.uci || null, reason: 'insufficient-material' } });
    }
    if (queenBoard.isStalemate() && !after.moves({ verbose: true }).some(item => item.captured && item.to === move.to)) {
      const proven = outcome?.winner === me ? `, and king and ${piece} against king is a forced win` : '';
      return fact('underpromotion', 'proven', 'Promotion',
        `${move.san} sidesteps a stalemate: a queen on ${move.to} would leave ${them} without a legal move. With a ${piece} there, ${them} can still play ${after.moves()[0]}${proven}.`,
        [[move.to, 'preferred'], [kingOf(after, other(me)), 'threat']], { evidence: { ...choice, queen: queen.uci, queenIsStalemate: true } });
    }
    if (move.promotion === 'n' && after.isCheck() && !queenBoard.isCheck() && best?.uci === move.uci) {
      const fork = pieces(after).find(item => item.color !== me && 'qr'.includes(item.type) && after.attackers(item.square, me).includes(move.to));
      return fact('underpromotion', 'calculated', 'Promotion',
        `${move.san} makes a knight to give check, which a queen on ${move.to} would not.${fork ? ` The knight also attacks the ${PIECE_NAMES[fork.type]} on ${fork.square}.` : ''} The engine prefers it to a queen.`,
        [[move.to, 'preferred'], [kingOf(after, other(me)), 'threat'], fork && [fork.square, 'threat']], { evidence: { ...choice, queen: queen.uci, queenGivesCheck: false } });
    }
    if (errors) {
      if (stronger?.from !== move.from || stronger.promotion !== 'q') return null;
      return fact('weaker-promotion', 'calculated', 'Promotion', `${move.san} makes a ${piece} when a queen was available. The engine prefers ${stronger.san}.`,
        [[stronger.to, 'preferred']], { level: 'comparative', evidence: { ...choice, preferred: stronger.uci } });
    }
    return fact('underpromotion', 'calculated', 'Promotion',
      `${move.san} makes a ${piece} instead of a queen. A queen on ${move.to} would not have been stalemate, so the queen is the usual choice.`,
      [[move.to, 'plan']], { evidence: { ...choice, queen: queen.uci, queenIsStalemate: false } });
  }
  if (after.isCheckmate()) return null;
  const [reply, back] = response;
  if (errors) {
    if (reply?.captured && reply.to === move.to && !new Chess(reply.after).moves({ verbose: true }).some(item => item.captured && item.to === move.to)) {
      return fact('promotion-lost', 'calculated', 'Promotion', `${move.san} makes a queen that is lost at once: ${them} takes it with ${reply.san}, and nothing can recapture.`,
        [[move.to, 'threat'], [reply.from, 'threat']], { reply, causal: true, evidence: { ...choice, reply: reply.uci, linePly: 2 } });
    }
    if (!stronger?.promotion || stronger.promotion === 'q' || stronger.from !== move.from) return null;
    const check = stronger.san.includes('+') && !after.isCheck() ? ', which gives check' : '';
    return fact('weaker-promotion', 'calculated', 'Promotion', `${move.san} makes a queen, but the engine prefers ${stronger.san}${check}.`,
      [[stronger.to, 'preferred']], { level: 'comparative', evidence: { ...choice, preferred: stronger.uci } });
  }
  const takers = after.moves({ verbose: true }).filter(item => item.captured && item.to === move.to);
  let detail;
  if (outcome?.winner === me && outcome.basis === 'mating-piece') detail = 'King and queen against king is a forced win.';
  else if (!takers.length) detail = `No ${them.toLowerCase()} piece can capture it on ${move.to}.`;
  else if (reply?.captured && reply.to === move.to && back?.captured && back.to === move.to) detail = `In the engine line ${them} gives up the ${PIECE_NAMES[reply.piece]} for it with ${reply.san} ${back.san}.`;
  else return null;
  return fact('queen-promotion', 'calculated', 'Promotion', `${move.san} makes a new queen${after.isCheck() ? ' with check' : ''}. ${detail}`,
    [[move.to, 'preferred']], { evidence: { ...choice, capturable: takers.length > 0 } });
}

function race({ move, after, errors, stronger }) {
  const result = pawnRace(after);
  if (!result) return null;
  const me = move.color, foe = other(me), them = side(foe), mine = result.pawns[me], theirs = result.pawns[foe];
  const marks = [[mine, 'preferred'], [theirs, 'threat'], [promotionSquare(mine, me), 'plan'], [promotionSquare(theirs, foe), 'plan']];
  const evidence = { first: result.first, moves: result.moves, rivalNeeds: result.rivalNeeds, line: result.line.map(toUci), linePly: result.line.length + 1 };
  // Each pawn's run to its promotion square.
  const paths = [[mine, promotionSquare(mine, me)], [theirs, promotionSquare(theirs, foe)]].filter(([from, to]) => from !== to);
  const build = (kind, text, extra = {}) => fact(kind, 'calculated', 'Pawn race', text, marks, { ...extra, paths, evidence });
  if (errors) {
    if (result.first !== foe || !stronger) return null;
    const instead = pawnRace(new Chess(stronger.after));
    if (instead?.first !== me) return null;
    const lead = result.rivalNeeds > 1 ? `, ${plural(result.rivalNeeds, 'move')} ahead of your pawn` : '';
    return build('race-lost', `${move.san} loses a move in the pawn race. Counting pushes, ${them}'s ${theirs[0]}-pawn now promotes first${lead}. After ${stronger.san}, your ${instead.pawns[me][0]}-pawn would have promoted first.`,
      { level: 'comparative', causal: true });
  }
  if (result.first === me) {
    if (move.to !== mine) return null;
    let extra = '';
    if (result.check) extra = ' Your new queen arrives with check.';
    else if (result.covers && result.rivalNeeds === 1) extra = ` Your new queen also controls ${result.covers}, the square ${them}'s pawn needs.`;
    else if (result.rivalNeeds === 1) extra = ` ${them} promotes on the next move.`;
    return build('pawn-race', `${move.san} runs for promotion. Counting pushes, your ${mine[0]}-pawn queens first, in ${plural(result.moves, 'more move')}; ${them}'s ${theirs[0]}-pawn then still needs ${result.rivalNeeds}.${extra}`);
  }
  if (move.to !== mine) return null;
  const lead = `Counting pushes, ${them}'s ${theirs[0]}-pawn queens first, in ${plural(result.moves, 'move')}`;
  if (result.rivalNeeds === 1 && !result.check && !result.covers) return build('pawn-race', `Both pawns promote. ${lead}, and your pawn follows on the next move.`);
  const edge = result.check ? ' The new queen arrives with check.' : result.covers && result.rivalNeeds === 1 ? ` The new queen controls ${result.covers}, the square your pawn needs.` : '';
  return build('pawn-race', `Both pawns are running. ${lead}${result.rivalNeeds > 1 ? `, while your pawn still needs ${result.rivalNeeds}` : ''}.${edge}`);
}

// The enemy passed pawn runs and the king chases it, with legal moves only.
function pawnSquare({ move, before, after, errors, stronger }) {
  if (!pawnsOnly(after)) return null;
  const me = move.color, foe = other(me);
  for (const pawn of passedPawns(after, foe)) {
    const goal = promotionSquare(pawn, foe), marks = [[pawn, 'threat'], [goal, 'plan']];
    const evidence = { pawn, promotes: goal };
    if (errors) {
      if (stronger?.piece !== 'k' || outruns(after, pawn) !== true || outruns(new Chess(stronger.after), pawn) !== false) continue;
      const lead = move.piece === 'k' ? `${move.san} steps outside the square of the ${pawn[0]}-pawn` : `${move.san} lets the ${pawn[0]}-pawn run`;
      return fact('leaves-square', 'calculated', 'Square of the pawn',
        `${lead}: your king can no longer catch it before it promotes on ${goal}. ${stronger.san} stays inside the square.`,
        [...marks, [stronger.to, 'preferred']], { level: 'comparative', causal: true, evidence: { ...evidence, preferred: stronger.uci } });
    }
    const idle = move.piece === 'k' && opponentView(before);
    if (idle && outruns(after, pawn) === false && outruns(idle, pawn) === true) {
      return fact('pawn-square', 'calculated', 'Square of the pawn',
        `${move.san} steps into the square of the ${pawn[0]}-pawn. If the pawn runs on its own, your king gets to it before it can promote safely on ${goal}. From ${move.from} the king would have been too late.`,
        [...marks, [move.to, 'preferred']], { evidence });
    }
  }
  return null;
}

// Opposition in a pawn ending with more pawns. There is no table here, so it is
// mentioned only when the opponent can move nothing but the king and the engine
// line shows what the opposition gains.
function kingOpposition({ move, after, errors, stronger, alternatives, response }) {
  if (!pawnsOnly(after)) return null;
  const me = move.color, them = side(other(me));
  const kingOnly = board => board.moves({ verbose: true }).every(reply => reply.piece === 'k');
  const read = (first, line) => {
    const board = new Chess(first.after), [reply, next] = line;
    if (first.piece !== 'k' || first.captured || !kingOnly(board) || reply?.piece !== 'k' || next?.piece !== 'k') return null;
    if (opposition(board)?.holder === me && progress(next.to, me) > progress(first.to, me)) return { direct: true, reply, next };
    const far = distantOpposition(board), close = new Chess(next.after);
    if (far?.holder === me && opposition(close)?.holder === me && kingOnly(close)) return { far, reply, next };
    return null;
  };
  const first = errors ? stronger : move, found = first && read(first, errors ? alternatives.slice(1) : response);
  if (!found || (errors && (opposition(after)?.holder === me || distantOpposition(after)?.holder === me))) return null;
  const marks = [[first.to, 'preferred'], [kingOf(after, other(me)), 'threat']];
  const evidence = { preferred: errors ? first.uci : null, linePly: 3, distant: !found.direct };
  if (errors) {
    const gain = found.direct ? `the kings would face each other with one square between them, and ${them} would have to move the king`
      : `${gapText(found.far).replace('stand', 'would stand')}, and after ${found.reply.san} your king takes the direct opposition with ${found.next.san}`;
    return fact('missed-opposition', 'calculated', 'Opposition', `The engine prefers ${first.san}, which takes the ${found.direct ? '' : 'distant '}opposition: ${gain}.`,
      marks, { level: 'comparative', evidence });
  }
  const text = found.direct
    ? `${move.san} takes the opposition: the kings face each other with one square between them, and ${them} has to move the king. In the engine line, ${found.reply.san} lets your king advance to ${found.next.to}.`
    : `${move.san} takes the distant opposition: ${gapText(found.far)}, and ${them} has to move the king. In the engine line, after ${found.reply.san} your king takes the direct opposition with ${found.next.san}.`;
  return fact('opposition', 'calculated', 'Opposition', text, marks, { evidence });
}

// A pawn that could have promoted safely on this move.
function promotionTiming({ move, after, errors, stronger, response }) {
  if (!errors || move.promotion || !stronger?.promotion || move.from === stronger.from) return null;
  const made = new Chess(stronger.after), me = move.color, them = side(other(me));
  if (made.isStalemate() || made.moves({ verbose: true }).some(item => item.captured && item.to === stronger.to)) return null;
  // Does the reply in the engine line take the chance away?
  const reply = response[0], later = reply && new Chess(reply.after);
  let cost = '';
  if (reply?.captured && reply.to === stronger.from) cost = ` Now ${them} takes the pawn with ${reply.san}.`;
  else if (later && !later.isGameOver()) {
    const again = later.moves({ verbose: true }).find(item => item.from === stronger.from && item.to === stronger.to && item.promotion === stronger.promotion);
    if (!again) cost = ` Now ${reply.san} stops the pawn from promoting on ${stronger.to}.`;
    else if (new Chess(again.after).moves({ verbose: true }).some(item => item.captured && item.to === stronger.to)) cost = ` Now ${reply.san} covers ${stronger.to}, so the new ${PIECE_NAMES[stronger.promotion]} could be captured.`;
  }
  return fact('missed-promotion', 'calculated', 'Promotion',
    `The engine prefers ${stronger.san}: the pawn could promote at once, and no ${them.toLowerCase()} piece could capture the new ${PIECE_NAMES[stronger.promotion]}.${cost}`,
    [[stronger.from, 'preferred'], [stronger.to, 'plan'], cost && [reply.to, 'threat']],
    { level: 'comparative', reply: cost ? reply : undefined, causal: Boolean(cost), evidence: { preferred: stronger.uci, reply: cost ? reply.uci : null, linePly: cost ? 2 : 1 } });
}

// A settled capture that brings the material down to an endgame.
const material = board => pieces(board).reduce((sum, piece) => sum + VALUES[piece.type], 0);
export function endgameTransition({ move, before, after, previous }) {
  if (!move.captured || after.isCheck() || after.isGameOver() || material(after) > 26) return null;
  if (after.moves({ verbose: true }).some(item => item.captured && item.to === move.to)) return null;
  const recapture = Boolean(previous?.captured && previous.to === move.to);
  if (!(material(before) > 26 || (recapture && material(new Chess(previous.before)) > 26))) return null;
  const count = color => pieces(after).filter(piece => piece.color === color).reduce((sum, piece) => sum + VALUES[piece.type], 0);
  const lead = count('w') - count('b'), ahead = lead > 0 ? 'White' : 'Black';
  const balance = !lead ? 'Material is level.' : `${ahead} is ${Math.abs(lead) === 1 ? 'a pawn' : `${Math.abs(lead)} points`} ahead in material.`;
  const passers = [move.color, other(move.color)].map(color => [color, passedPawns(after, color).sort()]).filter(([, squares]) => squares.length);
  const runners = passers.map(([color, squares]) => ` ${side(color)} has ${squares.length === 1 ? 'a passed pawn' : 'passed pawns'} on ${list(squares)}.`).join('');
  return fact('endgame-transition', 'observed', 'Into the endgame',
    `${move.san} ${recapture ? 'completes the trade' : `takes the ${PIECE_NAMES[move.captured]}`}, and the game is now an endgame. ${balance}${runners}`,
    [[move.to, 'plan'], ...passers.flatMap(([, squares]) => squares.map(square => [square, 'plan']))],
    { evidence: { material: material(after), lead, passed: Object.fromEntries(passers) } });
}

function passedPawn({ move, before, after }) {
  const me = move.color, foe = other(me), them = side(foe);
  const safe = square => !after.moves({ verbose: true }).some(item => item.captured && item.to === square) || after.attackers(square, me).length > 0;
  const was = move.piece === 'p' && isPassed(before, move.from);
  const free = move.piece === 'p' && pawnsOnly(after) && isPassed(after, move.to) && outruns(after, move.to) === true;
  // An early push of a passed pawn is only worth a comment once the pawn is far advanced or cannot be caught.
  if (move.piece === 'p' && !move.promotion && isPassed(after, move.to) && safe(move.to) && (!was || free || progress(move.to, me) >= 5)) {
    const left = 8 - progress(move.to, me), goal = promotionSquare(move.to, me);
    const guard = after.attackers(move.to, me).find(square => after.get(square).type === 'p');
    let text = was ? `${move.san} advances the passed pawn, now ${plural(left, 'square')} from promotion.`
      : `${move.san} creates a passed pawn: no ${them.toLowerCase()} pawn can block or capture it on the way to ${goal}.`;
    const company = free ? null : passedPawnCompany(after, move.to);
    if (guard && guard === company?.partner) text += ` The passed pawn on ${guard} protects it: connected passed pawns can protect each other as they advance.`;
    else {
      if (guard) text += ` The pawn on ${guard} protects it.`;
      if (company) text += company.text;
    }
    if (free) text += ` ${them}'s king is too far away to catch it.`;
    return fact(was ? 'passed-pawn-advance' : 'passed-pawn-created', free ? 'calculated' : 'observed', company?.topic || 'Passed pawn', text,
      [[move.to, 'plan'], guard && [guard, 'defense'], company?.partner && [company.partner, 'plan'], [goal, 'plan']],
      { paths: move.to === goal ? [] : [[move.to, goal]], evidence: { created: !was, guard: guard || null, uncatchable: free, partner: company?.partner || null, outside: company?.topic === 'Outside passed pawn' } });
  }
  const born = passedPawns(after, me).find(square => square !== move.to && before.get(square)?.type === 'p' && !isPassed(before, square));
  if (born && move.captured === 'p' && safe(born)) {
    return fact('passed-pawn-created', 'observed', 'Passed pawn', `${move.san} removes the pawn that was holding back your ${born[0]}-pawn. The pawn on ${born} is now passed.`,
      [[born, 'plan'], [move.to, 'preferred']], { evidence: { created: true, pawn: born } });
  }
  if (move.piece === 'p' && !move.promotion) {
    const helped = passedPawns(after, me).find(square => square !== move.to && after.attackers(square, me).includes(move.to) &&
      !before.attackers(square, me).some(guard => before.get(guard).type === 'p'));
    if (helped && safe(move.to)) return fact('protected-passed-pawn', 'observed', 'Passed pawn', `${move.san} backs up the passed pawn on ${helped}. It is now a protected passed pawn: a king that takes it would be stepping into check.`,
      [[helped, 'plan'], [move.to, 'defense']], { evidence: { pawn: helped, guard: move.to } });
  }
  return null;
}

function blockade({ move, after }) {
  const me = move.color, foe = other(me);
  if (move.piece === 'p') return null;
  const pawn = squareAhead(move.to, me);
  if (!pawn || after.get(pawn)?.color !== foe || !isPassed(after, pawn) || progress(pawn, foe) < 4) return null;
  if (move.piece !== 'k' && after.moves({ verbose: true }).some(item => item.captured && item.to === move.to)) return null;
  return fact('blockade', 'observed', 'Blockade', `${move.san} blockades the passed pawn on ${pawn}: it cannot advance while your ${PIECE_NAMES[move.piece]} stays on ${move.to}.`,
    [[move.to, 'defense'], [pawn, 'threat']], { evidence: { pawn } });
}

const CENTER = ['d4', 'd5', 'e4', 'e5'];
const fromCenter = square => Math.min(...CENTER.map(center => distance(square, center)));
function kingActivity({ move, before, after, response }) {
  if (move.piece !== 'k' || move.captured || /[kq]/.test(move.flags)) return null;
  const me = move.color, foe = other(me), them = side(foe), next = response[1];
  const fresh = square => distance(square, move.to) === 1 && distance(square, move.from) > 1;
  const escorted = passedPawns(after, me).find(fresh);
  if (escorted) {
    const rescued = before.attackers(escorted, foe).length > 0 && before.attackers(escorted, me).length === 0;
    return fact('king-support', 'observed', 'King activity', rescued
      ? `${move.san} defends the passed pawn on ${escorted}, which ${them} was attacking.`
      : `${move.san} brings the king next to the passed pawn on ${escorted}. The king now protects it.`,
    [[move.to, 'defense'], [escorted, 'plan']], { evidence: { pawn: escorted, rescued } });
  }
  const target = pieces(after).find(piece => piece.color === foe && piece.type === 'p' && fresh(piece.square) && !after.attackers(piece.square, foe).length);
  if (target) {
    const taken = next?.from === move.to && next.to === target.square && next.captured ? ' In the engine line the king takes it next move.' : '';
    return fact('king-attack', 'observed', 'King activity', `${move.san} attacks the pawn on ${target.square}, which has no defender.${taken}`,
      [[move.to, 'preferred'], [target.square, 'threat']], { evidence: { pawn: target.square, linePly: taken ? 3 : 1 } });
  }
  // A king march is described only when the engine line shows the king arriving.
  const steps = [];
  for (let index = 1, at = move.to; index < response.length && steps.length < 2; index += 2) {
    const step = response[index];
    if (step.piece !== 'k' || step.from !== at) break;
    steps.push(step); at = step.to;
  }
  const last = steps.at(-1);
  if (last) {
    const path = [move.from, move.to, ...steps.map(step => step.to)];
    const end = new Chess(last.after);
    const closing = square => path.every((at, index) => !index || distance(square, at) < distance(square, path[index - 1])) &&
      (last.to === square || (distance(square, last.to) === 1 && end.get(square)?.type === 'p'));
    const own = passedPawns(after, me).find(closing);
    const goal = own || pieces(after).find(piece => piece.color === foe && piece.type === 'p' && closing(piece.square))?.square;
    if (goal) {
      const how = last.to === goal ? `goes on to take it with ${last.san}` : `reaches it with ${list(steps.map(step => step.san))}`;
      return fact('king-approach', 'observed', 'King activity',
        `${move.san} heads for the ${own || isPassed(after, goal) ? 'passed pawn' : 'pawn'} on ${goal}. In the engine line the king ${how}.`,
        [[move.to, 'preferred'], [goal, own ? 'plan' : 'threat']], { paths: steps.map(step => [step.from, step.to]), evidence: { pawn: goal, linePly: 1 + 2 * steps.length } });
    }
  }
  if (fromCenter(move.to) < fromCenter(move.from) && fromCenter(move.to) <= 1 && !pieces(after).some(piece => piece.type === 'q')) {
    return fact('king-center', 'observed', 'King activity', `${move.san} brings the king a step closer to the center. With the queens off the board, the king can take an active part.`,
      [[move.to, 'preferred']], { evidence: { from: fromCenter(move.from), to: fromCenter(move.to) } });
  }
  return null;
}

// The middlegame's piece-placement reading, kept for knights, bishops and rooks.
const PLACEMENT = { 'piece-activity': 'Piece activity', 'knight-outpost': 'Piece activity', 'open-file': 'Rook activity', 'semi-open-file': 'Rook activity' };
function pieceActivity({ move, before, after }) {
  if (!'nbr'.includes(move.piece)) return null;
  const found = positionalCoach(move, before, after, false);
  if (!found || !PLACEMENT[found.kind]) return null;
  // `filler` lets a multi-move plan from the engine line take precedence over this single-move remark.
  return fact(found.kind, 'observed', PLACEMENT[found.kind], found.text, found.squares.map((square, index) => [square, index ? 'plan' : 'preferred']), { filler: true, evidence: found.evidence });
}

// `stronger`, `best`, `response` and `alternatives` must already be legal lines
// from this exact position; pass null or [] when the engine evidence is not reliable.
// A king race to two locked pawns. Compare the first actual captures of
// both verified lines, without turning one continuation into a forced result.
function lockedPawns({ move, before, errors, response, alternatives, stronger }) {
  if (!errors || move.piece !== 'k' || stronger?.piece !== 'k' || !pawnsOnly(before)) return null;
  const firstCapture = line => {
    for (const step of line.slice(0, 8)) {
      if (step.piece !== 'k') return null;
      if (step.captured) return step;
    }
    return null;
  };
  const lost = firstCapture([move, ...response]), won = firstCapture(alternatives);
  if (lost?.captured !== 'p' || lost.color === move.color || won?.captured !== 'p' || won.color !== move.color ||
      squareAhead(lost.to, move.color) !== won.to) return null;
  const linePly = response.indexOf(lost) + 2;
  return fact('locked-pawn-race', 'calculated', 'King activity',
    `In the line after ${move.san}, ${side(lost.color)}'s king reaches ${lost.to} first and takes your pawn with ${lost.san}. In the line with ${stronger.san}, your king takes the opposing pawn first with ${won.san}.`,
    [[lost.to, 'threat'], [stronger.to, 'preferred']],
    { evidence: { linePly, lost: lost.uci, won: won.uci, preferred: stronger.uci }, causal: true });
}

export function endgameCoach(context) {
  const { after, legalMoves, errors } = context;
  if (after.isCheckmate()) return null;
  const terminal = stalemate(context) || materialDraw(context);
  if (terminal || legalMoves.length === 1) return terminal;
  const exact = promotion(context) || tableFact(context) || simplification(context) || minorNamed(context) || fortress(context) || rookNamed(context);
  if (exact || kpkResult(after) || kpkResult(context.before)) return exact;
  const counted = promotionTiming(context) || race(context) || pawnSquare(context) || pawnTechnique(context) || lockedPawns(context) || kingOpposition(context) || heavyCounted(context);
  if (counted || errors) return counted || rookActivity(context) || evaluationShift(context);
  return passedPawn(context) || rookActivity(context) || minorObserved(context) || blockade(context) || heavyObserved(context) ||
    kingActivity(context) || endgameTransition(context) || onlyResource(context) || pieceActivity(context);
}
