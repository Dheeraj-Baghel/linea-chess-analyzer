import { Chess } from 'chess.js';
import { terminalPosition, uciMove } from '../../chess.js';

// Every position of the game, from the start to the one after the last move. `command` carries
// the whole history, so the engine sees repetitions and the fifty-move count.
// `claimableDraw` is recorded because such a position is not finished: play may go on, and
// only the players decide. Grading needs to know that it was there.
export function reviewPositions(game) {
  const chess = new Chess(game.initialFen), positions = [];
  for (let ply = 0; ply <= game.moves.length; ply++) {
    const finished = terminalPosition(chess);
    positions.push({
      ply, fen: chess.fen(), played: game.moves[ply]?.uci ?? null, legalMoves: chess.moves().length,
      claimableDraw: finished ? null : chess.isThreefoldRepetition() ? 'threefold-repetition' : chess.isDrawByFiftyMoves() ? 'fifty-move-rule' : null,
      finished: finished && ruleResult(finished),
      command: `position fen ${game.initialFen}${ply ? ` moves ${game.moves.slice(0, ply).map(move => move.uci).join(' ')}` : ''}`,
    });
    if (ply < game.moves.length) chess.move(uciMove(game.moves[ply].uci));
  }
  return positions;
}

// One result shape for both sources. Scores are from White's point of view. `cp` and `mate`
// are never both set: `mate` is the number of moves, positive when White mates and negative
// when Black does; 0 means the board is already checkmate, and `winner` says for whom.
function ruleResult({ reason, winner }) {
  return { source: 'rules', reason, cp: reason === 'checkmate' ? null : 0, mate: reason === 'checkmate' ? 0 : null, winner, bestMove: null, line: [], depth: 0, nodes: 0, capped: false };
}
export function engineResult(data, settings) {
  const line = data.lines[0];
  if (!line?.pv.length || !Number.isInteger(line.depth)) throw new Error('The engine returned no evaluation.');
  const mate = line.mate ?? null;
  return {
    source: 'engine', reason: null, cp: mate === null ? line.cp + 0 : null, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b',
    // The score belongs to this line, so the best move is its first move.
    bestMove: line.pv[0], line: [...line.pv], depth: line.depth, nodes: data.nodes,
    // Stopped by the node limit. The engine names the depth it was working on, finished or
    // not, so the depth alone does not tell.
    capped: line.depth < settings.depth || data.nodes >= settings.nodes,
  };
}
