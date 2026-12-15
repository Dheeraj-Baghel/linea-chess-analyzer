import { moveLabel, PIECE_NAMES } from './chess.js';
import { moveMeaning } from './moveMeaning.js';

// Only narrow, concrete motifs. A pair of low scores alone is not a pattern.
const practice = {
  'ignored-threat': 'Both moves left an existing attack unanswered. What could the opponent take before you moved?',
  'allows-capture': 'Both moves allowed a capture without an immediate recapture. Check the landing square and anything left behind.',
  'abandoned-defense': 'Both moves took a defender away. Which piece depended on it?',
  'allows-pressure': 'In both lines the opponent can attack a piece. Find the attacking move before choosing a defense.',
  'allows-mate': 'Both positions allowed mate in one. Look for every legal check before moving.',
  'allowed-fork': 'Both moves allowed a knight fork. Which checking square could you cover?',
  'missed-fork': 'Both positions offered a knight fork. Look for checks that also attack a second piece.',
  'allows-trade': 'Both lines featured a costly exchange. Follow each recapture through to the end.',
  'doubled-pawns': 'Both moves doubled pawns. Compare the resulting files before committing to the capture.',
  'isolated-pawn': 'Both moves left a pawn isolated. Which piece could defend it afterward?',
  'king-exposure': 'Both pawn moves opened a line for a check. Trace that line back to your king.',
  // Endgame motifs.
  'stalemate-trap': 'Both moves gave stalemate from a winning position. Which legal move did you leave the king?',
  'stalemate-draw': 'Both moves gave stalemate. Check the lone king still has a move before a quiet move.',
  'win-to-draw': 'Both moves gave away a proven win. Which king square or pawn move kept it?',
  'draw-to-loss': 'Both moves gave away a proven draw. Find the one square that held.',
  'race-lost': 'Both moves lost a tempo in a pawn race. Count the pushes for each side first.',
  'leaves-square': 'Both moves let a passed pawn run. Could your king still reach its promotion square?',
  'missed-opposition': 'Both positions offered the opposition. Which king move made the opponent give way?',
  'missed-promotion': 'Both positions allowed a safe promotion at once. What did waiting allow?',
  'promotion-lost': 'Both promotions lost the new queen at once. Which piece covered the promotion square?',
  'allows-perpetual': 'Both moves allowed a perpetual check. Where could your king have hidden?',
  'loosens-net': 'Both moves gave the lone king more room. Which move kept it confined?',
  'short-check': 'Both checks came from too close. From which square would the rook have been out of reach?',
  'missed-rook-seventh': 'Both positions offered the rook an active post. Compare what each rook move attacked.',
  'missed-rook-behind-pawn': 'Both positions let the rook go behind a passed pawn. Find that file first.',
  'missed-king-cut-off': 'Both positions let the rook cut the king off. Which file separated king and pawn?',
};

function drillFor(kind, earlier, current) {
  if (kind === 'allows-capture' || kind === 'ignored-threat') {
    const first = earlier.response[0], second = current.response[0];
    if (first.captured === second.captured && first.to !== second.to) {
      return `In both positions, a ${PIECE_NAMES[first.captured]} could be taken without an immediate recapture. What attacks ${first.to} after ${earlier.move.san} and ${second.to} after ${current.move.san}?`;
    }
  }
  return practice[kind];
}

function eligible(move, record, ply, color, generation) {
  const p = record?.provenance;
  return move?.color === color && p?.color === color && p.ply === ply && p.uci === move.uci &&
    p.scope !== 'variation' && p.generationId === generation.id && p.gameSignature === generation.game.signature &&
    record.before?.fen === move.before && record.after?.fen === move.after &&
    !record.provisional && !record.recheck?.provisional && record.loss > 3 &&
    ['inaccuracy','mistake','blunder','miss'].includes(record.type);
}

// Yield between prior decisions so a long review can be interrupted when
// the user changes moves. Only the recorded, selected side is eligible.
export function* practiceHistory({ game, records, generation, color, ply, explanation, openingGuide }) {
  const kind = explanation?.selection.kind;
  const move = game.moves[ply - 1];
  if (!generation?.id || !generation.game?.signature || !practice[kind] || !(explanation.middlegame || explanation.endgame) ||
      !eligible(move, records[ply], ply, color, generation) || explanation.move.before !== move.before ||
      explanation.move.uci !== move.uci) return;
  const position = m => m.before.split(' ').slice(0, 4).join(' ');
  for (let index = ply - 1; index >= 1; index--) {
    const prior = game.moves[index - 1], record = records[index];
    if (prior.number <= 12) break;
    if (!eligible(prior, record, index, color, generation) || openingGuide?.[index] ||
        position(prior) === position(move)) continue;
    const earlier = moveMeaning(prior, record, { game, generation, ply: index });
    if ((earlier?.middlegame || earlier?.endgame) && earlier.selection.kind === kind) {
      yield { ply: index, label: moveLabel(prior), drill: drillFor(kind, earlier, explanation) };
      return;
    }
    yield null;
  }
}
