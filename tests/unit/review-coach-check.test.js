import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { checkComment, legalMovesOf } from '../../src/review/coach/check.js';

// The tests write moves in standard notation; the checker gets UCI, as it is saved.
const toUci = (fen, line) => { const chess = new Chess(fen); return line.map(san => { const move = chess.move(san); return move.from + move.to + (move.promotion ?? ''); }); };
const afterMove = (fen, san) => { const chess = new Chess(fen); chess.move(san); return chess.fen(); };
const turned = fen => { const [cells, turn, rights] = fen.split(' '); return `${cells} ${turn === 'w' ? 'b' : 'w'} ${rights} - 0 1`; };

// A move as the checker gets it. The reader is the player who moved, unless `user` says otherwise.
function position(fen, san, { best = [], reply = [], others = null, previous = null, threatBefore = null, threatAfter = null, levels = null, won = null, lost = null, cps = [null, null], ...rest } = {}) {
  const after = afterMove(fen, san), turn = fen.split(' ')[1];
  return {
    user: turn, special: null, label: 'best', history: [], opening: null, offer: null, legalMoves: legalMovesOf(fen).length,
    before: { fen, played: toUci(fen, [san])[0], line: toUci(fen, best), mate: null, winner: won, cp: cps[0] },
    after: { fen: after, line: toUci(after, reply), mate: null, winner: lost, cp: cps[1] },
    previous: previous && { fen: previous[0], played: toUci(previous[0], [previous[1]])[0] },
    others: others && toUci(fen, others), threatBefore: threatBefore && toUci(turned(fen), threatBefore), threatAfter: threatAfter && toUci(turned(after), threatAfter),
    levels: levels && Object.fromEntries(levels.map((line, index) => [[16, 20][index], { before: [], after: toUci(after, line) }])),
    ...rest,
  };
}
const comment = (level, sentences, rest = {}) => ({ sentences, level, facts: [], squares: [], arrows: [], punishment: [], better: [], dull: false, ...rest });
const check = (move, level, ...sentences) => checkComment(comment(level, sentences), move);
const reasons = (move, level, ...sentences) => check(move, level, ...sentences).problems.map(problem => problem.reason);

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FREE_KNIGHT = 'r1bqkbnr/pppp1ppp/8/4n3/8/5N2/PPP1PPPP/RNBQKB1R w KQkq - 0 4';
const LOOSE_PAWN = 'r4b1r/pp1kpppp/8/2np3b/8/3P3P/PPP2PP1/RNB1K1NR w KQ - 1 12';
const GREAT = 'r3kbnr/ppp1pppp/2n5/3q4/3P4/5P2/PP2PP1P/RNBQKB1R w KQkq - 0 6';
const BRILLIANT = 'r1bqn1k1/pp1pprbp/6p1/n3P3/3N4/2N1B3/PPP2PPP/R2QK2R w KQ - 0 11';
const MISS = 'r4rk1/pppb1ppp/4qn2/3p4/1n6/1P1BPN2/PBPQ1PPP/R4RK1 w - - 5 12';
const MATE_IN_TWO = '1r1q3k/2p1b1pp/8/p3Q3/8/3P4/r1P3PP/3KR2R b - - 1 22';
const TWO_PIECES = 'r1b1kbnr/ppp2ppp/1q6/1N2p3/3n4/2P1B3/PP3PPP/R2QKBNR b KQkq - 0 8';
const TWO_FREE = TWO_PIECES.replace('1N2p3', '1N6');
const LOST_BISHOP = '5r2/kB6/3N4/7p/8/1P6/8/2K5 w - - 0 42';
const QUEEN_CHECK = 'r1bqk2r/ppp2ppp/1n6/5n2/2PPpN2/4P1P1/P4PBP/R1BQ1RK1 b kq - 2 12';
const THREE_CHECKS = '5rk1/p2n1ppp/1q3n2/8/3N4/2P2Q2/b1P3PP/2KR1B1R w - - 0 17';
const ITALIAN = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
const BACK_RANK = '6k1/5ppp/8/8/8/8/5PPP/R2Q2K1 w - - 0 1';
const LONE_KINGS = 'k7/8/8/8/8/8/8/K7 w - - 0 1';

// For every clause: a position, a true clause, and false ones that differ in one detail.
const CLAUSES = [
  ['takes', FREE_KNIGHT, 'Nxe5', 'takes the knight on e5 for free', ['takes the bishop on e5 for free', 'no such piece on that square'], ['takes the knight on e4 for free', 'no such piece on that square'], ['takes the pawn on d7', 'the move does not take it']],
  ['takes, protected', 'r1bqkbnr/ppp2ppp/3p4/4n3/8/5N2/PPP1PPPP/RNBQKB1R w KQkq - 0 4', 'Nxe5', 'takes the knight on e5', ['takes the knight on e5 for free', 'it can be taken back']],
  ['takes en passant', 'k7/8/8/3pP3/8/8/8/K7 w - d6 0 2', 'exd6', 'takes the pawn on d5 for free', ['takes the pawn on d6 for free', 'no such piece on that square']],
  ['takes back', 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2', 'Qxd5', 'takes back on d5', ['takes back on d4', 'nothing is taken back there'], { previous: ['rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'exd5'] }],
  ['trades one kind', 'rnbqkbnr/ppp2ppp/8/4p3/4P3/8/PPP2PPP/RNBQKBNR w KQkq - 0 4', 'Qxd8+', 'trades queens', ['trades rooks', 'other pieces are traded'], ['trades the queen for the queen', 'other pieces are traded']],
  ['trades two kinds', 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', 'Bxc6', 'trades the bishop for the knight', ['trades the knight for the bishop', 'other pieces are traded'], ['trades bishops', 'other pieces are traded']],
  ['wins', FREE_KNIGHT, 'Nxe5', 'wins a piece', ['wins a rook', 'it does not win that much'], ['wins a piece for pawn', 'unknown wording']],
  ['wins a pawn', 'k7/8/8/3p4/4P3/8/8/K7 w - - 0 1', 'exd5', 'wins a pawn', ['wins two pawns', 'there is no such piece to win'], ['wins the queen', 'there is no such piece to win'], ['wins an pawn', 'unknown wording']],
  ['wins the exchange', '3r2k1/2p2ppp/8/6B1/8/8/5PPP/6K1 w - - 0 1', 'Bxd8', 'wins a rook', ['wins the queen', 'there is no such piece to win']],
  ['wins a knight', FREE_KNIGHT, 'Nxe5', 'wins a knight', ['wins a bishop', 'it takes another piece'], ['wins an knight', 'unknown wording']],
  ['wins no protected knight', 'r1bqkbnr/ppp2ppp/3p4/4n3/8/5N2/PPP1PPPP/RNBQKB1R w KQkq - 0 4', 'Nxe5', 'takes the knight on e5', ['wins a knight', 'it does not win that much']],
  ['wins the queen for a bishop', '3qr1k1/5ppp/8/6B1/8/7P/5PP1/6K1 w - - 0 1', 'Bxd8', 'wins the queen for a bishop', ['wins the queen for a knight', 'other pieces go'], ['wins a rook for a bishop', 'other pieces go'], ['wins the queen', 'it does not win that much']],
  ['wins the queen for nothing', '3q2k1/5ppp/8/6B1/8/8/5PPP/6K1 w - - 0 1', 'Bxd8', 'wins the queen', ['wins the queen for a bishop', 'nothing takes back']],
  ['puts the knight in the centre', '8/5pk1/3b2p1/7p/8/2N2KPP/8/8 w - - 0 40', 'Nd5', 'puts the knight in the centre', ['puts the bishop in the centre', 'another piece moved'], ['puts a pawn in the centre', 'no pawn arrives in the centre']],
  ['not in the centre', '8/5pk1/3b2p1/7p/8/2N2KPP/8/8 w - - 0 40', 'Nb5', 'attacks the bishop on d6', ['puts the knight in the centre', 'it does not arrive in the centre']],
  ['in the centre already', 'k7/8/8/8/3B4/8/8/K7 w - - 0 1', 'Be5', 'goes to e5', ['puts the bishop in the centre', 'it does not arrive in the centre']],
  ['lost in the centre', 'k7/8/4p3/8/8/2N5/8/K7 w - - 0 1', 'Nd5', 'goes to d5', ['puts the knight in the centre', 'it is not safe there']],
  ['wins the exchange, taken back', '3rr1k1/5ppp/8/6B1/8/7P/5PP1/6K1 w - - 0 1', 'Bxd8', 'wins the exchange', ['wins a piece for a pawn', 'there is no such piece to win']],
  ['wins a bishop', '6k1/5ppp/8/2b5/8/8/5PPP/2R3K1 w - - 0 1', 'Rxc5', 'wins a bishop', ['wins a knight', 'there is no such piece to win']],
  ['wins more than a bishop', '3r2k1/2p2ppp/8/b5B1/8/8/5PPP/6K1 w - - 0 1', 'Bxd8', 'wins a rook', ['wins a bishop', 'it takes another piece']],
  ['turns the pawn into a queen', 'k7/4P3/8/8/8/8/8/K7 w - - 0 1', 'e8=Q+', 'turns the pawn into a queen', ['turns the pawn into a rook', 'the pawn becomes another piece'], ['turns the pawn into a king', 'the pawn becomes another piece'], ['turn the pawn into a queen', 'wrong form of a verb']],
  ['turns the pawn into a rook', 'k7/4P3/8/8/8/8/8/K7 w - - 0 1', 'e8=R+', 'turns the pawn into a rook', ['turns the pawn into a queen', 'the pawn becomes another piece']],
  ['turns the pawn into a bishop', 'k7/4P3/8/8/8/8/8/K7 w - - 0 1', 'e8=B', 'turns the pawn into a bishop', ['turns the pawn into a knight', 'the pawn becomes another piece']],
  ['turns the pawn into a knight', 'k7/4P3/8/8/8/8/8/K7 w - - 0 1', 'e8=N', 'turns the pawn into a knight', ['turns the pawn into a bishop', 'the pawn becomes another piece'], ['wins a knight', 'there is no such piece to win']],
  ['promotes no pawn', 'k7/8/4P3/8/8/8/8/K7 w - - 0 1', 'e7', 'goes to e7', ['turns the pawn into a queen', 'no pawn is promoted'], ['turns the pawn into a pawn', 'no pawn is promoted']],
  ['wins only the exchange', '1r1r2k1/2p2ppp/8/6B1/8/7P/5PP1/6K1 w - - 0 1', 'Bxd8', 'wins the exchange', ['wins a rook', 'it does not win that much']],
  ['wins by promotion', 'k7/4P3/8/8/8/8/8/K7 w - - 0 1', 'e8=Q+', 'wins the queen', ['wins a rook', 'there is no such piece to win']],
  ['gives check', '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1', 'Ra8+', 'gives check', ['give check', 'wrong form of a verb']],
  ['gives no check', '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1', 'Ra7', 'goes to a7', ['gives check', 'it is not check'], ['goes to a8', 'it goes to another square']],
  ['attacks', LOOSE_PAWN, 'Nc3', 'attacks the unprotected pawn on d5', ['attacks the unprotected pawn on e5', 'no such piece on that square'], ['attacks the unprotected knight on c5', 'the moved piece does not attack it']],
  ['attacks', LOOSE_PAWN, 'Nc3', 'attacks the pawn on d5, which nothing protects', ['attacks the pawn on e5, which nothing protects', 'no such piece on that square'], ['attacks the knight on d5, which nothing protects', 'no such piece on that square'], ['attacks the knight on c5', 'the moved piece does not attack it']],
  ['attacks a protected piece', LOOSE_PAWN.replace('pp1kpppp/8', 'pp1k1ppp/4p3'), 'Nc3', 'attacks the pawn on d5', ['attacks the pawn on d5, which nothing protects', 'it is protected']],
  ['attacks what it attacked before', '3qk3/8/8/8/8/8/3Q4/4K3 w - - 0 1', 'Qd3', 'goes to d3', ['attacks the queen on d8', 'the moved piece attacked it before']],
  ['attacks two pieces', '4k3/1b3r2/8/8/4N3/8/8/4K3 w - - 0 1', 'Nd6+', 'attacks the bishop on b7 and the rook on f7 at the same time', ['attacks the bishop on b7 and the rook on f8 at the same time', 'no such piece on that square'], ['attacks the bishop on b7 and the bishop on b7', 'the same piece twice']],
  ['forks', 'r3k3/8/8/3N4/8/8/8/4K3 w q - 0 1', 'Nc7+', 'forks the king on e8 and the rook on a8', ['forks the king on e8 and the queen on a8', 'no such piece on that square']],
  ['forks nothing when it is taken', 'r3k3/3q4/8/3N4/8/8/8/4K3 w q - 0 1', 'Nc7+', 'gives check', ['forks the king on e8 and the rook on a8', 'the fork wins nothing']],
  ['pins', '4k3/8/8/4n3/8/8/6K1/R7 w - - 0 1', 'Re1', 'pins the knight on e5 to the king on e8', ['pins the bishop on e5 to the king on e8', 'no such piece on that square']],
  ['pins only from the line', '4k3/8/8/4n3/8/8/6K1/R7 w - - 0 1', 'Rd1', 'goes to d1', ['pins the knight on e5 to the king on e8', 'it is not pinned']],
  ['pins to something worth more', '3q3k/8/8/3n4/8/8/6K1/R7 w - - 0 1', 'Rd1', 'pins the knight on d5 to the queen on d8', ['pins the queen on d8 to the knight on d5', 'the piece behind is not worth more'], ['pins the knight on d5 to the king on h8', 'it is not pinned']],
  ['opens a line', '3qk3/8/8/8/3N4/8/8/3RK3 w - - 0 1', 'Nf5', 'lets the rook on d1 attack the queen on d8', ['lets the rook on d1 attack the king on e8', 'the moved piece did not stand between them']],
  ['traps', '8/B1k2ppp/1p6/8/8/8/5PPP/6K1 b - - 0 1', 'Kb7', 'traps the bishop on a7', ['traps the pawn on f2', 'it is not trapped']],
  ['protects', GREAT, 'e3', 'protects the pawn on d4', ['protects the pawn on h2', 'it was not attacked before'], ['protects the pawn on f3', 'it has no new protection'], ['protects the knight on d4', 'no such piece on that square']],
  ['protects nothing new', GREAT, 'a3', 'goes to a3', ['protects the pawn on d4', 'it has no new protection']],
  ['moves away', '4k3/8/8/3n4/8/2Q5/8/4K3 w - - 0 1', 'Qd4', 'moves the queen away from the attack by the knight on d5', ['moves the rook away from the attack by the knight on d5', 'another piece moved'], ['moves the queen away from the attack by the bishop on d5', 'no such piece on that square']],
  ['moves away, but not to safety', '4k3/8/8/3n4/8/2Q5/8/4K3 w - - 0 1', 'Qb4', 'goes to b4', ['moves the queen away from the attack by the knight on d5', 'that piece still attacks it']],
  ['brings out', START, 'Nf3', 'brings the knight out', ['brings the bishop out', 'another piece moved'], ['brings the king closer to the centre', 'the king comes no closer']],
  ['castles', ITALIAN, 'O-O', 'castles', ['brings the king closer to the centre', 'the king comes no closer'], ['castle', 'wrong form of a verb']],
  ['lets a side castle', 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'Bb5', 'lets you castle next', ['lets Black castle next', 'wrong side'], ['lets White castle next', 'the reader is "you"'], ['castles', 'it is not castling']],
  ['lets nobody castle', 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'Nc3', 'brings the knight out', ['lets you castle next', 'castling is not possible next, or was before']],
  ['puts a pawn in the centre', START, 'e4', 'puts a pawn in the centre', ['puts a pawn in the center', 'unknown wording']],
  ['puts no pawn in the centre', START, 'c4', 'goes to c4', ['puts a pawn in the centre', 'no pawn arrives in the centre']],
  ['keeps a pawn back', '4k3/3p4/8/8/8/8/4P3/4K3 w - - 0 1', 'e4', 'keeps the pawn on d7 from going to d5 safely', ['keeps the pawn on d7 from going to d6 safely', 'it can still go there']],
  ['keeps a piece out', '4k3/8/5n2/8/8/8/3P4/4K3 w - - 0 1', 'd3', 'keeps the knight on f6 out of e4', ['keeps the knight on f6 out of d5', 'it can still go there'], ['keeps the bishop on f6 out of e4', 'no such piece on that square']],
  ['makes a passed pawn', 'k7/8/8/3p4/4P3/8/8/K7 w - - 0 1', 'exd5', 'makes a passed pawn on d5', ['makes a passed pawn on e5', 'there is no passed pawn']],
  ['makes no passed pawn', 'k7/2p5/8/3p4/4P3/8/8/K7 w - - 0 1', 'exd5', 'goes to d5', ['makes a passed pawn on d5', 'there is no passed pawn']],
  ['pushes a passed pawn', 'k7/8/8/3P4/8/8/8/K7 w - - 0 1', 'd6', 'pushes the passed pawn to d6', ['pushes the passed pawn to d7', 'no pawn goes there'], ['makes a passed pawn on d6', 'it was a passed pawn before']],
  ['puts the rook on an open file', '4k3/pp3ppp/8/8/8/8/PP3PPP/R3K3 w - - 0 1', 'Rd1', 'puts the rook on the open d-file', ['puts the rook on the open e-file', 'no rook arrives there']],
  ['puts the rook on a closed file', '4k3/pp1p1ppp/8/8/8/8/PP3PPP/R3K3 w - - 0 1', 'Rd1', 'goes to d1', ['puts the rook on the open d-file', 'the file is not open']],
  ['puts the rook behind a passed pawn', 'k7/8/8/3P4/8/8/8/K3R3 w - - 0 1', 'Rd1', 'puts the rook behind the passed pawn on d5', ['puts the rook behind the passed pawn on d6', 'there is no passed pawn']],
  ['puts the rook in front of it', 'k7/8/8/3P4/8/8/8/K3R3 w - - 0 1', 'Re8+', 'gives check', ['puts the rook behind the passed pawn on d5', 'the rook is not behind it']],
  ['blocks a passed pawn', 'k7/8/8/8/3p4/8/8/K3N3 w - - 0 1', 'Nd3', 'blocks the passed pawn on d4', ['blocks the passed pawn on d5', 'there is no passed pawn']],
  ['does not block it', 'k7/8/8/8/3p4/8/8/K3N3 w - - 0 1', 'Nc2', 'goes to c2', ['blocks the passed pawn on d4', 'the moved piece is not in front of it']],
  ['clears the way', 'k7/8/3N4/3P4/8/8/8/K7 w - - 0 1', 'Nf5', 'clears the way for the passed pawn on d5', ['clears the way for the passed pawn on d4', 'there is no passed pawn']],
  ['clears nothing', 'k7/8/8/2NP4/8/8/8/K7 w - - 0 1', 'Ne4', 'goes to e4', ['clears the way for the passed pawn on d5', 'the moved piece was not in front of it']],
  ['frees from a pin', '4k3/8/8/8/1b6/2N5/8/4K3 w - - 0 1', 'Kf2', 'frees the knight on c3 from the pin', ['frees the bishop on c3 from the pin', 'no such piece on that square']],
  ['frees nothing', '4k3/8/8/8/1b6/2N5/8/4K3 w - - 0 1', 'Kd2', 'goes to d2', ['frees the knight on c3 from the pin', 'it is still pinned']],
  ['gives the king a way out', '3r2k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'h3', 'gives the king a way out on h2', ['gives the king a way out on g2', 'the king cannot go there'], ['gives the king a way out on f1', 'the king could go there before']],
  ['brings the king closer', LONE_KINGS, 'Kb2', 'brings the king closer to the centre', ['brings the king closer to the center', 'unknown wording']],
  ['brings the king no closer', LONE_KINGS, 'Kb1', 'goes to b1', ['brings the king closer to the centre', 'the king comes no closer']],
  ['supports a passed pawn', 'k7/8/8/3P4/8/8/8/K6R w - - 0 1', 'Rh5', 'supports the passed pawn on d5', ['supports the passed pawn on d6', 'there is no passed pawn'], ['support the passed pawn on d5', 'wrong form of a verb']],
  ['supports the square in front of it', 'k7/8/8/3P4/8/8/8/K6R w - - 0 1', 'Rh6', 'supports the passed pawn on d5'],
  ['supports no passed pawn', 'k7/8/8/3P4/8/8/8/K6R w - - 0 1', 'Rh2', 'goes to h2', ['supports the passed pawn on d5', 'the moved piece does not support it']],
  ['supported it before', 'k7/8/8/3P4/8/8/8/K2R4 w - - 0 1', 'Rd2', 'goes to d2', ['supports the passed pawn on d5', 'the moved piece supported it before']],
  ['a pawn does not support itself', 'k7/8/8/3P4/8/8/8/K2R4 w - - 0 1', 'd6', 'pushes the passed pawn to d6', ['supports the passed pawn on d6', 'that pawn has just moved']],
  ['a pawn that is not passed', 'k7/2p5/8/3P4/8/8/8/K6R w - - 0 1', 'Rh5', 'goes to h5', ['supports the passed pawn on d5', 'there is no passed pawn']],
  ['opens a path', START, 'e4', 'opens a path for the bishop on f1', ['opens a path for the rook on h1', 'it has no 3 squares more'], ['opens a path for the king on e1', 'this piece has no path'], ['opens a path for the bishop on d1', 'no such piece on that square']],
  ['opens a path for the queen', START, 'e3', 'opens a path for the queen on d1', ['opens a path for the bishop on c1', 'it has no 3 squares more']],
  ['opens no path by ending a pin', '4k3/8/8/8/1b6/2R5/8/4K3 w - - 0 1', 'Kf2', 'goes to f2', ['opens a path for the rook on c3', 'it has no 3 squares more']],
  ['the piece that moved has no new path', START.replace('PPPPPPPP', 'PPPPP1PP'), 'Nf3', 'brings the knight out', ['opens a path for the knight on f3', 'this piece has no path']],
  ['brings the king to a passed pawn', 'k7/8/8/3P4/8/8/8/K7 w - - 0 1', 'Kb2', 'brings the king closer to the passed pawn on d5', ['brings the king closer to the passed pawn on d4', 'there is no passed pawn']],
  ['brings the king to a passed pawn of the other side', 'k7/8/8/3p4/8/8/8/K7 w - - 0 1', 'Kb2', 'brings the king closer to the passed pawn on d5'],
  ['brings the king no closer to it', 'k7/8/8/3P4/8/8/8/K7 w - - 0 1', 'Kb1', 'goes to b1', ['brings the king closer to the passed pawn on d5', 'the king comes no closer']],
  ['offers a trade', '3qk3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'Qd1', 'offers to trade queens', ['offers to trade rooks', 'another piece moved'], ['offers to trade queen', 'unknown wording']],
  ['offers no trade', '3qk3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'Qb1', 'goes to b1', ['offers to trade queens', 'the two pieces cannot take each other']],
  ['blocks a check', '4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', 'Be3', 'blocks the check', ['takes the rook that gave check', 'it does not take that piece'], ['steps out of check', 'the king does not leave a check'], ['takes the piece giving check', 'unknown wording'], ['takes the king out of check', 'unknown wording']],
  ['takes the checker', '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'Kxe2', 'takes the rook that gave check', ['takes the bishop that gave check', 'it does not take that piece'], ['steps out of check', 'the king does not leave a check'], ['blocks the check', 'it blocks no check']],
  ['leaves a check', '4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', 'Kd1', 'steps out of check', ['blocks the check', 'it blocks no check'], ['step out of check', 'wrong form of a verb']],
  ['leaves no check', LONE_KINGS, 'Kb1', 'goes to b1', ['steps out of check', 'the king does not leave a check']],
  ['supports the other of the two squares', 'k7/8/8/3P3R/8/8/8/K7 w - - 0 1', 'Rh6', 'supports the passed pawn on d5'],
  ['supports a piece', 'k7/8/8/8/3N4/8/8/K6R w - - 0 1', 'Rh4', 'protects the knight on d4', ['supports the knight on d4', 'unknown wording'], ['protects the bishop on d4', 'no such piece on that square'], ['supports the passed pawn on d4', 'there is no passed pawn']],
  ['supports a pawn that is not passed', '4k3/3p4/8/8/3P4/8/8/4K2R w - - 0 1', 'Rh4', 'protects the pawn on d4', ['supports the pawn on d4', 'unknown wording'], ['supports the passed pawn on d4', 'there is no passed pawn']],
  ['supports no piece', 'k7/8/8/8/3N4/8/8/K6R w - - 0 1', 'Rh2', 'goes to h2', ['protects the knight on d4', 'it has no new protection']],
  ['supported the piece before', 'k7/8/8/8/3N3R/8/8/K7 w - - 0 1', 'Rg4', 'goes to g4', ['protects the knight on d4', 'it was not attacked before']],
  ['makes room for a bishop', START, 'g3', 'makes room for the bishop on g2', ['makes room for the bishop on h3', 'the pawn did not stand there'], ['makes room for the knight on g2', 'unknown wording']],
  ['makes room for no bishop', START, 'h3', 'goes to h3', ['makes room for the bishop on h2', 'no bishop on its first square can go there']],
  ['makes no room with a piece', START, 'Nf3', 'goes to f3', ['makes room for the bishop on g1', 'the pawn did not stand there']],
  ['makes room for a bishop that is out already', '4k3/8/8/8/8/3B4/4P3/4K3 w - - 0 1', 'e4', 'goes to e4', ['makes room for the bishop on e2', 'no bishop on its first square can go there']],
  ['connects the rooks', '6k1/8/8/8/8/8/5PPP/R2Q1RK1 w - - 0 1', 'Qd3', 'connects the rooks', ['connect the rooks', 'wrong form of a verb']],
  ['connects the rooks by castling', '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'O-O', 'connects the rooks'],
  ['a bishop stays between the rooks', '6k1/8/8/8/8/8/5PPP/R1BQ1RK1 w - - 0 1', 'Qd3', 'goes to d3', ['connects the rooks', 'the rooks are not connected']],
  ['the rooks were connected', '6k1/8/8/8/8/8/5PPP/R4RK1 w - - 0 1', 'Rfe1', 'goes to e1', ['connects the rooks', 'the rooks were connected before']],
  ['doubles the rooks', '6k1/5ppp/8/8/8/8/3R1PPP/R5K1 w - - 0 1', 'Rad1', 'doubles the rooks on the d-file', ['doubles the rooks on the a-file', 'the rooks are not doubled there']],
  ['does not double the rooks', '6k1/5ppp/8/8/8/3R4/3P1PPP/R5K1 w - - 0 1', 'Rd1', 'goes to d1', ['doubles the rooks on the d-file', 'the rooks are not doubled there']],
  ['the rooks were doubled', '6k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', 'Rd3', 'goes to d3', ['doubles the rooks on the d-file', 'the rooks were doubled before']],
  ['a half-open file', '4k3/pp1p1ppp/8/8/8/8/PP3PPP/R3K3 w - - 0 1', 'Rd1', 'puts the rook on the half-open d-file', ['puts the rook on the half-open e-file', 'no rook arrives there'], ['puts the rook on the open d-file', 'the file is not open']],
  ['a half-open file by castling', '4k3/5p2/8/8/8/8/6PP/4K2R w K - 0 1', 'O-O', 'puts the rook on the half-open f-file'],
  ['a file that is quite open', '4k3/pp3ppp/8/8/8/8/PP3PPP/R3K3 w - - 0 1', 'Rd1', 'goes to d1', ['puts the rook on the half-open d-file', 'the file is not half-open']],
  ['a file with an own pawn', '4k3/pp1p1ppp/8/8/3P4/8/PP3PPP/R3K3 w - - 0 1', 'Rd1', 'protects the pawn on d4', ['puts the rook on the half-open d-file', 'the file is not half-open']],
  ['lines up', '3q3k/8/3n4/8/8/8/6K1/R7 w - - 0 1', 'Rd1', 'lines up with the queen on d8', ['lines up with the king on h8', 'it does not line up with it'], ['lines up with the knight on d6', 'it is no queen or king'], ['line up with the queen on d8', 'wrong form of a verb']],
  ['lines up with a king', '6k1/5p2/8/8/8/8/8/K4B2 w - - 0 1', 'Bc4', 'lines up with the king on g8'],
  ['two pieces between', '3q3k/3p4/3n4/8/8/8/6K1/R7 w - - 0 1', 'Rd1', 'goes to d1', ['lines up with the queen on d8', 'it does not line up with it']],
  ['no piece between', '3q3k/8/8/8/8/8/6K1/R7 w - - 0 1', 'Rd1', 'goes to d1', ['lines up with the queen on d8', 'it does not line up with it']],
  ['lined up before', '3q3k/8/3n4/8/8/8/6K1/3R4 w - - 0 1', 'Rd2', 'goes to d2', ['lines up with the queen on d8', 'it lined up with it before']],
];

describe('what a move does', () => {
  it.each(CLAUSES)('%s', (name, fen, san, truth, ...cases) => {
    const extra = cases.find(item => !Array.isArray(item)) ?? {}, move = position(fen, san, extra);
    expect(check(move, 'fact', `This ${truth}.`)).toEqual({ ok: true, claims: 2, problems: [] });
    for (const [clause, reason] of cases.filter(Array.isArray)) expect(reasons(move, 'fact', `This ${clause}.`), clause).toEqual([reason]);
  });
});

// Every clause of the list above again, as the second of two: the same truth and the same reasons.
const ING = { takes: 'taking', trades: 'trading', wins: 'winning', forces: 'forcing', gives: 'giving', attacks: 'attacking', forks: 'forking', pins: 'pinning', opens: 'opening', traps: 'trapping', protects: 'protecting', moves: 'moving', brings: 'bringing', castles: 'castling', lets: 'letting', puts: 'putting', keeps: 'keeping', makes: 'making', pushes: 'pushing', blocks: 'blocking', clears: 'clearing', frees: 'freeing', supports: 'supporting', offers: 'offering', turns: 'turning', goes: 'going', connects: 'connecting', doubles: 'doubling', lines: 'lining', steps: 'stepping' };
describe('what a move does, as the second clause', () => {
  it.each(CLAUSES)('%s', (name, fen, san, truth, ...cases) => {
    const move = position(fen, san, cases.find(item => !Array.isArray(item)) ?? {}), first = `This goes to ${move.before.played.slice(2, 4)}`;
    const forms = clause => [`${first}, and it ${clause}.`, `${first}, which also ${clause}.`, `${first}, ${clause.replace(/^\w+/, verb => ING[verb])}.`];
    for (const text of forms(truth)) expect(reasons(move, 'fact', text), text).toEqual(truth.startsWith('goes') ? ['the same clause twice'] : []);
    for (const [clause, reason] of cases.filter(item => Array.isArray(item) && ING[item[0].split(' ')[0]])) for (const text of forms(clause)) expect(reasons(move, 'fact', text), text).toEqual([reason]);
  });
});

const FREE_WHITE_KNIGHT = 'r1bqkbnr/pppp1ppp/8/4N3/8/8/PPP1PPPP/RNBQKB1R b KQkq - 0 4';
describe('two clauses in one sentence', () => {
  const out = position(FREE_WHITE_KNIGHT, 'Bd6', { user: null }), pawn = position(LOOSE_PAWN, 'Nc3');
  const checked = position(QUEEN_CHECK, 'Nxc4', { best: ['O-O'], reply: ['Qa4+'], label: 'mistake' });
  it('joins them in every way of the README', () => {
    for (const text of ['Black brings the bishop out, attacking the unprotected knight on e5.', 'Black brings the bishop out, which also attacks the knight on e5, which nothing protects.', 'The bishop attacks the knight on e5, and it goes to d6.', 'Bd6 brings the bishop out, attacking the knight on e5.']) expect(reasons(out, 'fact', text), text).toEqual([]);
    expect(reasons({ ...out, user: 'b' }, 'fact', 'You bring the bishop out, attacking the unprotected knight on e5.')).toEqual([]);
    expect(reasons({ ...out, user: 'b' }, 'fact', 'You brings the bishop out, attacking the unprotected knight on e5.')).toEqual(['wrong form of a verb']);
  });
  it('refuses a false second clause and other ways to join', () => {
    expect(reasons(out, 'fact', 'Black brings the bishop out, attacking the unprotected pawn on e5.')).toEqual(['no such piece on that square']);
    expect(reasons(out, 'fact', 'Black brings the bishop out, attacking the pawn on h2.')).toEqual(['the moved piece does not attack it']);
    expect(reasons(out, 'fact', 'Black brings the bishop out with check.')).toEqual(['it is not check']);
    expect(reasons(out, 'fact', 'Black brings the bishop out, which also attack the knight on e5.')).toEqual(['wrong form of a verb']);
    expect(reasons(out, 'fact', 'This goes to d6, going to d6.')).toEqual(['the same clause twice']);
    for (const text of ['Black brings the bishop out, attacks the knight on e5.', 'Black brings the bishop out attacking the knight on e5.', 'Black brings the bishop out, and attacks the knight on e5.', 'Black brings the bishop out, also attacking the knight on e5.', 'Black brings the bishop out, attacking the knight on e5, going to d6.', 'Bringing the bishop out, this attacks the knight on e5.', 'Black bringing the bishop out.']) expect(reasons(out, 'fact', text), text).toEqual(['unknown wording']);
  });
  it('lets only ", and it" follow "which nothing protects"', () => {
    const first = 'This attacks the pawn on d5, which nothing protects', only = ['only ", and it" may follow "which nothing protects"'];
    expect(reasons(pawn, 'fact', `${first}, and it brings the knight out.`)).toEqual([]);
    for (const rest of [', bringing the knight out', ', which also brings the knight out', ' with check']) expect(reasons(pawn, 'fact', `${first}${rest}.`), rest).toEqual(only);
    expect(reasons(position(LOOSE_PAWN, 'a3', { best: ['Nc3'], label: 'mistake' }), 'C', 'Nc3 was better: it attacks the pawn on d5, which nothing protects, and brings the knight out.')).toEqual(only);
  });
  it('joins them for a reply', () => {
    for (const text of ['After this, White can play Qa4+, which attacks the knight on c4 with check.', 'Now Qa4+ attacks the knight on c4 with check.', 'Now Qa4+ gives check, attacking the knight on c4.', 'Now White can play Qa4+, which gives check, and attacks the knight on c4.', 'Now White can play Qa4+, which gives check, and it attacks the knight on c4.']) expect(reasons(checked, 'B', text), text).toEqual([]);
    expect(reasons(checked, 'B', 'Now Qa4+ gives check, attacking the bishop on c4.')).toEqual(['no such piece on that square']);
    expect(reasons(checked, 'B', 'Now Qa4+ gives check with check.')).toEqual(['the same clause twice']);
    expect(reasons(checked, 'B', 'Now Qa4+ gives check, and attacks the knight on c4.')).toEqual(['unknown wording']);
  });
  it('joins them for the better move, another move and what follows', () => {
    const better = position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake', special: 'miss' });
    expect(reasons(better, 'C', 'Qxb4 was better: it takes the knight on b4 for free, winning a piece.')).toEqual([]);
    expect(reasons(better, 'C', 'Qxb4 was better: it takes the knight on b4 for free, winning a rook.')).toEqual(['it does not win that much']);
    expect(reasons(better, 'C', 'You missed a chance: Qxb4 takes the knight on b4, which also wins a knight.')).toEqual([]);
    expect(reasons(better, 'C', 'You missed a chance: Qxb4 takes the knight on b4 with check.')).toEqual(['it is not check']);
    const other = position(GREAT, 'e3', { label: 'great', others: ['Nc3', 'Qxd4'] });
    expect(reasons(other, 'fact', 'If you play Nc3 instead, Black can play Qxd4, which takes the pawn on d4, offering to trade queens.')).toEqual([]);
    expect(reasons(other, 'fact', 'If you play Nc3 instead, Black can play Qxd4, which takes the pawn on d4, offering to trade rooks.')).toEqual(['another piece moved']);
    const next = position(FREE_WHITE_KNIGHT, 'Bd6', { best: ['h5'], reply: ['g3', 'Bxe5'], label: 'excellent' });
    expect(reasons(next, 'fact', 'If White plays g3, you can play Bxe5, which takes the knight on e5 for free, winning a piece.')).toEqual([]);
    expect(reasons(next, 'fact', 'If White plays g3, you can play Bxe5, which takes the knight on e5 for free with check.')).toEqual(['it is not check']);
  });
  it('names a passed pawn without its square only beside a move', () => {
    const push = position(PASSED, 'd6'), make = position('k7/8/8/3p4/4P3/8/8/K7 w - - 0 1', 'exd5'), not = ['without its square the passed pawn needs a named move'];
    expect(reasons(push, 'fact', 'd6 pushes the passed pawn.')).toEqual([]); expect(reasons(push, 'fact', 'This pushes the passed pawn.')).toEqual(not);
    expect(reasons(make, 'fact', 'exd5 takes the pawn on d5, making a passed pawn.')).toEqual([]); expect(reasons(make, 'fact', 'You take the pawn on d5, making a passed pawn.')).toEqual(not);
    expect(reasons(push, 'fact', 'd6 makes a passed pawn.')).toEqual(['it was a passed pawn before']); expect(reasons(make, 'fact', 'exd5 pushes the passed pawn.')).toEqual(['no pawn goes there']);
    expect(reasons(position(PASSED, 'Kb1', { best: ['d6'], label: 'mistake' }), 'C', 'd6 was better: it pushes the passed pawn.')).toEqual([]);
  });
  it('knows "It also" only after a sentence about the played move', () => {
    const move = position(FREE_KNIGHT, 'Nxe5'), first = 'This takes the knight on e5 for free.', none = 'no sentence about the played move before it';
    expect(reasons(move, 'fact', first, 'It also wins a piece.')).toEqual([]);
    expect(reasons(move, 'fact', first, 'It also wins a rook.')).toEqual(['it does not win that much']);
    expect(reasons(move, 'fact', first, 'It also win a piece.')).toEqual(['wrong form of a verb']);
    expect(reasons(move, 'fact', 'It also wins a piece.')).toEqual([none]);
    expect(reasons(move, 'fact', first, 'It also takes the knight on e5 for free.')).toEqual(['the same clause twice']);
    expect(reasons(move, 'fact', first, 'It also wins a piece.', 'It also goes to e5.')).toEqual([none]);
    expect(reasons(move, 'fact', 'This takes the bishop on e5.', 'It also wins a piece.')).toEqual(['no such piece on that square', none]);
    expect(reasons(position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake' }), 'C', 'Qxb4 was better.', 'It also wins a piece.')).toEqual(['not allowed at this level']);
  });
});

// A knight that a king walks to and takes in eight moves.
const KNIGHT_CORNER = '6k1/5ppp/8/8/8/7P/5PP1/N5K1 w - - 0 1';
const WALK = ['Kf8', 'Kg1', 'Ke7', 'Kf1', 'Kd6', 'Kg1', 'Kc5', 'Kf1', 'Kb4', 'Kg1', 'Kc3', 'Kf1', 'Kb2', 'Kg1', 'Kxa1'];
const OPEN_KING = '6k1/5pp1/8/8/5p2/6P1/5P2/6K1 w - - 0 1';
const LOST_QUEEN = '3r2k1/5ppp/8/8/8/3Q4/5PPP/6K1 w - - 0 1';
const MATE_LINE = { reply: ['Kc7', 'Rg7+', 'Kb8', 'Rh8#'], lost: 'w' };
const PROMOTES = 'k7/4P3/8/8/8/8/3p4/K7 w - - 0 1';
const PASSED = 'k7/8/8/3P4/8/8/8/K7 w - - 0 1';
// The knight on c3 protects the rook on d1. It is traded, and then the rook is lost.
const TRADED_KNIGHT = 'r2r2k1/5ppp/8/8/1b6/2N5/1P3PPP/3R2K1 w - - 0 1';
const ROOKS = '8/3k4/8/6RR/8/8/8/K7 b - - 0 1';
const REPLY_TO_NE6 = { label: 'brilliant', offer: { square: 'e6', piece: 'n', take: 'd7e6' }, reply: ['d6', 'Nxd8'] };

// For every sentence: a position, the level, a comment that is true, and comments with one false detail.
// The sentence under test is the last of its comment.
const SENTENCES = [
  ['you and it', position(FREE_KNIGHT, 'Nxe5'), 'fact', 'You take the knight on e5 for free, and it wins a piece.', ['White takes the knight on e5 for free.', 'the reader is "you"'], ['Black takes the knight on e5 for free.', 'wrong side'], ['You takes the knight on e5 for free.', 'wrong form of a verb'], ['You take the knight on e5 for free, and it win a piece.', 'wrong form of a verb']],
  ['White, for another reader', position(FREE_KNIGHT, 'Nxe5', { user: 'b' }), 'fact', 'White takes the knight on e5 for free.', ['White take the knight on e5 for free.', 'wrong form of a verb'], ['You take the knight on e5 for free.', 'wrong side']],
  ['a piece of a side', position(FREE_KNIGHT, 'Nxe5', { user: null }), 'fact', "White takes Black's knight on e5.", ["White takes White's knight on e5.", 'wrong side'], ['White takes your knight on e5.', 'wrong side']],
  ['The piece', position(LOOSE_PAWN, 'Nc3'), 'fact', 'The knight attacks the pawn on d5, which nothing protects.', ['The bishop attacks the pawn on d5, which nothing protects.', 'another piece moved']],
  ['From a square', position(LOOSE_PAWN, 'Nc3'), 'fact', 'From c3 the knight attacks the pawn on d5.', ['From b1 the knight attacks the pawn on d5.', 'the piece stands on another square'], ['From c3 the bishop attacks the pawn on d5.', 'another piece moved']],
  ['the move by name', position(LOOSE_PAWN, 'Nc3'), 'fact', 'Nc3 attacks the pawn on d5.', ['Nbc3 attacks the pawn on d5.', 'another move, or wrong notation'], ['Nc3+ attacks the pawn on d5.', 'another move, or wrong notation']],
  ['a pawn move by name', position(GREAT, 'e3'), 'fact', 'e3 protects the pawn on d4.', ['E3 protects the pawn on d4.', 'unknown wording']],
  ['an outpost', position('4k3/5ppp/8/8/4P3/2N5/8/4K3 w - - 0 1', 'Nd5'), 'fact', 'The knight on d5 is protected by a pawn, and no pawn can attack it.', ['The pawn on e4 is protected by a pawn, and no pawn can attack it.', 'it is not the moved piece']],
  ['no outpost', position('4k3/2p2ppp/8/8/4P3/2N5/8/4K3 w - - 0 1', 'Nd5'), 'fact', 'This goes to d5.', ['The knight on d5 is protected by a pawn, and no pawn can attack it.', 'a pawn can attack it']],
  ['the king behind pawns', position(ITALIAN, 'O-O'), 'fact', 'The king now stands behind the pawns on f2, g2 and h2.', ['The king now stands behind the pawns on f2, g2 and h3.', 'no such pawn in front of the king'], ['The king now stands behind the pawns on f2 and f2.', 'the same pawn twice']],
  ['Checkmate', position(BACK_RANK, 'Qd8#'), 'fact', 'Checkmate.', ['This is checkmate.', 'unknown wording']],
  ['no mate', position(BACK_RANK, 'Qd7'), 'fact', 'This goes to d7.', ['Checkmate.', 'it is not mate']],
  ['can force mate', position('8/3k4/8/6RR/8/8/8/K7 w - - 0 1', 'Rh6', MATE_LINE), 'fact', 'You can force mate, in 2 moves at most.', ['You can force mate, in 3 moves at most.', 'wrong number of moves to mate'], ['Black can force mate.', 'wrong side']],
  ['cannot force mate', position('8/3k4/8/6RR/8/8/8/K7 w - - 0 1', 'Rh6', { ...MATE_LINE, reply: ['Kc7', 'Rg7+'] }), 'fact', 'This goes to h6.', ['You can force mate.', 'the line does not end in mate']],
  ['a threat', position(BACK_RANK, 'h3', { threatAfter: ['Qd8#'] }), 'fact', 'The threat is Qd8#, which gives check.', ['The threat is Qd8+, which gives check.', 'another move, or wrong notation'], ['The threat is Ra8+.', 'another move, or wrong notation'], ['The threat is Qd8#, which castles.', 'it is not castling']],
  ['no threat', position(BACK_RANK, 'h3', { threatAfter: ['Qd2'] }), 'fact', 'This goes to h3.', ['The threat is Qd2.', 'it does not threaten anything']],
  ['a stopped threat', position('6k1/5ppp/r7/8/8/8/1P3PPP/6K1 w - - 0 1', 'h3', { threatBefore: ['Ra1#'] }), 'fact', 'Black was threatening Ra1#, and this stops it.', ['Black were threatening Ra1#, and this stops it.', 'wrong form of a verb'], ['Black was threatening Ra1+, and this stops it.', 'another move, or wrong notation'], ['You were threatening Ra1#, and this stops it.', 'wrong side']],
  ['a threat that is still there', position('6k1/5ppp/r7/8/8/8/1P3PPP/6K1 w - - 0 1', 'b3', { threatBefore: ['Ra1#'] }), 'fact', 'This goes to b3.', ['Black was threatening Ra1#, and this stops it.', 'it is still a threat']],
  ['a won ending', position('8/4k3/8/4K3/4P3/8/8/8 w - - 0 1', 'Kd5'), 'fact', 'This goes to d5.', ['This ending is won for you with best play.', 'it is a draw'], ['This ending is a draw with best play', 'no full stop', 'unknown wording']],
  ['a drawn ending', position('8/4k3/8/4K3/4P3/8/8/8 w - - 0 1', 'Kd5'), 'fact', 'This ending is a draw with best play.'],
  ['the king in front of its pawn', position('4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', 'Ke6'), 'fact', 'This ending is won for you with best play.', ['This ending is won for Black with best play.', 'wrong side'], ['This ending is a draw with best play.', 'it is not a draw']],
  ['an ending that cannot be tested', position('4k3/8/8/4K3/4P3/8/7R/8 w - - 0 1', 'Ke6'), 'fact', 'This goes to e6.', ['This ending is won for you with best play.', 'this ending cannot be tested']],

  ['still wins', position(BACK_RANK, 'h3', { best: ['Qd8#'], reply: ['g6', 'Qd8+', 'Kg7'], won: 'w' }), 'fact', 'This still wins, but Qd8# was quicker: it gives check.', ['This still wins, but Ra8+ was quicker.', 'another move, or wrong notation'], ['This still wins, but Qd8# was quicker: it castles.', 'it is not castling']],
  ['a pawn that runs', position('8/8/8/3k4/7r/7p/8/7K b - - 9 57', 'Ke4', { best: ['h2', 'Kg2', 'h1=Q+', 'Kg3'], reply: ['Kh2'], label: 'good', won: 'b' }), 'fact', 'This still wins, but h2 was quicker: the pawn becomes a queen in two moves.', ['This still wins, but h2 was quicker: the pawn becomes a queen in three moves.', 'the pawn does not become a queen then']],
  ['what follows the better move', position('5rk1/p2n1ppp/1q3n2/8/3N4/2P2Q2/b1P3PP/2KR1B1R w - - 0 17', 'c4', { best: ['Bd3', 'Qa5', 'Nf5', 'Ne5'], reply: ['Qb1+'], label: 'blunder' }), 'C', 'After Bd3, you could go on with Nf5, which goes to f5.', ['After Bd3, you could go on with Nf5, which gives check.', 'it is not check'], ['After Bd3, you could go on with Nb5, which goes to b5.', 'another move, or wrong notation']],
  ['what follows a sound move', position('r1bqkbnr/pppp1ppp/8/4N3/8/8/PPP1PPPP/RNBQKB1R b KQkq - 0 4', 'Bd6', { best: ['h5'], reply: ['g3', 'Bxe5'], label: 'excellent' }), 'fact', 'If White plays g3, you can play Bxe5, which takes the knight on e5 for free.', ['If White plays g3, you can play Bxe5, which takes the pawn on e5.', 'no such piece on that square'], ['If White play g3, you can play Bxe5, which goes to e5.', 'wrong form of a verb']],
  ['a piece that is left', position('r3nr2/1ppqbpkp/2n4B/1p1pP3/3P4/2N2P1P/PPPQ4/2KR4 b - - 1 16', 'Kh8', { reply: ['Rg1'], label: 'best', special: 'brilliant', offer: { square: 'f8', piece: 'r', take: 'h6f8' } }), 'fact', 'You leave the rook on f8 to be taken.', ['You leave the bishop on f8 to be taken.', 'no such piece on that square'], ['You leave the queen on d7 to be taken.', 'it cannot be taken'], ['You leaves the rook on f8 to be taken.', 'wrong form of a verb']],
  ['does not win', position('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'Re1', { best: ['Rd8#'], reply: ['g6', 'Re8+', 'Kg7', 'Re1', 'h5'], won: 'w' }), 'fact', 'This still wins, but Rd8# was quicker.'],
  ['wins no longer', position('6k1/5ppp/8/8/8/8/r4PPP/3R2K1 w - - 0 1', 'Rb1', { best: ['Rd8#'], reply: ['g6'], won: 'w' }), 'fact', 'This goes to b1.', ['This still wins, but Rd8# was quicker.', 'it is not won now']],
  ['just as good', position(ITALIAN, 'O-O', { best: ['c3', 'Nf6'], label: 'excellent' }), 'fact', 'c3 was just as good, and goes to c3.', ['Nc3 was just as good.', 'another move, or wrong notation'], ['c3 was just as good, and goes to c4.', 'it goes to another square']],
  ['a little better', position(ITALIAN, 'O-O', { best: ['c3', 'Nf6'], label: 'inaccuracy' }), 'C', 'c3 was a little better: it goes to c3.', ['c3 was a little better, and goes to c3.', 'wrong label for this sentence'], ['c3 was better.', 'wrong label for this sentence']],

  ['loses an amount', position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4', 'exd4', 'Qxg4'], label: 'blunder' }), 'A', 'This loses a piece: White can play Bxd4.', ['This loses the queen: White can play Bxd4.', 'the line does not show this loss'], ['This loses a piece: White can play Qxg4.', 'another move, or wrong notation'], ['This loses piece.', 'unknown wording']],
  ['loses an amount, by the reply alone', position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4'], label: 'blunder' }), 'A', 'This loses a piece.', ['This loses a rook.', 'the line does not show this loss']],
  ['loses a named piece', position(LOST_BISHOP, 'b4', { best: ['Bd5'], reply: ['Rf6', 'Ne4', 'Rf1+', 'Kd2', 'Kxb7'], label: 'mistake' }), 'A', 'This loses the bishop on b7.', ['This loses the knight on d6.', 'it is not taken in the line'], ['This loses the knight on b7.', 'no such piece on that square']],
  ['a piece that is only traded', position('rnbqkbnr/ppp2ppp/8/4p3/4P3/8/PPP2PPP/RNBQKBNR w KQkq - 0 4', 'a3', { best: ['Qxd8+'], reply: ['Qxd1+', 'Kxd1', 'Nf6'], label: 'inaccuracy' }), 'A', 'This goes to a3.', ['Black can take the queen on d1 with Qxd1+.', 'there is no such capture'], ['This loses the queen on d1.', 'it is taken back']],
  ['can take one or the other', position(TWO_FREE, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4'], label: 'blunder' }), 'A', 'White can take the knight on d4 with Bxd4, or the bishop on g4 with Qxg4.', ['White can take the knight on d4 with Bxd4, or the knight on g4 with Qxg4.', 'there is no such capture'], ['White can take the knight on d4 with cxd5.', 'there is no such capture'], ['White can take the knight on d4 with Bxd4+.', 'there is no such capture']],
  ['attacks, and then takes', position(LOST_BISHOP, 'b4', { best: ['Bd5'], reply: ['Rf6', 'Ne4', 'Rf1+', 'Kd2', 'Kxb7'], label: 'mistake' }), 'A', 'Rf6 attacks the knight on d6, and then Black can take the bishop on b7.', ['Rf6 attacks the bishop on b7, and then Black can take the bishop on b7.', 'the moved piece does not attack it'], ['Rf6 attacks the knight on d6, and then Black can take the pawn on b4.', 'there is no such capture'], ['Rf8 attacks the knight on d6, and then Black can take the bishop on b7.', 'another move, or wrong notation']],
  ['missed a capture', position(MISS, 'c4', { best: ['Qxb4'], reply: ['Nxd3', 'Qxd3'], label: 'mistake', special: 'miss' }), 'A', 'You missed Qxb4, taking the knight, which nothing protected.', ['You missed Qxb4, taking the bishop, which nothing protected.', 'it takes another piece'], ['You missed Bxh7+, taking the pawn.', 'another move, or wrong notation']],
  ['missed a protected piece', position(MISS.replace('pppb1ppp', 'p1pb1ppp').replace('3p4', 'p2p4'), 'c4', { best: ['Qxb4'], label: 'mistake', special: 'miss' }), 'A', 'You missed Qxb4, taking the knight.', ['You missed Qxb4, taking the knight, which nothing protected.', 'it was protected'], ['The knight on b4 was free: you could play Qxb4.', 'it was protected']],
  ['would have won', position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake', special: 'miss' }), 'A', 'Qxb4 would have won a piece.', ['Qxb4 would have won a rook.', 'it does not win that much'], ['Qxb4 would have won an piece.', 'unknown wording']],
  ['was free', position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake', special: 'miss' }), 'A', 'The knight on b4 was free: you could play Qxb4.', ['The bishop on b4 was free: you could play Qxb4.', 'no such piece on that square'], ['The knight on b4 was free: Black could play Qxb4.', 'wrong side']],
  ['can no longer be taken', position('4k3/8/8/8/1n6/8/3Q1P2/3BK3 w - - 0 1', 'Be2', { best: ['Qxb4'], reply: ['Nd5'], label: 'blunder' }), 'A', 'Now Black can go on with Nd5.', ['Now it can no longer be taken.', '"it" is not a piece of the other side'], ['Now Black can go on with Nc6.', 'another move, or wrong notation']],
  ['allows a mate in one', position('rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2', 'g4', { best: ['e4'], reply: ['Qh4#'], label: 'blunder', lost: 'b' }), 'A', 'This allows Qh4#.', ['This allows Qg5.', 'it is not mate'], ['This allows Qh4+.', 'wrong notation or an illegal move']],
  ['allows mate', position('rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2', 'g4', { best: ['e4'], reply: ['Qh4#'], label: 'blunder', lost: 'b' }), 'A', 'This allows mate in 1: Qh4#.', ['This allows mate in 2: Qh4#.', 'wrong number of moves to mate']],
  ['had mate', position(MATE_IN_TWO, 'Rab2', { best: ['Qxd3+', 'cxd3', 'Rb1#'], reply: ['Qxc7'], won: 'b', label: 'blunder', special: 'miss' }), 'A', 'You had mate in 2: Qxd3+ cxd3 Rb1#.', ['You had mate in 3: Qxd3+ cxd3 Rb1#.', 'wrong number of moves to mate'], ['You had mate in 2: Qxd3+ cxd3 Rb2#.', 'not the moves of the line'], ['White had mate in 2: Qxd3+ cxd3 Rb1#.', 'wrong side']],
  ['missed a mate in one', position('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'a6', { best: ['Qh4#'], won: 'b', label: 'blunder' }), 'A', 'You missed Qh4#.', ['You missed Qh4.', 'another move, or wrong notation'], ['White missed Qh4#.', 'wrong side']],
  ['lets a side repeat', position(LONE_KINGS, 'Kb1', { best: ['Kb2'], reply: ['Kb8', 'Ka1', 'Ka8'], label: 'inaccuracy' }), 'A', 'This lets Black draw by repeating moves.', ['This lets White draw by repeating moves.', 'wrong side'], ['You could have drawn by repeating moves.', 'the line does not repeat a position']],
  ['repeats a position of the game', position(LONE_KINGS, 'Kb1', { best: ['Kb2', 'Kb8'], reply: ['Kb8'], label: 'inaccuracy', history: ['1k6/8/8/8/8/8/1K6/8 w - - 5 9'] }), 'A', 'You could have drawn by repeating moves.', ['This lets Black draw by repeating moves.', 'the line does not repeat a position']],
  ['stalemate', position('k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', 'Qc7', { best: ['Qc8#'], label: 'blunder' }), 'A', 'This is stalemate, a draw.', ['This leaves too little material to win, a draw.', 'there is enough material']],
  ['too little material', position('k7/8/1Kr5/8/8/8/8/8 w - - 0 1', 'Kxc6', { best: ['Kxc6'], label: 'blunder' }), 'A', 'This leaves too little material to win, a draw.', ['This is stalemate, a draw.', 'it is not stalemate']],

  ['can play', position(QUEEN_CHECK, 'Nxc4', { best: ['O-O'], reply: ['Qa4+', 'Bd7', 'Qxc4'], label: 'mistake' }), 'B', 'After this, White can play Qa4+, which gives check and attacks the knight on c4.', ['After this, White can play Qa4+, which gives check and attacks the bishop on c4.', 'no such piece on that square'], ['After this, White can play Qa4, which gives check.', 'another move, or wrong notation'], ['After this, you can play Qa4+, which gives check.', 'wrong side'], ['Then White can play Qa4+, which gives check.', 'unknown wording']],
  ['the reply', position(QUEEN_CHECK, 'Nxc4', { best: ['O-O'], reply: ['Qa4+'], label: 'mistake' }), 'B', 'Now Qa4+ gives check and attacks the knight on c4.', ['Now Qa4+ gives check and attacks the pawn on a7, which nothing protects.', 'it is protected'], ['Now Qa4+ gives check and forks the knight on c4 and the pawn on h7.', 'the moved piece does not attack it']],
  ['three checks', position(THREE_CHECKS, 'c4', { best: ['Kd2'], reply: ['Qb1+', 'Kd2', 'Qb4+', 'c3', 'Qb2+'], label: 'blunder' }), 'B', 'Now Black can give three checks in a row: Qb1+, Qb4+ and Qb2+.', ['Now Black can give three checks in a row: Qb1+, Qb4+ and Qb2.', 'another move, or wrong notation'], ['Now Black can give two checks in a row: Qb1+, Qb4+ and Qb2+.', 'unknown wording']],
  ['two checks', position(THREE_CHECKS, 'c4', { best: ['Kd2'], reply: ['Qb1+', 'Kd2', 'Qb4+'], label: 'blunder' }), 'B', 'Now Black can give two checks in a row: Qb1+ and Qb4+.', ['Now Black can give two checks in a row: Qb4+ and Qb1+.', 'another move, or wrong notation']],
  ['fewer pawns', position('6k1/5ppp/p7/8/8/P7/5PPP/6K1 w - - 0 1', 'g4', { best: ['a4', 'a5', 'g3', 'g6'], reply: ['a5', 'a4', 'g6'], label: 'mistake' }), 'B', 'After this, your king has fewer pawns in front of it than after a4.', ['After this, your king has fewer pawns in front of it than after g4.', 'another move, or wrong notation'], ["After this, Black's king has fewer pawns in front of it than after a4.", 'wrong side']],
  ['more open files', position(OPEN_KING, 'gxf4', { best: ['g4', 'Kf8', 'Kg2', 'Ke7'], reply: ['g6', 'Kg2', 'Kf8'], label: 'mistake' }), 'B', 'Now there are more open files next to your king than after g4.', ['Now your pieces have fewer safe squares than after g4.', 'the lines do not differ in this']],
  ['no difference', position(OPEN_KING, 'g4', { best: ['gxf4', 'g6', 'Kg2', 'Kf8'], reply: ['Kf8', 'Kg2', 'Ke7'], label: 'mistake' }), 'B', 'Now Kf8 goes to f8.', ['Now there are more open files next to your king than after gxf4.', 'the lines do not differ in this'], ['Now your king has fewer pawns in front of it than after gxf4.', 'the lines do not differ in this']],
  ['fewer safe squares', position(LOST_QUEEN, 'f3', { best: ['Qc2', 'Kf8', 'f3', 'Ke7'], reply: ['Rxd3', 'Kf2', 'Kf8'], label: 'blunder' }), 'B', 'Now your pieces have fewer safe squares than after Qc2.', ['Now your piece have fewer safe squares than after Qc2.', 'unknown wording']],
  ['a piece lost later', position(KNIGHT_CORNER, 'Kf1', { best: ['Nc2'], levels: [WALK, WALK], label: 'mistake' }), 'B', 'A few moves later in the best line, a piece is lost.', ['A few moves later in the best line, a rook is lost.', 'unknown wording']],
  ['a piece not lost at one level', position(KNIGHT_CORNER, 'Kf1', { best: ['Nc2'], reply: ['Kf8'], levels: [WALK, WALK.slice(0, 10)], label: 'mistake' }), 'B', 'Now Kf8 goes to f8.', ['A few moves later in the best line, a piece is lost.', 'no piece is lost at the end of both lines']],

  ['was better', position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake' }), 'C', 'Qxb4 was better: it takes the knight on b4 for free, and wins a piece.', ['Qxb4 was much better: it wins a piece.', 'wrong label for this sentence'], ['Qxb4 was better: it wins a rook.', 'it does not win that much'], ['Qb4 was better.', 'another move, or wrong notation']],
  ['was much better', position(MISS, 'c4', { best: ['Qxb4'], label: 'blunder' }), 'C', 'Qxb4 was much better.', ['Qxb4 was a little better.', 'wrong label for this sentence']],
  ['keeps a piece safe', position(LOST_BISHOP, 'b4', { best: ['Bd5', 'Rf6', 'Ne4'], reply: ['Rf6', 'Ne4', 'Rf1+', 'Kd2', 'Kxb7'], label: 'mistake' }), 'A', 'Bd5 keeps the bishop on b7 safe.', ['Bd5 keeps the knight on b7 safe.', 'no such piece on that square'], ['Be4 keeps the bishop on b7 safe.', 'another move, or wrong notation']],
  ['loses it all the same', position(LOST_BISHOP, 'b4', { best: ['Nc4', 'Kxb7'], reply: ['Rf6'], label: 'mistake' }), 'C', 'Nc4 was better.', ['Nc4 keeps the bishop on b7 safe.', 'it is taken in the better line']],
  ['would only trade', position('rnbqkbnr/ppp2ppp/8/4p3/4P3/8/PPP2PPP/RNBQKBNR w KQkq - 0 4', 'h4', { best: ['Nc3', 'Qxd1+', 'Nxd1'], label: 'mistake' }), 'C', 'With Nc3, you would only trade queens: Qxd1+ Nxd1.', ['With Nc3, you would only trade rooks: Qxd1+ Nxd1.', 'it is no such trade'], ['With Nc3, you would only trade queens: Qxd1+ Kxd1.', 'another move, or wrong notation']],

  ['the only good move', position(GREAT, 'e3', { label: 'great' }), 'fact', 'The only good move.', ['The only good moves.', 'unknown wording']],
  ['the only move that keeps', position(GREAT, 'e3', { label: 'great' }), 'fact', 'The only move that keeps you in the game.', ['The only move that keeps Black in the game.', 'wrong side']],
  ['not a great move', position(GREAT, 'e3', { label: 'best' }), 'fact', 'e3 protects the pawn on d4.', ['The only good move.', 'wrong label for this sentence'], ['A brilliant sacrifice.', 'wrong label for this sentence']],
  ['another move, for example', position(GREAT, 'e3', { label: 'great', others: ['Nc3', 'Qxd4', 'Qxd4', 'Nxd4'] }), 'fact', 'If you play Nc3 instead, Black can play Qxd4, which takes the pawn on d4.', ['If you play Nc3 instead, Black can play Nxd4, which takes the pawn on d4.', 'another move, or wrong notation'], ['If you play Nd2 instead, Black can play Qxd4, which takes the pawn on d4.', 'another move, or wrong notation']],
  ['another move loses a piece', position(GREAT, 'e3', { label: 'great', others: ['Nc3', 'Qxd4'] }), 'fact', 'If you play Nc3 instead, Black can take the pawn on d4.', ['If you play Nc3 instead, Black can take the pawn on f3.', 'the line does not take it'], ['If you play Nc3 instead, Black can take the knight on d4.', 'no such piece on that square']],
  ['a sacrifice', position(BRILLIANT, 'Ne6', REPLY_TO_NE6), 'fact', 'A brilliant sacrifice.', ['Brilliant sacrifice.', 'unknown wording']],
  ['offers', position(BRILLIANT, 'Ne6', REPLY_TO_NE6), 'fact', 'You offer the knight on e6.', ['You offers the knight on e6.', 'wrong form of a verb'], ['You offer the knight on c3.', 'it cannot be taken'], ['You offer the bishop on e6.', 'no such piece on that square']],
  ['go on with', position(BRILLIANT, 'Ne6', REPLY_TO_NE6), 'fact', 'After d6, you can go on with Nxd8, which takes the queen on d8.', ['After d6, you can go on with Nxd8, which takes the rook on d8.', 'no such piece on that square'], ['After d5, you can go on with Nxd8.', 'another move, or wrong notation']],
  ['the chance is gone', position(MATE_IN_TWO, 'Rab2', { best: ['Qxd3+', 'cxd3', 'Rb1#'], reply: ['Qxc7'], won: 'b', label: 'blunder', special: 'miss' }), 'A', 'After Rab2 the chance is gone.', ['After Rb2 the chance is gone.', 'another move, or wrong notation']],
  ['the gain is gone', position(MISS, 'Qc1', { best: ['Qxb4', 'c6'], reply: ['Nxd3', 'cxd3'], label: 'mistake', special: 'miss' }), 'A', 'After Qc1 the chance is gone.', ['After Qc1 the chances are gone.', 'unknown wording']],
  ['the gain is still there', position(FREE_KNIGHT, 'Nc3', { best: ['Nxe5', 'd6'], reply: ['a6', 'Nxe5', 'd6'], label: 'mistake', special: 'miss' }), 'A', 'You missed Nxe5, taking the knight.', ['After Nc3 the chance is gone.', 'the gain is still there']],
  ['had just made a mistake', position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake', special: 'miss', previous: [MISS.replace('4qn2', 'n3qn2').replace('1n6', '8').replace(' w - - 5 12', ' b - - 4 11'), 'Nb4'] }), 'C', 'Black had just made a mistake, and you could have played Qxb4, which takes the knight on b4 for free.', ['White had just made a mistake, and you could have played Qxb4.', 'wrong side'], ['Black had just made a mistake, and you could have played Qxb4, which takes the bishop on b4 for free.', 'no such piece on that square']],
  ['missed a chance', position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake', special: 'miss' }), 'B', 'You missed a chance: Qxb4 wins a knight.', ['You missed a chance: Qxb4 wins a bishop.', 'it takes another piece'], ['Black missed a chance: Qxb4 wins a knight.', 'wrong side']],
  ['an opening', position(ITALIAN, 'O-O', { opening: { name: 'Italian Game', variation: 'Giuoco Pianissimo' } }), 'book', 'This is the Italian Game, Giuoco Pianissimo.', ['This is the Italian Game, Giuoco Piano.', 'unknown wording'], ['This is Italian Game.', 'unknown wording'], ['A move of the Spanish Game.', 'unknown wording']],
  ['no move of an opening', position(ITALIAN, 'O-O', { opening: { name: 'Italian Game', variation: null } }), 'book', 'This is the Italian Game.', ['A move of the Italian Game.', 'unknown wording']],
  ['an opening of a person', position(ITALIAN, 'O-O', { opening: { name: "Alekhine's Defense", variation: null } }), 'book', "This is Alekhine's Defense.", ["This is the Alekhine's Defense.", 'unknown wording'], ["A move of Alekhine's Defense.", 'unknown wording']],
  ['an opening of a piece', position(ITALIAN, 'O-O', { opening: { name: "King's Gambit", variation: null } }), 'book', "This is the King's Gambit.", ["This is King's Gambit.", 'unknown wording']],
  ['a known move', position(ITALIAN, 'O-O', { special: 'book', loss: 4.9 }), 'book', 'A known opening move.', ['It is a risky one.', 'the move loses too little to be risky'], ['O-O was better.', 'not allowed at this level']],
  ['an unknown move', position(ITALIAN, 'O-O', { loss: 9 }), 'book', 'This castles.', ['A known opening move.', 'the label is not Book'], ['It is a risky one.', 'the label is not Book']],
  ['the only legal move', position('7k/8/8/8/8/8/r7/7K w - - 0 1', 'Kg1'), 'forced', 'The only legal move.', ['The only good move.', 'not allowed at this level']],
  ['no other legal move', position('7k/8/8/8/8/8/r7/7K w - - 0 1', 'Kg1'), 'forced', 'You have no other legal move.', ['You has no other legal move.', 'wrong form of a verb'], ['Black has no other legal move.', 'wrong side']],
  ['other legal moves', position(ITALIAN, 'O-O'), 'forced', 'This castles.', ['The only legal move.', 'there are other legal moves'], ['You have no other legal move.', 'there are other legal moves']],
];

// The same for a pawn that becomes a piece, passed pawns, castling, forced mates, a named piece and Book.
const MORE_SENTENCES = [
  ['the pawn becomes a queen', position(PROMOTES, 'e8=Q+'), 'fact', 'The pawn turns the pawn into a queen.', ['The king turns the pawn into a queen.', 'another piece moved']],
  ['a side makes a queen', position(PROMOTES, 'e8=Q+'), 'fact', 'You turn the pawn into a queen, and it gives check.', ['You turns the pawn into a queen.', 'wrong form of a verb'], ['Black turns the pawn into a queen.', 'wrong side']],
  ['a move makes a queen', position(PROMOTES, 'e8=Q+'), 'fact', 'e8=Q+ turns the pawn into a queen.', ['e8=Q+ turns the pawn into a rook.', 'the pawn becomes another piece'], ['e8=R+ turns the pawn into a rook.', 'another move, or wrong notation']],
  ['the reply makes a queen', position(PROMOTES, 'Kb2', { best: ['e8=Q+'], reply: ['d1=Q'], label: 'mistake' }), 'B', 'After this, Black can play d1=Q, which turns the pawn into a queen.', ['After this, Black can play d1=Q, which turns the pawn into a knight.', 'the pawn becomes another piece'], ['Now d1=Q turns the pawn into a rook.', 'the pawn becomes another piece']],
  ['the better move makes a queen', position(PROMOTES, 'Kb2', { best: ['e8=Q+'], reply: ['d1=Q'], label: 'mistake' }), 'C', 'e8=Q+ was better: it turns the pawn into a queen, and gives check.', ['e8=Q+ was better: it turns the pawn into a bishop.', 'the pawn becomes another piece']],
  ['another move allows a queen', position(PROMOTES, 'e8=Q+', { label: 'great', others: ['Kb2', 'd1=Q'] }), 'fact', 'If you play Kb2 instead, Black can play d1=Q, which turns the pawn into a queen.', ['If you play Kb2 instead, Black can play d1=Q, which turns the pawn into a rook.', 'the pawn becomes another piece']],

  ['three steps', position('k7/8/8/8/3P4/8/8/K7 w - - 0 1', 'd5'), 'fact', 'The passed pawn is now three steps from becoming a queen.', ['The passed pawn is now two steps from becoming a queen.', 'wrong number of steps'], ['The passed pawn is now three step from becoming a queen.', 'unknown wording']],
  ['two steps, for a special label', position(PASSED, 'd6', { label: 'mistake', special: 'miss' }), 'A', 'The passed pawn is now two steps from becoming a queen.', ['The passed pawn is now one step from becoming a queen.', 'wrong number of steps']],
  ['one step, for Black and Book', position('k7/8/8/8/8/3p4/8/K7 b - - 0 1', 'd2', { special: 'book' }), 'book', 'The passed pawn is now one step from becoming a queen.', ['The passed pawn is now three steps from becoming a queen.', 'wrong number of steps']],
  ['a pawn that is not passed', position('k7/2p5/8/3P4/8/8/8/K7 w - - 0 1', 'd6'), 'fact', 'This goes to d6.', ['The passed pawn is now two steps from becoming a queen.', 'it is no passed pawn']],
  ['a passed pawn that did not move', position(PASSED, 'Kb2'), 'fact', 'This goes to b2.', ['The passed pawn is now three steps from becoming a queen.', 'the moved piece is not a pawn']],
  ['a passed pawn that is a queen already', position(PROMOTES, 'e8=Q+'), 'fact', 'This gives check.', ['The passed pawn is now one step from becoming a queen.', 'the moved piece is not a pawn']],
  ['a passed pawn after an error', position(PASSED, 'd6', { label: 'mistake' }), 'B', 'This goes to d6.', ['The passed pawn is now two steps from becoming a queen.', 'wrong label for this sentence']],

  ['was checkmate', position(BACK_RANK, 'h3', { best: ['Qd8#'], reply: ['g6', 'Qd8+', 'Kg7'], won: 'w' }), 'fact', 'This still wins, but Qd8# was checkmate.', ['This still wins, but Ra8+ was checkmate.', 'another move, or wrong notation'], ['This still wins, but Qd8+ was checkmate.', 'another move, or wrong notation']],
  ['was no checkmate', position(BACK_RANK, 'h3', { best: ['Qd5', 'g6'], reply: ['g6'] }), 'fact', 'This goes to h3.', ['This still wins, but Qd5 was checkmate.', 'it is not mate']],
  ['was checkmate, and wins no longer', position('6k1/5ppp/8/8/8/8/r4PPP/3R2K1 w - - 0 1', 'Rb1', { best: ['Rd8#'], reply: ['g6'], won: 'w' }), 'fact', 'This goes to b1.', ['This still wins, but Rd8# was checkmate.', 'it is not won now']],
  ['two ways to mate', position('6k1/5ppp/8/8/8/8/5PPP/R2R2K1 w - - 0 1', 'Ra8#', { best: ['Rd8#'], won: 'w' }), 'fact', 'Checkmate.', ['This still wins, but Rd8# was checkmate.', 'the played move is mate too']],

  ['castling was as good', position(ITALIAN, 'd3', { best: ['O-O', 'Nf6'], label: 'excellent' }), 'fact', 'Castling was just as good.', ['Castling was better.', 'not allowed at this level'], ['Castling was just as good, and castles.', 'unknown wording']],
  ['castling was a little better, sound label', position(ITALIAN, 'd3', { best: ['O-O', 'Nf6'], label: 'good' }), 'C', 'Castling was a little better.', ['Castling was much better.', 'wrong label for this sentence']],
  ['castling was a little better', position(ITALIAN, 'd3', { best: ['O-O', 'Nf6'], label: 'inaccuracy' }), 'C', 'Castling was a little better.', ['Castling was better.', 'wrong label for this sentence'], ['Castling was just as good.', 'wrong label for this sentence']],
  ['castling was better', position(ITALIAN, 'd3', { best: ['O-O', 'Nf6'], label: 'mistake' }), 'C', 'Castling was better.', ['Castling was much better.', 'wrong label for this sentence'], ['Castling was better: it castles.', 'unknown wording']],
  ['castling was much better', position(ITALIAN, 'd3', { best: ['O-O', 'Nf6'], label: 'blunder' }), 'C', 'Castling was much better.', ['Castling was a little better.', 'wrong label for this sentence']],
  ['castling was not the best move', position(ITALIAN, 'd3', { best: ['c3', 'Nf6'], label: 'mistake' }), 'C', 'c3 was better.', ['Castling was better.', 'the best move is not castling']],
  ['castling to the other side', position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O', { best: ['O-O-O'], label: 'excellent' }), 'fact', 'O-O-O was just as good.', ['Castling was just as good.', 'the played move is castling too']],

  ['loses a knight', position(TWO_FREE, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4'], label: 'blunder' }), 'A', 'This loses a knight: White can play Bxd4.', ['This loses a bishop.', 'the line does not show this loss'], ['This loses a knight: White can play Qxg4.', 'another move, or wrong notation']],
  ['loses a bishop later in the line', position(LOST_BISHOP, 'b4', { best: ['Bd5'], reply: ['Rf6', 'Ne4', 'Rf1+', 'Kd2', 'Kxb7'], label: 'mistake' }), 'A', 'This loses a bishop: Black can play Rf6.', ['This loses a knight.', 'the line does not show this loss']],
  ['trades a knight and loses a rook', position(TRADED_KNIGHT, 'h3', { best: ['Rxd8+'], reply: ['Bxc3', 'bxc3', 'Rxd1+', 'Kh2'], label: 'blunder' }), 'A', 'This loses a rook.', ['This loses a knight.', 'the line does not show this loss'], ['This loses a bishop.', 'there is no such piece to win']],
  ['would have won a knight', position(MISS, 'c4', { best: ['Qxb4'], label: 'mistake', special: 'miss' }), 'A', 'Qxb4 would have won a knight.', ['Qxb4 would have won a bishop.', 'it takes another piece']],

  ['starts a forced mate', position(ROOKS, 'Kc7', { best: ['Kd6'], reply: ['Rg7+', 'Kb8', 'Rh8#'], lost: 'w', label: 'blunder' }), 'A', 'Now Rg7+ starts a forced mate.', ['Now Rg7 starts a forced mate.', 'another move, or wrong notation'], ['Now White can force mate.', 'unknown wording'], ['Now White can force mate, in 2 moves at most.', 'unknown wording']],
  ['starts a forced mate, for a Miss', position(ROOKS, 'Kc7', { best: ['Kd6'], reply: ['Rg7+', 'Kb8', 'Rh8#'], lost: 'w', label: 'mistake', special: 'miss' }), 'A', 'Now Rg7+ starts a forced mate.'],
  ['a line without its mate', position(ROOKS, 'Kc7', { best: ['Kd6'], reply: ['Rg7+', 'Kb8'], lost: 'w', label: 'blunder' }), 'A', 'This goes to c7.', ['Now Rg7+ starts a forced mate.', 'the line does not end in mate']],
  ['a mate that is not in the saved result', position(ROOKS, 'Kc7', { best: ['Kd6'], reply: ['Rg7+', 'Kb8', 'Rh8#'], label: 'blunder' }), 'A', 'This goes to c7.', ['Now Rg7+ starts a forced mate.', 'the saved result is no mate for this side']],
  ['missed a forced mate', position(MATE_IN_TWO, 'Rab2', { best: ['Qxd3+', 'cxd3', 'Rb1#'], reply: ['Qxc7'], won: 'b', label: 'blunder', special: 'miss' }), 'A', 'You missed a forced mate, starting with Qxd3+.', ['You missed a forced mate, starting with Rb1+.', 'another move, or wrong notation'], ['White missed a forced mate, starting with Qxd3+.', 'wrong side']],
  ['missed no forced mate', position(MATE_IN_TWO, 'Rab2', { best: ['Qxd3+', 'cxd3'], reply: ['Qxc7'], won: 'b', label: 'blunder' }), 'A', 'This goes to b2.', ['You missed a forced mate, starting with Qxd3+.', 'the line does not end in mate']],

  ['an opening name without the label', position(ITALIAN, 'O-O', { opening: { name: 'Italian Game', variation: null } }), 'book', 'This is the Italian Game.', ['A known opening move.', 'the label is not Book']],
  ['a risky move', position(ITALIAN, 'O-O', { special: 'book', loss: 5 }), 'book', 'It is a risky one.', ['It is a risky move.', 'unknown wording']],
  ['a loss that is not given', position(ITALIAN, 'O-O', { special: 'book' }), 'book', 'This castles.', ['It is a risky one.', 'the move loses too little to be risky']],
  ['what can follow a book move', position(ITALIAN, 'O-O', { special: 'book', reply: ['Nf6'] }), 'book', 'After this, Black can play Nf6, which brings the knight out and attacks the pawn on e4.', ['After this, Black can play Nf6, which attacks the pawn on d2.', 'the moved piece does not attack it'], ['After this, Black can play d6, which goes to d6.', 'another move, or wrong notation'], ['Now Black can give two checks in a row: Nf6 and d6.', 'not allowed at this level'], ['Now Black can go on with Nf6.', 'not allowed at this level']],
  ['the reply to a book move', position(ITALIAN, 'O-O', { special: 'book', reply: ['Nf6'] }), 'book', 'Now Nf6 brings the knight out.', ['Now Nf6 brings the bishop out.', 'another piece moved']],
  ['the reply to a move that is not Book', position(ITALIAN, 'O-O', { label: 'mistake', reply: ['Nf6'] }), 'book', 'This castles.', ['Now Nf6 brings the knight out.', 'wrong label for this sentence']],
];

const FOOLS_MATE = 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2';
const SIDE_KNIGHT = '4k3/8/8/8/r6N/8/6P1/4K3 w - - 0 1';
const LOSING = ['Rf6', 'Ne4', 'Rf1+', 'Kd2', 'Kxb7'];
const ERROR_SENTENCES = [
  ['gives a piece away', position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Qxg4'], label: 'blunder' }), 'B', 'This gives your bishop away: Qxg4 takes it, and nothing takes back.', ['This gives your knight away: Qxg4 takes it.', 'another piece moved'], ["This gives White's bishop away: Qxg4 takes it.", 'wrong side'], ['This gives your bishop away: Bxd4 takes it.', 'another move, or wrong notation'], ['This gives the bishop away: Qxg4 takes it.', 'unknown wording']],
  ['a reply that takes something else', position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4'], label: 'blunder' }), 'A', 'This goes to g4.', ['This gives your bishop away: Bxd4 takes it.', 'the reply does not take it']],
  ['gives a protected piece away', position('4k3/5p2/8/8/4N3/8/8/3RK3 w - - 0 1', 'Rd7', { best: ['Nc3'], reply: ['Kxd7'], label: 'blunder' }), 'B', 'This gives your rook away: Kxd7 takes it, and nothing takes back.'],
  ['gives a piece away that is avenged', position('4k3/4p3/8/8/8/2B5/8/3QK3 w - - 0 1', 'Bf6', { best: ['Bd4'], reply: ['exf6'], label: 'blunder' }), 'B', 'This gives your bishop away: exf6 takes it.'],
  ['a piece that is only traded', position('4k3/4p3/3p4/6N1/8/8/8/2B1K3 w - - 0 1', 'Ne6', { best: ['Nf3'], reply: ['Kd7'], label: 'mistake' }), 'B', 'This goes to e6.', ['This gives your knight away: Kd7 takes it.', 'the reply does not take it']],
  ['a trade is no gift', position('r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', 'Bxc6', { best: ['Ba4'], reply: ['dxc6'], label: 'inaccuracy' }), 'B', 'This trades the bishop for the knight.', ['This gives your bishop away: dxc6 takes it, and nothing takes back.', 'the other side does not win enough']],
  ['a queen for a queen', position('r4rk1/pp2qppp/5n2/6N1/2P1b3/3QP3/PB3PPP/R4RK1 b - - 2 15', 'Qe6', { best: ['Bxd3'], reply: ['Nxe6'], label: 'blunder' }), 'B', 'This goes to e6.', ['This gives your queen away: Nxe6 takes it.', 'the other side does not win enough']],
  ['no gift for a sound move', position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Qxg4'], label: 'good' }), 'B', 'This goes to g4.', ['This gives your bishop away: Qxg4 takes it.', 'wrong label for this sentence']],

  ['a queen that costs a queen', position('r3r1k1/pp3ppp/4qn2/6N1/2P1b3/3QP3/PB3PPP/R4RK1 b - - 2 15', 'Rf8', { best: ['Bxd3'], reply: ['Nxe6'], label: 'blunder' }), 'B', 'This goes to f8.', ['This leaves your queen on e6 where the knight can take it.', 'taking it does not win enough']],
  ['a queen that costs a knight', position('r3r1k1/pp3ppp/4qn2/6N1/2P1b3/4P3/PB2QPPP/R4RK1 b - - 2 15', 'Rf8', { best: ['Qf5'], reply: ['Nxe6'], label: 'blunder' }), 'B', 'This goes to f8.', ['This leaves your queen on e6 where the knight can take it.', 'it is taken back']],
  ['leaves a piece', position('r3r1k1/pp4pp/4qn2/6N1/2P1b3/4P3/PB2QPPP/R4RK1 b - - 2 15', 'Rf8', { best: ['Qf5'], reply: ['Nxe6'], label: 'blunder' }), 'B', 'This leaves your queen on e6 where the knight can take it.', ['This leaves your queen on e6 where the bishop can take it.', 'that piece cannot take it'], ['This leaves your rook on f8 where the knight can take it.', 'that piece has just moved'], ['Now the knight can take your queen on e6.', 'it could take it before'], ["This leaves White's queen on e2 where the bishop can take it.", 'wrong side']],
  ['leaves a piece that is protected', position('4k3/8/8/8/r6N/6P1/8/4K3 w - - 0 1', 'Kd2', { best: ['Kf2'], label: 'mistake' }), 'B', 'This goes to d2.', ['This leaves your knight on h4 where the rook can take it.', 'taking it does not win enough']],
  ['leaves no pawn', position('4k3/8/8/8/r6P/8/8/4K3 w - - 0 1', 'Kd2', { best: ['h5'], label: 'mistake' }), 'B', 'This goes to d2.', ['This leaves your pawn on h4 where the rook can take it.', 'a pawn is not said to be left']],
  ['now can take', position('4k3/8/5b2/8/8/8/1P6/R3K3 w - - 0 1', 'b3', { best: ['Kd2'], reply: ['Bxa1'], label: 'blunder' }), 'A', 'Now the bishop can take your rook on a1.', ['This leaves your rook on a1 where the bishop can take it.', 'it could not take it before'], ['Now the bishop can take your rook on b1.', 'no such piece on that square'], ['Now the bishop can take your pawn on b3.', 'a pawn is not said to be left']],

  ['loses an amount in moves', position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4', 'exd4', 'Qxg4'], label: 'blunder' }), 'A', 'This loses a piece: Bxd4 exd4 Qxg4.', ['This loses a rook: Bxd4 exd4 Qxg4.', 'the line does not show this loss'], ['This loses a piece: Bxd4.', 'not two to five half-moves'], ['This loses a piece: Bxd4 exd4.', 'the line does not show this loss'], ['This loses a piece: Bxd4 exd4 cxd4.', 'not the moves of the line'], ['This loses a knight: Bxd4 exd4 Qxg4.', 'the line does not show this loss']],
  ['loses a named piece in moves', position(LOST_BISHOP, 'b4', { best: ['Bd5'], reply: LOSING, label: 'mistake' }), 'A', 'This loses the bishop on b7: Rf6 Ne4 Rf1+ Kd2 Kxb7.', ['This loses the bishop on b7: Rf6 Ne4 Rf1+ Kd2.', 'the last move does not take it'], ['This loses the knight on d6: Rf6 Ne4 Rf1+ Kd2 Kxb7.', 'the last move does not take it'], ['This loses the bishop on b7: Rf6 Ne4 Rf1 Kd2 Kxb7.', 'not the moves of the line'], ['This loses the knight on b7: Rf6 Ne4 Rf1+ Kd2 Kxb7.', 'no such piece on that square']],
  ['loses a kind of piece in moves', position(LOST_BISHOP, 'b4', { best: ['Bd5'], reply: LOSING, label: 'mistake' }), 'A', 'This loses a bishop: Rf6 Ne4 Rf1+ Kd2 Kxb7.', ['This loses a knight: Rf6 Ne4 Rf1+ Kd2 Kxb7.', 'the line does not show this loss']],
  ['only trades it in moves', position('rnbqkbnr/ppp2ppp/8/4p3/4P3/8/PPP2PPP/RNBQKBNR w KQkq - 0 4', 'a3', { best: ['Qxd8+'], reply: ['Qxd1+', 'Kxd1', 'Nf6'], label: 'inaccuracy' }), 'A', 'This goes to a3.', ['This loses the queen: Qxd1+ Kxd1.', 'the line does not show this loss']],

  ['you can win a piece', position(LOST_QUEEN, 'f3', { user: 'b', best: ['Qc2'], reply: ['Rxd3'], label: 'blunder' }), 'B', 'You can win the queen on d3 now: Rxd3.', ['You can win the rook on d3 now: Rxd3.', 'no such piece on that square'], ['You can win the queen on d3 now: Rxd3+.', 'another move, or wrong notation'], ['You can win the pawn on f3 now: Rxd3.', 'the move does not take it'], ['Black can win the queen on d3 now: Rxd3.', 'unknown wording']],
  ['you can win an amount', position(LOST_QUEEN, 'f3', { user: 'b', best: ['Qc2'], reply: ['Rxd3'], label: 'blunder' }), 'A', 'You can win the queen now: Rxd3.', ['You can win a rook now: Rxd3.', 'there is no such piece to win']],
  ['another reader can win it', position(LOST_QUEEN, 'f3', { best: ['Qc2'], reply: ['Rxd3'], label: 'blunder' }), 'B', 'This goes to f3.', ['You can win the queen on d3 now: Rxd3.', 'the reader is not the other side'], ['You can win the queen now: Rxd3.', 'the reader is not the other side']],
  ['taking back wins nothing', position('r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', 'Bxc6', { user: 'b', best: ['Ba4'], reply: ['dxc6'], label: 'inaccuracy' }), 'B', 'White trades the bishop for the knight.', ['You can win the bishop on c6 now: dxc6.', 'it does not win that much'], ['You can win a piece now: dxc6.', 'it does not win that much']],
  ['you can checkmate', position(FOOLS_MATE, 'g4', { user: 'b', best: ['e4'], reply: ['Qh4#'], label: 'blunder', lost: 'b' }), 'B', 'You can checkmate now: Qh4#.', ['You can checkmate now: Qh4+.', 'another move, or wrong notation'], ['You have mate in 2 now: Qh4#.', 'wrong number of moves to mate']],
  ['you cannot checkmate', position(FOOLS_MATE, 'g4', { user: 'b', best: ['e4'], reply: ['d5'], label: 'mistake' }), 'B', 'White goes to g4.', ['You can checkmate now: d5.', 'it is not mate']],
  ['the reader is mated', position(FOOLS_MATE, 'g4', { best: ['e4'], reply: ['Qh4#'], label: 'blunder', lost: 'b' }), 'B', 'You go to g4.', ['You can checkmate now: Qh4#.', 'the reader is not the other side'], ['You have mate in 1 now: Qh4#.', 'the reader is not the other side']],
  ['you have mate', position(ROOKS, 'Kc7', { user: 'w', best: ['Kd6'], reply: ['Rg7+', 'Kb8', 'Rh8#'], lost: 'w', label: 'blunder' }), 'B', 'You have mate in 2 now: Rg7+ Kb8 Rh8#.', ['You have mate in 3 now: Rg7+ Kb8 Rh8#.', 'wrong number of moves to mate'], ['You have mate in 2 now: Rg7+ Ka8 Rh8#.', 'not the moves of the line']],

  ['a threat that is not stopped', position('6k1/5ppp/r7/8/8/8/1P3PPP/6K1 w - - 0 1', 'b3', { best: ['h3'], threatBefore: ['Ra1#'], label: 'blunder' }), 'B', 'Black was threatening Ra1#, and this does not stop it.', ['Black were threatening Ra1#, and this does not stop it.', 'wrong form of a verb'], ['Black was threatening Ra1#, and this stops it.', 'it is still a threat']],
  ['a threat that is stopped', position('6k1/5ppp/r7/8/8/8/1P3PPP/6K1 w - - 0 1', 'h3', { best: ['g3'], threatBefore: ['Ra1#'], label: 'mistake' }), 'B', 'Black was threatening Ra1#, and this stops it.', ['Black was threatening Ra1#, and this does not stop it.', 'it is no threat any more']],
  ['a threat without a reason', position(BACK_RANK, 'h3', { threatAfter: ['Qd8#'] }), 'fact', 'The threat is Qd8#.', ['The threat is Qd8+.', 'another move, or wrong notation']],
  ['a threat that needs a reason', position(LOOSE_PAWN, 'Nc3', { threatAfter: ['Nxd5'] }), 'fact', 'The threat is Nxd5, which takes the pawn on d5 for free.', ['The threat is Nxd5.', 'only a mate may stand without a reason'], ['The threat is Nxd5, which wins two pawns.', 'it does not win that much']],

  ['nothing is lost', position(ITALIAN, 'd3', { best: ['O-O', 'Nf6'], label: 'inaccuracy' }), 'C', 'Nothing is lost at once, but O-O was the stronger move.', ['Nothing is lost at once, but c3 was the stronger move.', 'another move, or wrong notation'], ['Nothing is lost at once, but O-O was better.', 'unknown wording']],
  ['nothing is lost, in the middle of a game', position(MISS, 'h3', { best: ['Qxb4'], label: 'inaccuracy', special: 'miss' }), 'B', 'Nothing is lost at once, but Qxb4 was the stronger move.'],
  ['a piece is lost at once', position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4'], label: 'inaccuracy' }), 'C', 'Nxb5 was a little better.', ['Nothing is lost at once, but Nxb5 was the stronger move.', 'something is lost at once']],
  ['there is a mate at once', position(FOOLS_MATE, 'g4', { best: ['e4'], reply: ['Qh4#'], label: 'inaccuracy' }), 'C', 'e4 was a little better.', ['Nothing is lost at once, but e4 was the stronger move.', 'there is a mate']],
  ['nothing is lost, for a sound move', position(ITALIAN, 'd3', { best: ['O-O'], label: 'good' }), 'C', 'O-O was a little better.', ['Nothing is lost at once, but O-O was the stronger move.', 'wrong label for this sentence']],
];

describe('sentences', () => {
  it.each([...SENTENCES, ...MORE_SENTENCES, ...ERROR_SENTENCES])('%s', (name, move, level, truth, ...cases) => {
    expect(check(move, level, truth).problems, truth).toEqual([]);
    for (const [text, ...expected] of cases) expect(reasons(move, level, text), text).toEqual(expected);
  });
});

const IT = '4k3/8/8/8/1n6/8/3Q4/1N2K3 w - - 0 1';
describe('sentences that need the one before', () => {
  const loses = position(LOST_BISHOP, 'b4', { best: ['Bd5', 'Rf6', 'Ne4'], reply: ['Rf6', 'Ne4', 'Rf1+', 'Kd2', 'Kxb7'], label: 'mistake' });
  it('knows what "it" is', () => {
    const missed = (reply, more = {}) => position(IT, 'Nc3', { best: ['Qxb4'], reply: [reply], label: 'mistake', special: 'miss', ...more }), first = 'You missed Qxb4, taking the knight, which nothing protected.';
    expect(reasons(missed('Nc6'), 'A', first, 'Now it can no longer be taken.')).toEqual([]);
    expect(reasons(missed('Nd5'), 'A', first, 'Now it can no longer be taken.')).toEqual(['it can still be taken']);
    expect(reasons(loses, 'A', 'This loses the bishop on b7.', 'Bd5 keeps it safe.')).toEqual([]);
    expect(reasons(loses, 'A', 'Black can take the bishop on b7 with Kxb7.', 'Bd5 keeps it safe.')).toEqual([]);
    expect(reasons(loses, 'A', 'Bd5 keeps it safe.')).toEqual(['"it" is not a piece of this side']);
  });
  it('moves or protects a piece that is given away or left', () => {
    const knight = (best, rest = {}) => position(SIDE_KNIGHT, 'Kd2', { best: [best], reply: ['Rxh4'], label: 'blunder', ...rest }), left = 'This leaves your knight on h4 where the rook can take it.';
    for (const [best, text, ...expected] of [
      ['Nf3', 'Nf3 moves it to safety.'], ['g3', 'g3 protects it.'],
      ['Ng6', 'Ng6 moves it to safety.'], ['Nf5', 'Nf5 protects it.', 'the piece itself moves'], ['g3', 'g3 moves it to safety.', 'another piece moves'],
      ['g4', 'g4 protects it.', 'it has no new protection'], ['g3', 'Nf3 moves it to safety.', 'another move, or wrong notation'],
    ]) expect(reasons(knight(best), 'B', left, text), text).toEqual(expected);
    expect(reasons(position('4k3/7p/8/8/r6N/8/6P1/4K3 w - - 0 1', 'Kd2', { best: ['Ng6'], label: 'blunder' }), 'B', left, 'Ng6 moves it to safety.')).toEqual(['it is not safe there']);
    // A rook that a bishop attacks is not safe because a king protects it.
    const rook = position('4k3/8/5b2/8/8/8/7P/R3K3 w - - 0 1', 'h3', { best: ['Kd1'], reply: ['Bxa1'], label: 'blunder' });
    expect(reasons(rook, 'A', 'This leaves your rook on a1 where the bishop can take it.', 'Kd1 protects it.')).toEqual(['it has no new protection']);
    const gift = position(TWO_PIECES, 'Bg4', { best: ['Bd7'], reply: ['Qxg4'], label: 'blunder' });
    expect(reasons(gift, 'B', 'This gives your bishop away: Qxg4 takes it.', 'Bd7 protects it.')).toEqual(['the piece itself moves']);
    expect(reasons(knight('Nf3'), 'B', 'Nf3 moves it to safety.')).toEqual(['"it" is not a piece of this side']);
  });
  it('keeps the sentences about a loss at their level', () => {
    const lost = position(LOST_BISHOP, 'b4', { best: ['Bd5'], reply: LOSING, label: 'mistake' }), line = 'This loses the bishop on b7: Rf6 Ne4 Rf1+ Kd2 Kxb7.';
    expect(reasons(lost, 'B', line)).toEqual(['only level A may say this', 'not allowed at this level']);
    const quiet = position(ITALIAN, 'd3', { best: ['O-O'], label: 'inaccuracy' }), nothing = 'Nothing is lost at once, but O-O was the stronger move.';
    expect(reasons(quiet, 'B', nothing)).toEqual([]); expect(reasons(quiet, 'A', nothing)).toEqual(['not allowed at this level']);
    const left = position(SIDE_KNIGHT, 'Kd2', { best: ['Nf3'], label: 'blunder' }), text = 'This leaves your knight on h4 where the rook can take it.';
    expect(reasons(left, 'A', text)).toEqual([]); expect(reasons(left, 'C', text)).toEqual(['not allowed at this level']); expect(reasons(left, 'fact', text)).toEqual(['not allowed at this level']);
  });
  it('follows an offered piece through both answers', () => {
    const move = position(BRILLIANT, 'Ne6', REPLY_TO_NE6), offer = 'You offer the knight on e6.', takes = 'If Black takes it with dxe6, you can play Qxd8, which takes the queen on d8.', not = 'If not, the knight attacks the queen on d8.';
    expect(reasons(move, 'fact', offer, takes, not)).toEqual([]);
    expect(reasons(move, 'fact', offer, takes.replace('queen', 'rook'), not)).toEqual(['no such piece on that square', 'there is no "if" before it']);
    expect(reasons(move, 'fact', offer, takes.replace('Qxd8', 'Qxd7'))).toEqual(['wrong notation or an illegal move']);
    expect(reasons(move, 'fact', offer, takes.replace('dxe6', 'exd6'))).toEqual(['another move, or wrong notation']);
    expect(reasons(move, 'fact', offer, takes.replace('takes it', 'take it'))).toEqual(['wrong form of a verb']);
    expect(reasons(move, 'fact', offer, takes, not.replace('knight', 'bishop'))).toEqual(['another piece moved']);
    expect(reasons(move, 'fact', offer, takes, not.replace('d8', 'e8'))).toEqual(['no such piece on that square']);
    // Here "it" would be the queen.
    expect(reasons(move, 'fact', 'This attacks the queen on d8.', takes)).toEqual(['"it" is not the offered piece']);
    expect(reasons(move, 'fact', takes)).toEqual(['"it" is not the offered piece']);
    expect(reasons(move, 'fact', not)).toEqual(['there is no "if" before it']);
  });
});

// The five rules that hold for every sentence.
const QUEEN_FALLS = 'r1b1k2r/ppp1qppp/3p4/8/1b2nB2/2PN4/PP3PPP/RN1QKB1R w kq - 0 9';
const TAKEN_BACK = 'rnbqk2r/ppp2n2/3b1pQ1/6pp/3P4/5NP1/PPP1P1BP/RNB1K2R b KQkq - 0 9';
const TRADED = 'r1bq1rk1/pp3pbp/2n3p1/3n4/3N4/2N1B3/PP2BPPP/R2Q1RK1 w - - 0 12';
describe('rule 1: no loss is understated', () => {
  const queen = (rest = {}) => position(QUEEN_FALLS, 'f3', { user: null, label: 'blunder', best: ['Be2'], reply: ['Nxc3+', 'Be2', 'Nxd1+'], ...rest }), reason = ['more is lost than that'];
  it.each([
    ['Now Nxc3+ wins a pawn.', 'B'], ['After this, Black can play Nxc3+, which gives check, winning a pawn.', 'B'], ['You can win a pawn now: Nxc3+.', 'B', { user: 'b' }],
    ['Black was threatening Nxc3+, which wins a pawn, and this does not stop it.', 'B', { threatBefore: ['Nxc3+'] }],
    ['This loses a pawn: Black can play Nxc3+.', 'A'], ['This loses a pawn: Nxc3+ Be2.', 'A'],
  ])('refuses a pawn when the queen falls in the line: %s', (text, level, rest) => expect(reasons(queen(rest), level, text)).toEqual(reason));
  it('accepts a reply that wins only a pawn', () => {
    const pawn = (rest = {}) => position('4k3/8/8/8/r6P/8/8/4K3 w - - 0 1', 'Kd2', { user: null, label: 'mistake', best: ['h5'], reply: ['Rxh4', 'Ke3', 'Kf7'], ...rest });
    expect(reasons(pawn(), 'B', 'Now Rxh4 wins a pawn.')).toEqual([]); expect(reasons(pawn({ user: 'b' }), 'B', 'You can win a pawn now: Rxh4.')).toEqual([]); expect(reasons(pawn(), 'A', 'This loses a pawn: Black can play Rxh4.')).toEqual([]);
    expect(reasons(queen(), 'B', 'Now Nxc3+ takes the pawn on c3.')).toEqual([]);
  });
});
describe('a piece lost for a smaller one', () => {
  const none = ['the line does not show this loss'], queen = position(QUEEN_FALLS, 'f3', { user: null, label: 'blunder', best: ['Be2'], reply: ['Nxc3+', 'Be2', 'Nxd1+', 'Nxb4', 'Ne3'] });
  const back = position('4r1k1/8/8/8/8/8/P2KQ3/8 w - - 0 1', 'a3', { user: null, label: 'blunder', best: ['Qxe8+'], reply: ['Rxe2+', 'Kxe2', 'Kf7'] });
  const free = position('4r1k1/8/8/8/8/8/P3Q3/2K5 w - - 0 1', 'a3', { user: null, label: 'blunder', best: ['Qxe8+'], reply: ['Rxe2', 'Kd1', 'Rh2'] });
  it.each([
    ['This loses the queen for a bishop: Nxc3+ Be2 Nxd1+ Nxb4 Ne3.', queen], ['This loses the queen for a rook: Black can play Rxe2+.', back], ['This loses the queen for a rook: Rxe2+ Kxe2.', back],
  ])('accepts %s', (text, move) => expect(reasons(move, 'A', text)).toEqual([]));
  it.each([
    ['This loses the queen for a knight: Nxc3+ Be2 Nxd1+ Nxb4 Ne3.', queen], ['This loses a rook for a bishop: Nxc3+ Be2 Nxd1+ Nxb4 Ne3.', queen], ['This loses the queen for a pawn: Nxc3+ Be2 Nxd1+ Nxb4 Ne3.', queen],
    ['This loses the queen for a bishop: Nxc3+ Be2 Nxd1+.', queen], ['This loses the queen for a knight: Black can play Rxe2+.', back], ['This loses the queen for a rook: Black can play Rxe2.', free],
  ])('refuses %s', (text, move) => expect(reasons(move, 'A', text)).toEqual(none));
  it('refuses a smaller piece given for a larger one', () => expect(reasons(back, 'A', 'This loses a rook for the queen: Rxe2+ Kxe2.')).toEqual(['unknown wording']));
});
describe('a larger piece won for a smaller one', () => {
  const FEN = '3r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', reply = (user = 'b') => position(FEN, 'h3', { user, label: 'blunder', best: ['Qxd8#'], reply: ['Rxd2', 'Rxd2', 'Kf8'] }), missed = position('3qr1k1/5ppp/8/6B1/8/7P/5PP1/6K1 w - - 0 1', 'Kh2', { user: null, label: 'blunder', best: ['Bxd8', 'Rxd8', 'Kf1'], reply: ['Qxg5'] });
  it('accepts it for the reply and for a missed capture', () => { expect(reasons(reply(), 'B', 'You can win the queen for a rook now: Rxd2.')).toEqual([]); expect(reasons(reply(null), 'B', 'Now Rxd2 wins the queen for a rook.')).toEqual([]); expect(reasons(missed, 'A', 'Bxd8 would have won the queen for a bishop.')).toEqual([]); });
  it('refuses the wrong piece', () => { expect(reasons(reply(), 'B', 'You can win the queen for a bishop now: Rxd2.')).toEqual(['other pieces go']); expect(reasons(missed, 'A', 'Bxd8 would have won the queen for a knight.')).toEqual(['other pieces go']); });
});
describe('rule 8: a loss is told net', () => {
  const lost = (fen, san, best, reply) => position(fen, san, { user: null, label: 'blunder', best: [best], reply: reply.split(' ') });
  const both = lost('2r1r1k1/1b1q1pp1/3b3p/3p1B2/p4n1B/P2QPN1P/1P2KPP1/2R4R w - - 6 26', 'Kf1', 'Kd2', 'Rxc1+ Ne1 Nxd3 Bxd3 Qc6 Ke2 Ba6 Bxa6 Qxa6+ Kd2');
  const queen = lost('rn4r1/p1p4k/1p2p1p1/3n4/3P1pRq/2PQ1P2/PP1B1P1P/R6K b - - 5 19', 'Qxf2', 'Qh5', 'Rf1 Qxf1+ Qxf1 Nd7 c4 N5f6 Rh4+ Kg7 Bxf4 Rae8');
  const rook = lost('5rk1/p4ppp/8/8/2bNn3/8/1KP3PP/3R3R w - - 0 22', 'Nf5', 'Rhe1', 'Nf2 Ne7+ Kh8 Rd4 Nxh1 Rxc4 Nf2 Rc7 Nd1+ Kb3 Ne3 c4');
  const corner = lost('r2q1bnr/pp2p1pp/2nk4/8/2Qp4/5N2/PP1P1PPP/RNB1K2R b KQ - 3 11', 'Kc7', 'e5', 'Ng5 Qd7 Nf7 Nf6 Nxh8 e6 d3 Bd6 O-O Rxh8 Nd2 Kb8');
  const bishop = lost('r1b3k1/pp2qppp/2pb1n2/2n5/5P2/2NBPQ1P/PPP3P1/3RR1K1 b - - 2 17', 'b5', 'Qc7', 'Qxc6 Bb7 Bxh7+ Kxh7 Qxd6 Qxd6 Rxd6 b4 Nb1 Rc8 Nd2 Na4');
  it.each([
    ['This loses the queen and a rook for a knight: Rxc1+ Ne1 Nxd3 Bxd3.', both], ['This loses the queen for a rook and a pawn: Rf1 Qxf1+ Qxf1.', queen], ['This loses a rook for a bishop: Nf2 Ne7+ Kh8 Rd4 Nxh1 Rxc4.', rook],
    ['This loses material: Ng5 Qd7 Nf7 Nf6 Nxh8.', corner], ['This loses two pawns: Qxc6 Bb7 Bxh7+ Kxh7 Qxd6.', bishop],
  ])('accepts %s', (text, move) => expect(reasons(move, 'A', text)).toEqual([]));
  const less = 'less than that is lost', back = 'something was won back', other = 'other pieces go';
  it.each([
    ['This loses the queen on f2: Rf1 Qxf1+ Qxf1.', queen, back], ['This loses the rook on h1: Nf2 Ne7+ Kh8 Rd4 Nxh1.', rook, less], ['This loses the rook on h8: Ng5 Qd7 Nf7 Nf6 Nxh8.', corner, less], ['This loses the bishop on d6: Qxc6 Bb7 Bxh7+ Kxh7 Qxd6.', bishop, back],
    ['This loses the queen and a rook for a bishop: Rxc1+ Ne1 Nxd3 Bxd3.', both, other], ['This loses the queen and a rook: Rxc1+ Ne1 Nxd3 Bxd3.', both, other], ['This loses the queen for a rook and a bishop: Rf1 Qxf1+ Qxf1.', queen, other], ['This loses material: Ng5 Qd7 Nf7.', corner, 'the last move takes nothing'],
  ])('refuses %s', (text, move, reason) => expect(reasons(move, 'A', text)).toEqual([reason]));
  it('no longer says more than', () => expect(reasons(both, 'A', 'This loses more than the queen: Rxc1+ Ne1 Nxd3 Bxd3.')).toEqual(['unknown wording']));
});
describe('what a better move protects', () => {
  const FEN = 'k7/8/8/8/3P4/8/8/4K1N1 w - - 0 1', better = position(FEN, 'Kd2', { user: null, label: 'inaccuracy', best: ['Nf3'], reply: ['Kb7'] });
  it('protects what nothing protected', () => { expect(reasons(better, 'C', 'Nf3 was a little better: it protects the pawn on d4.')).toEqual([]); expect(reasons(position(FEN, 'Nf3', { user: null }), 'fact', 'White protects the pawn on d4.')).toEqual([]); });
  it('does not only support it', () => expect(reasons(better, 'C', 'Nf3 was a little better: it supports the pawn on d4.')).toEqual(['unknown wording']));
  it('refuses what is protected already and not attacked', () => expect(reasons(position('k7/8/8/8/3P4/2P5/8/4K1N1 w - - 0 1', 'Nf3', { user: null }), 'fact', 'White protects the pawn on d4.')).toEqual(['it was not attacked before']));
});
describe('rule 7: a price is really paid', () => {
  const taken = position('r3kbnr/ppp2ppp/1q6/1N2p3/6b1/2P1Bn2/PP4PP/R2QKBNR w KQkq - 0 10', 'gxf3', { user: null, label: 'blunder', best: ['Qxf3', 'Bxf3', 'Bxb6'], reply: ['Qxe3+', 'Qe2', 'Qxe2+', 'Bxe2', 'c6', 'fxg4', 'cxb5', 'Bxb5+'] }), none = ['no pawn or piece was the price'];
  it('is no piece for a pawn when another piece is lost for it', () => { expect(reasons(taken, 'B', 'Now Qxe3+ wins a piece for a pawn.')).toEqual(none); expect(reasons(taken, 'B', 'Now Qxe3+ takes the bishop on e3.')).toEqual([]); });
  it('counts the pawn in the moves that are shown', () => expect(reasons(position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4', 'exd4', 'Qxg4'], label: 'blunder' }), 'A', 'This loses a piece for a pawn: Bxd4 exd4 Qxg4.')).toEqual(none));
});
describe('rule 6: a better move has a reason of its own', () => {
  const king = position('k7/8/8/8/8/8/r3K3/8 w - - 0 1', 'Kd1', { user: null, label: 'inaccuracy', best: ['Kf3'], reply: ['Ra3'] });
  it('refuses what the played move does as well', () => { expect(reasons(king, 'C', 'Kf3 was a little better: it steps out of check.')).toEqual(['the played move does that as well']); expect(reasons(king, 'C', 'Kf3 was a little better: it brings the king closer to the centre.')).toEqual([]); });
});
describe('blocks an attack', () => {
  const move = position('r1b1r1k1/1pqnbpp1/p1p1pn1p/3p4/2PP4/P1NBPNBP/1PQ2PP1/R3K2R b KQ - 0 12', 'Bd6', { user: null });
  it('stands between the bishop and the queen', () => { expect(reasons(move, 'fact', 'Black blocks the attack on the queen on c7.')).toEqual([]); expect(reasons(move, 'fact', 'Bd6 goes to d6, blocking the attack on the queen on c7.')).toEqual([]); });
  it('refuses a piece that was not attacked along this line', () => expect(reasons(move, 'fact', 'Black blocks the attack on the knight on f6.')).toEqual(['it blocks no attack on that piece']));
});
describe('rule 2: safe means safe', () => {
  const taken = ['it is taken in the better line'], left = 'This leaves your knight on h4 where the rook can take it.', knight = best => position(SIDE_KNIGHT, 'Kd2', { best, reply: ['Rxh4'], label: 'blunder' });
  it.each([['taken', ['Nxd5', 'Nxd4']], ['traded', ['Nxd5', 'Nxd4', 'Bxd4']]])('refuses a piece that is %s in the better line', (name, best) => {
    const move = position(TRADED, 'Bd3', { user: null, label: 'blunder', best, reply: ['Nxd4'] });
    for (const by of ['bishop', 'knight']) expect(reasons(move, 'B', `This leaves White's knight on d4 where the ${by} can take it.`, 'Nxd5 keeps it safe.')).toEqual(taken);
    expect(reasons(move, 'B', 'Nxd5 keeps the knight on d4 safe.')).toEqual(taken);
  });
  it('asks the same of a piece that is moved to safety', () => {
    expect(reasons(knight(['Nf3', 'Ra3', 'Kd2']), 'B', left, 'Nf3 moves it to safety.')).toEqual([]);
    expect(reasons(knight(['Nf3', 'Ra3', 'Kd2', 'Rxf3', 'gxf3']), 'B', left, 'Nf3 moves it to safety.')).toEqual(taken);
  });
  it('asks the same of a piece that is protected', () => {
    expect(reasons(knight(['g3', 'Ra3']), 'B', left, 'g3 protects it.')).toEqual([]);
    expect(reasons(knight(['g3', 'Rxh4', 'gxh4']), 'B', left, 'g3 protects it.')).toEqual(taken);
  });
  it('refuses a piece that can be taken at once, also when the line does not', () => {
    expect(reasons(position(LOST_BISHOP, 'b4', { best: ['Nc4', 'Rf1+'], reply: ['Rf6'], label: 'mistake' }), 'C', 'Nc4 keeps the bishop on b7 safe.')).toEqual(['it can still be taken']);
  });
});
describe('rule 3: a loss is net', () => {
  const reason = ['it is taken back'], none = ['there is no such capture'];
  const bishop = position(TAKEN_BACK, 'Be6', { user: null, label: 'blunder', best: ['Rh6'], reply: ['Nxg5', 'Qe7', 'Nxe6', 'Qxe6'] });
  const pawn = user => position('3rr1k1/p4pp1/2p1p2p/3n4/4BPP1/1PPP3P/P4R1K/2R5 w - - 0 25', 'f5', { user, label: 'inaccuracy', best: ['c4'], reply: ['exf5', 'Rxf5'] });
  // Bxd4 exd4 Qxg4 wins the bishop. The knight is only traded.
  const two = position(TWO_PIECES, 'Bg4', { user: 'w', best: ['Nxb5'], reply: ['Bxd4', 'exd4', 'Qxg4'], label: 'blunder' });
  // dxe4 opens the file, and Rxd8 is mate. The knight itself is only traded.
  const gift = position('3r2k1/5ppp/5n2/3p4/8/8/2B2PPP/3R2K1 b - - 0 1', 'Ne4', { best: ['Kf8'], reply: ['Bxe4'], label: 'blunder' });
  const rook = position('4k3/8/5b2/8/8/8/1P6/R2QK3 w - - 0 1', 'b3', { best: ['Kd2'], reply: ['Bxa1'], label: 'blunder' });
  const other = position('4k3/8/8/8/r6N/6P1/8/4K3 w - - 0 1', 'Ng6', { label: 'great', others: ['Kd2', 'Rxh4'] });
  it.each([
    ['This loses the bishop on e6: Nxg5 Qe7 Nxe6.', bishop, 'A', reason], ['This loses the bishop on e6.', bishop, 'A', reason], ['Nxg5 attacks the bishop on e6, and then White can take the bishop on e6.', bishop, 'A', none],
    ['Black can take the pawn on f5 with exf5.', pawn(null), 'A', none], ['You can take the pawn on f5 with exf5.', pawn('b'), 'A', none],
    ['You can win the knight on d4 now: Bxd4.', two, 'B', reason], ['You can win a knight now: Bxd4.', two, 'B', reason], ['Now Bxd4 wins a knight.', two, 'B', reason], ['This loses a knight: you can play Bxd4.', two, 'A', ['the line does not show this loss']],
    ['You can take the knight on d4 with Bxd4.', two, 'A', none], ["This leaves Black's knight on d4 where the bishop can take it.", two, 'B', reason],
    ['This gives your knight away: Bxe4 takes it.', gift, 'B', reason], ['Now the bishop can take your rook on a1.', rook, 'B', reason],
    ['If you play Kd2 instead, Black can take the knight on h4.', other, 'fact', reason],
  ])('refuses what is taken back: %s', (text, move, level, expected) => expect(reasons(move, level, text)).toEqual(expected));
  it('accepts what is not', () => {
    for (const text of ['You can take the bishop on g4 with Qxg4.', 'This loses the bishop on g4.', 'This loses a piece: Bxd4 exd4 Qxg4.']) expect(reasons(two, 'A', text), text).toEqual([]);
    expect(reasons(two, 'B', 'Now Bxd4 wins a piece.')).toEqual([]);
  });
});
describe('rule 4: no side is named twice', () => {
  const out = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', reason = ['the same side is named twice'];
  const both = position('r3k3/ppp2ppp/2n5/8/3P4/8/PPP2PPP/R1B1K3 w Q - 0 1', 'Be3', { user: null });
  it.each([
    ['White lets White castle next.', position(out, 'Bb5', { user: null })], ['You let you castle next.', position(out, 'Bb5')],
    ['White protects the pawn on d4, letting White castle next.', both], ['White protects the pawn on d4, and it lets White castle next.', both],
  ])('refuses %s', (text, move) => expect(reasons(move, 'fact', text)).toEqual(reason));
  it('refuses the side that plays the move too', () => {
    const next = position('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'a3', { user: null, label: 'mistake', best: ['O-O'], reply: ['Bc5'] });
    expect(reasons(next, 'B', 'After this, Black can play Bc5, which lets Black castle next.')).toEqual(reason); expect(reasons(next, 'B', 'Now Bc5 lets Black castle next.')).toEqual([]);
  });
  it('accepts the move or the piece', () => {
    const queen = position('6k1/ppp2ppp/8/8/8/8/PPP2PPP/R2QK3 w Q - 0 1', 'Qe2', { user: null });
    for (const text of ['Qe2 lets White castle next.', 'The queen lets White castle next.', 'This lets White castle next.']) expect(reasons(queen, 'fact', text), text).toEqual([]);
    expect(reasons(both, 'fact', 'Be3 protects the pawn on d4, letting White castle next.')).toEqual([]);
  });
});
describe('rule 5: a number of moves to mate is 1 to 3', () => {
  const LONG = ['Kc7', 'Kb1', 'Kd7', 'Ka1', 'Kc7', 'Kb1', 'Kb8', 'Rg7', 'Kc8', 'Rh8#'], WON = '8/3k4/8/6RR/8/8/8/K7 w - - 0 1', BEST = ['Rh6', ...LONG], REPLY = ['Rh6', 'Kb8', 'Kb1', 'Ka8', 'Rg7', 'Kb8', 'Rh8#'];
  const force = position(WON, 'Rh6', { user: null, reply: LONG, lost: 'w' }), lost = user => position(ROOKS, 'Kc7', { user, best: ['Kd6'], reply: REPLY, lost: 'w', label: 'blunder' });
  it.each([
    ['White can force mate, in 5 moves at most.', force, 'fact'], [`White had mate in 6: ${BEST.join(' ')}.`, position(WON, 'Kb1', { user: null, best: BEST, won: 'w', label: 'blunder' }), 'A'],
    [`This allows mate in 4: ${REPLY.join(' ')}.`, lost(null), 'A'], [`You have mate in 4 now: ${REPLY.join(' ')}.`, lost('w'), 'B'],
  ])('refuses more: %s', (text, move, level) => expect(reasons(move, level, text)).toEqual(['too many moves to mate for a number']));
  it('accepts two, and no number at all', () => {
    expect(reasons(position(WON, 'Rh6', { ...MATE_LINE, user: null }), 'fact', 'White can force mate, in 2 moves at most.')).toEqual([]);
    expect(reasons(force, 'fact', 'White can force mate.')).toEqual([]);
  });
});

describe('the words of a comment', () => {
  const move = position(FREE_KNIGHT, 'Nxe5'), good = 'This takes the knight on e5 for free.';
  it.each([
    ['a word outside the grammar', 'This is a strong move.', ['unknown wording']],
    ['no full stop', 'This takes the knight on e5 for free', ['no full stop', 'unknown wording']],
    ['no capital letter', 'this takes the knight on e5 for free.', ['no capital letter', 'unknown wording']],
    ['a doubled word', 'This takes the the knight on e5 for free.', ['doubled word', 'unknown wording']],
    ['a doubled space', 'This takes  the knight on e5 for free.', ['unknown wording']],
    ['two sentences in one', 'This takes the knight on e5. This wins a piece.', ['unknown wording']],
    ['a wrong article', 'This takes a knight on e5 for free.', ['unknown wording']],
    ['a wrong plural', 'This takes the knights on e5 for free.', ['unknown wording']],
    ['an engine', 'The engine takes the knight on e5.', ['forbidden word', 'unknown wording']],
    ['a depth', 'This wins a piece at depth 12.', ['forbidden word', 'unknown wording']],
    ['a score', 'This is +1.5 now.', ['forbidden word', 'unknown wording']],
    ['a percentage', 'This wins 60% more.', ['forbidden word', 'unknown wording']],
    ['centipawns', 'This wins 60 centipawns.', ['forbidden word', 'unknown wording']],
    ['an evaluation', 'The evaluation goes up.', ['forbidden word', 'unknown wording']],
    ['a cause at the wrong level', 'This wins a piece because nothing protects it.', ['only level A may say this', 'unknown wording']],
  ])('refuses %s', (name, text, expected) => expect(reasons(move, 'fact', text)).toEqual(expected));
  it('refuses a cause outside level A', () => {
    const lost = position(TWO_PIECES, 'Bg4', { best: ['Nxb5'], reply: ['Bxd4'], label: 'blunder' });
    expect(reasons(lost, 'A', 'This loses a piece.')).toEqual([]);
    expect(reasons(lost, 'B', 'This loses a piece.')).toEqual(['only level A may say this', 'not allowed at this level']);
    expect(reasons({ ...lost, label: 'best' }, 'A', 'This loses a piece.')).toEqual(['wrong label for this sentence']);
  });
  it('takes back the piece that took the offer', () => {
    const left = position('r3nr2/1ppqbpkp/2n4B/1p1pP3/3P4/2N2P1P/PPPQ4/2KR4 b - - 1 16', 'Kh8', { reply: ['Rg1'], label: 'best', special: 'brilliant', offer: { square: 'f8', piece: 'r', take: 'h6f8' } }), first = 'You leave the rook on f8 to be taken.';
    expect(reasons(left, 'fact', first, 'If White takes it with Bxf8, you can take back with Bxf8.')).toEqual([]);
    expect(reasons(left, 'fact', first, 'If White takes it with Bxf8, you can take back with Qe6.')).toEqual(['it does not take back']);
  });
  it('forces mate only when every reply allows it', () => {
    const left = position('r1b2rk1/2b2ppp/p2q4/2Np4/1P2pBn1/2P3P1/P1B2P1P/R2QR1K1 b - - 2 20', 'Qf6', { reply: ['Qd4'], label: 'best', special: 'brilliant', offer: { square: 'c7', piece: 'b', take: 'f4c7' } }), first = 'You leave the bishop on c7 to be taken.';
    expect(reasons(left, 'fact', first, 'If White takes it with Bxc7, you can play Qxf2+, which forces mate.')).toEqual([]);
    expect(reasons(left, 'fact', first, 'If White takes it with Bxc7, you can play Qxc3, which forces mate.')).toEqual(['there is a reply without a mate after it']);
  });
  // Winning chances: 300 is 75.1, 220 is 69.2, 120 is 60.9, 0 is 50, -180 is 34, -300 is 24.9, -500 is 13.7.
  it.each([
    ['This turns a winning game into a losing one for you.', [400, -300], [280, -300], [400, 0]],
    ['This turns a winning game into an even one for you.', [400, 20], [250, 20], [400, 150]],
    ['This throws away most of your advantage.', [300, 30], [100, 0], [300, 200]],
    ['This gives back a large part of your advantage.', [400, 120], [150, 60], [400, 20]],
    ['This turns a good game into a difficult one for you.', [200, -200], [400, -200], [200, 0]],
    ['This turns an even game into a difficult one for you.', [0, -200], [200, -200], [0, -100]],
    ['This makes a difficult game much harder for you.', [-150, -400], [0, -400], [-150, -200]],
    ['Your position gets much worse after this.', [100, -100], [100, 50], [0, 0]],
  ])('tests against the chances: %s', (text, right, ...wrong) => {
    const of = (cps, label = 'mistake') => position(ITALIAN, 'd3', { best: ['O-O'], label, cps });
    expect(reasons(of(right), 'B', text)).toEqual([]); for (const cps of wrong) expect(reasons(of(cps), 'B', text)).toEqual(['the chances do not say this']);
    expect(reasons(of(right, 'inaccuracy'), 'B', text)).toEqual(['wrong label for this sentence']); expect(reasons(of([null, null]), 'B', text)).toEqual(['there is no evaluation']);
  });
  it('tells the reader what the error of the other side means', () => {
    const of = (cps, user = 'b') => position(ITALIAN, 'd3', { best: ['O-O'], label: 'mistake', cps, user });
    expect(reasons(of([0, -200]), 'B', 'Now you are clearly better.')).toEqual([]); expect(reasons(of([0, -100]), 'B', 'Now you are clearly better.')).toEqual(['the chances do not say this']); expect(reasons(of([0, -200], 'w'), 'B', 'Now you are clearly better.')).toEqual(['the reader is not the other side']);
    expect(reasons(of([300, 0]), 'B', 'This lets you back into the game.')).toEqual([]); expect(reasons(of([300, 200]), 'B', 'This lets you back into the game.')).toEqual(['the chances do not say this']);
    expect(reasons(of([0, -200]), 'B', 'This turns an even game into a difficult one for White.')).toEqual([]); expect(reasons(of([0, -200]), 'B', 'This turns an even game into a difficult one for you.')).toEqual(['wrong side']);
  });
  it('calls a piece unprotected only when nothing reaches it, not even a king that could not take', () => {
    const knights = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', attack = position(knights, 'Ng5');
    expect(reasons(attack, 'fact', 'Ng5 attacks the pawn on f7.')).toEqual([]); expect(reasons(attack, 'fact', 'Ng5 attacks the unprotected pawn on f7.')).toEqual(['it is protected']); expect(reasons(attack, 'fact', 'The knight attacks the pawn on f7, which nothing protects.')).toEqual(['it is protected']);
  });
  it('says that the better move prevents a reply only when it does', () => {
    const of = best => position('rnbqkbnr/pppp1ppp/8/4p3/3P4/2N5/PPP1PPPP/R1BQKBNR b KQkq - 0 2', 'Nc6', { best: [best], reply: ['d5'], label: 'mistake', user: null }), told = 'Now White can play d5, which attacks the knight on c6.';
    expect(reasons(of('exd4'), 'B', told, 'exd4 was better: it prevents this.')).toEqual([]); expect(reasons(of('d6'), 'B', told, 'd6 was better: it prevents this and opens a path for the bishop on c8.')).toEqual([]);
    expect(reasons(of('exd4'), 'B', 'exd4 was better: it prevents this.')).toEqual(['no reply was told before it']);
    const same = position('r1bqkbnr/pppp1ppp/2n5/4p3/3P4/2N5/PPP1PPPP/R1BQKBNR b KQkq - 0 3', 'a6', { best: ['h6'], reply: ['d5'], label: 'mistake', user: null }); expect(reasons(same, 'B', told, 'h6 was better: it prevents this.')).toEqual(['the reply does the same after the better move']);
  });
  it('prevents a loss that the reader could have won', () => {
    const of = best => position('r1b1kbnr/ppppqppp/2n5/4P3/8/5N2/PPP1PPPP/RNBQKB1R w KQkq - 3 4', 'e6', { best: [best], reply: ['dxe6'], label: 'mistake', user: 'b' }), told = 'You can win a pawn now: dxe6.';
    expect(reasons(of('Bg5'), 'B', told, 'Bg5 was better: it prevents this and attacks the queen on e7.')).toEqual([]);
    expect(reasons(position('rnbqkbnr/ppp1pppp/8/3p4/8/2N2N2/PPPPPPPP/R1BQKB1R b KQkq - 0 2', 'a6', { best: ['h6'], reply: ['Nxd5'], label: 'mistake', user: 'w' }), 'B', 'You can win a pawn now: Nxd5.')).not.toEqual([]);
  });
  it('says what a threat would do', () => {
    const of = (san, text) => reasons(position('rnbqkb1r/pppp1ppp/5n2/4P3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3', san, { best: ['Nd5'], label: san === 'Nd5' ? 'best' : 'mistake', threatBefore: ['exf6'] }), san === 'Nd5' ? 'fact' : 'B', text);
    expect(of('Nd5', 'White was threatening exf6, which wins a piece for a pawn, and this stops it.')).toEqual([]); expect(of('Nd5', 'White was threatening exf6, which wins a bishop, and this stops it.')).toEqual(['it takes another piece']);
    expect(of('a6', 'White was threatening exf6, which wins a piece for a pawn, and this does not stop it.')).toEqual([]); expect(of('a6', 'White was threatening exf6, which gives check, and this does not stop it.')).toEqual(['it is not check']);
  });
  it('says what comes next only when it is possible already', () => {
    const next = position('r1bqkbnr/pppp1ppp/8/4N3/8/8/PPP1PPPP/RNBQKB1R b KQkq - 0 4', 'Bd6', { best: ['h5'], reply: ['g3', 'Bxe5'], label: 'excellent' });
    expect(reasons(next, 'fact', 'Next, you can play Bxe5, which wins a knight.')).toEqual([]); expect(reasons(next, 'fact', 'Next, you can play Bxe5, which wins a bishop.')).toEqual(['it takes another piece']);
    expect(reasons(position('r1bqkbnr/pppp1ppp/8/4N3/8/8/PPP1PPPP/RNBQKB1R b KQkq - 0 4', 'Bd6', { reply: ['Nc4', 'Bxh2'], label: 'excellent' }), 'fact', 'Next, you can play Bxh2, which takes the pawn on h2.')).toEqual(['it is not possible yet']);
  });
  it('moves a piece to safety, and takes back, only when that is so', () => {
    const hit = 'rnbqkb1r/pppp1ppp/5n2/4P3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3', safe = position(hit, 'Nd5');
    expect(reasons(safe, 'fact', 'You move the knight to safety.')).toEqual([]); expect(reasons(position('rnbqkbnr/pppp1ppp/8/4p3/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 2', 'Nf6'), 'fact', 'You move the knight to safety.')).toEqual(['it was not in danger']);
    const back = position('r1bqkbnr/pppp1ppp/8/4n3/8/5N2/PPP1PPPP/RNBQKB1R w KQkq - 0 4', 'Nxe5'); expect(reasons(back, 'fact', 'Nxe5 takes a knight.')).toEqual([]); expect(reasons(back, 'fact', 'Nxe5 takes a pawn.')).toEqual(['the move does not take it']); expect(reasons(back, 'fact', 'The knight takes a knight.')).toEqual(['without its square the capture needs a named move']); expect(reasons(back, 'fact', 'Nxe5 takes back.')).toEqual(['nothing is taken back there']);
  });
  it('reads the chances from the side that moved, and a mate as certain', () => {
    const black = position('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 5 4', 'a6', { best: ['Nxe4'], label: 'blunder', cps: [-400, 300] });
    expect(reasons(black, 'B', 'This turns a winning game into a losing one for you.')).toEqual([]);
    const mated = { ...black, after: { ...black.after, cp: null, mate: 3, winner: 'w' } }; expect(reasons(mated, 'B', 'This turns a winning game into a losing one for you.')).toEqual([]);
    expect(reasons(black, 'B', "This throws away most of White's advantage.")).toEqual(['wrong side']);
  });
  it('brings a piece out and can castle next', () => {
    const ready = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 5 4', bare = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
    expect(reasons(position(ready, 'Bc5'), 'fact', 'You bring the bishop out and can castle next.')).toEqual([]); expect(reasons(position(ready, 'Bc5', { user: null }), 'fact', 'Black brings the bishop out and can castle next.')).toEqual([]);
    expect(reasons(position(ready, 'Bc5'), 'fact', 'You bring the knight out and can castle next.')).not.toEqual([]); expect(reasons(position(bare, 'Bc5'), 'fact', 'You bring the bishop out and can castle next.')).not.toEqual([]);
  });
  it('keeps each kind of sentence at its level', () => {
    const reply = position(QUEEN_CHECK, 'Nxc4', { best: ['O-O'], reply: ['Qa4+'], label: 'mistake' }), text = 'Now White can play Qa4+, which gives check.';
    expect(reasons(reply, 'B', text)).toEqual([]); expect(reasons(reply, 'A', text)).toEqual([]); expect(reasons(reply, 'C', text)).toEqual(['not allowed at this level']);
    expect(reasons(reply, 'C', 'This takes the pawn on c4.')).toEqual(['not allowed at this level']); expect(reasons(reply, 'D', 'This takes the pawn on c4.')).toContain('unknown level');
  });
  it('uses one name for the reader in the whole comment', () => {
    expect(reasons(move, 'fact', 'You take the knight on e5.', 'White wins a piece.')).toEqual(['the reader is "you"']);
    expect(reasons(move, 'fact', 'You take the knight on e5.', 'You wins a piece.')).toEqual(['wrong form of a verb']);
  });
  it('refuses a repeated sentence, a fourth sentence and more than 45 words', () => {
    expect(reasons(move, 'fact', good, good)).toEqual(['the same sentence twice']);
    expect(reasons(move, 'fact', good, 'This goes to e5.', 'This wins a piece.', 'This wins a pawn.')).toContain('too many sentences');
    const long = 'You take the knight on e5 for free, and it wins a piece.', from = 'From e5 the knight attacks the pawn on d7 and the pawn on f7 at the same time.', name = 'Nxe5 takes the knight on e5 for free, and it attacks the pawn on d7 and the pawn on f7 at the same time.';
    expect(reasons(move, 'fact', long, from)).toEqual([]); expect(reasons(move, 'fact', long, from, name)).toEqual(['too many words']);
    expect(reasons(move, 'fact')).toEqual(['the comment has no sentences']);
  });
  it('does not read the name of an opening as its own words', () => {
    const opening = { name: 'Depth Charge Gambit', variation: 'Engine Engine Line' };
    expect(reasons(position(ITALIAN, 'O-O', { opening }), 'book', 'This is the Depth Charge Gambit, Engine Engine Line.')).toEqual([]);
  });
});

describe('the data of a comment', () => {
  const move = position(LOST_BISHOP, 'b4', { best: ['Bd5'], reply: ['Rf6', 'Ne4'], label: 'mistake' });
  const data = rest => checkComment(comment('fact', ['This goes to b4.'], rest), move).problems;
  it('accepts squares, arrows and legal lines', () => expect(data({ squares: ['b4'], arrows: [['b3', 'b4']], punishment: ['f8f6', 'd6e4'], better: ['b7d5'] })).toEqual([]));
  it.each([
    ['a square off the board', { squares: ['b9'] }, 'squares are not valid'], ['squares that are missing', { squares: undefined }, 'squares are not valid'], ['an arrow with one end', { arrows: [['b3']] }, 'arrows are not valid'], ['an arrow to itself', { arrows: [['b3', 'b3']] }, 'arrows are not valid'],
    ['a punishment from the wrong position', { punishment: ['d6e4'] }, 'punishment is not a legal line'], ['an illegal second move', { punishment: ['f8f6', 'f8f1'] }, 'punishment is not a legal line'], ['a better line after the move', { better: ['f8f6'] }, 'better is not a legal line'],
    ['notation in place of UCI', { better: ['Bd5'] }, 'better is not a line of moves'], ['no line', { punishment: null }, 'punishment is not a line of moves'],
  ])('refuses %s', (name, rest, reason) => expect(data(rest)).toEqual([{ sentence: null, reason }]));
  it('tests the move data before it believes them', () => {
    expect(reasons({ ...move, before: { ...move.before, played: 'b3b5' } }, 'fact', 'This goes to b4.')).toEqual(['the played move is not legal']);
    expect(reasons({ ...move, after: { ...move.after, fen: move.before.fen } }, 'fact', 'This goes to b4.')).toEqual(['the position after the move is another one']);
    expect(reasons({ ...move, previous: { fen: START, played: 'e2e4' } }, 'fact', 'This goes to b4.')).toEqual(['the move before does not lead to this position']);
    expect(reasons({ ...move, before: { ...move.before, line: ['b7a1'] } }, 'C', 'Bd5 was better.')).toEqual(['a saved line is not legal']);
    // Checked in the position before, White cannot pass, so no threat of Black can be claimed.
    expect(reasons({ ...position('4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', 'Be3'), threatBefore: ['e8e1'] }, 'fact', 'Black was threatening Rxe1, and this stops it.')).toEqual(['impossible position']);
  });
  it('never throws', () => {
    const inputs = [undefined, null, 0, '', 'text', [], {}, { sentences: 'text' }, { sentences: [null, 3, {}, ''] }, { sentences: ['This castles.'], level: {} }];
    const moves = [undefined, null, 7, [], {}, { before: null, after: null }, { before: { fen: 'x' }, after: { fen: 'y' } }, { ...move, user: 'x' }, { ...move, before: { ...move.before, line: 'b4' } }, { ...move, after: { fen: move.after.fen } }, { ...move, opening: 5, offer: 'a', levels: 3, history: 'no' }];
    for (const one of inputs) for (const other of moves) { const result = checkComment(one, other); expect(result.ok).toBe(false); expect(result.problems.length).toBeGreaterThan(0); }
  });
  it('changes nothing in its input and gives the same answer again', () => {
    const one = comment('A', ['This loses the bishop on b7.', 'Bd5 keeps it safe.']), before = JSON.stringify([one, move]), first = checkComment(one, move);
    expect(checkComment(one, move)).toEqual(first); expect(JSON.stringify([one, move])).toBe(before);
  });
});

describe('the search', () => {
  it('says so when it reaches its limit', () => {
    const crowd = 'qrbnkbnr/qqqqqqqq/8/8/8/8/QQQQQQQQ/QRBNKBNR w - - 0 1';
    expect(reasons(position(crowd, 'Qxd7+'), 'fact', 'This wins the queen.')).toEqual(['not finished']);
    // What needs no search is still tested.
    expect(reasons(position(crowd, 'Qxd7+'), 'fact', 'This wins the queen.', 'This gives check.')).toEqual(['not finished']);
  });
  it('counts what a check, a mate or a stalemate changes', () => {
    // The knight is free, but the rook that takes it leaves the back rank, and Re1 is mate.
    expect(reasons(position('4r1k1/5ppp/8/8/8/8/n4PPP/R5K1 w - - 0 1', 'Rxa2'), 'fact', 'This takes the knight on a2 for free.')).toEqual([]);
    expect(reasons(position('4r1k1/5ppp/8/8/8/8/n4PPP/R5K1 w - - 0 1', 'Rxa2'), 'fact', 'This wins a piece.')).toEqual(['it does not win that much']);
    // Taking the rook is stalemate.
    expect(reasons(position('k7/2r5/1K6/8/8/8/8/2Q5 w - - 0 1', 'Qxc7'), 'fact', 'This wins a rook.')).toEqual(['it does not win that much']);
  });
  it.each([START, GREAT, MISS, QUEEN_CHECK, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3'])('has the moves of chess.js, two plies deep: %s', fen => {
    const same = node => expect(legalMovesOf(node.fen()).sort()).toEqual(node.moves({ verbose: true }).map(move => move.lan).sort());
    const chess = new Chess(fen); same(chess);
    for (const san of chess.moves()) { chess.move(san); expect(legalMovesOf(chess.fen())).toHaveLength(chess.moves().length); chess.undo(); }
  });
});
