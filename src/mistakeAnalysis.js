import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';
import { defenceAgainst, normal, opponentView, replay, side, takesOn } from './threatDetection.js';
import { captures } from './coachIdeas.js';
import { combination } from './tacticalCombinations.js';

function difference(kind, text, move, best, squares, evidence = {}) {
  return { id: kind, kind, text, squares, source: 'same-root-comparison', level: 'comparative', fen: move.after,
    evidence: { root: move.before, played: move.uci, preferred: best.uci, provesClassification: false, ...evidence } };
}

// A quiet reply can attack two targets even when the same move is legal
// in both lines. Verify EACH target and each possible capture of the attacker.
function pressureDifference(move, best, reply, better) {
  if (!normal(reply) || reply.captured || reply.san.includes('+') || reply.piece === 'k') return null;
  const threatBoard = new Chess(reply.after);
  const attacks = captures(threatBoard, reply.color, reply.to)
    .filter(m => VALUES[m.captured] >= 3 && !new Chess(reply.before).attackers(m.to, reply.color).includes(reply.from))
    .sort((a, b) => VALUES[b.captured] - VALUES[a.captured]);
  if (!attacks.length || !normal(best) || better.isGameOver()) return null;
  const same = replay(better, reply);
  const other = same && new Chess(same.after);
  const targets = attacks.slice(0, 2);
  const names = targets.map(m => PIECE_NAMES[m.captured] + ' on ' + m.to).join(' and the ');
  const lead = `After ${move.san}, ${reply.san} attacks the ${names}.`;
  let fix;
  if (!same) {
    if (best.to !== reply.from && best.to !== reply.to && !better.isCheck()) return null;
    fix = `${best.san} prevents that reply.`;
  } else {
    const capture = takesOn(other, reply.to).find(m => m.from === best.to && !m.promotion);
    if (capture && !takesOn(threatBoard, reply.to).length && VALUES[capture.piece] <= VALUES[reply.piece]) {
      fix = `After ${best.san}, ${same.san} can be answered with ${capture.san}.`;
    } else {
      const saved = targets.find(t => t.to === best.from && t.captured === best.piece);
      if (!saved || takesOn(other, best.to).length) return null;
      fix = `${best.san} moves the ${PIECE_NAMES[saved.captured]} out of reach before that attack.`;
    }
  }
  return difference('allows-pressure', lead + ' ' + fix, move, best, [reply.to, ...targets.map(t => t.to)],
    { reply: reply.uci, linePly: 2 });
}

// Re-test the concrete reply on the other board. A different PV is not
// evidence that the same threat was impossible after the preferred move.
export function mistakeAnalysis(move, before, bestLine, response) {
  const best = bestLine[0], reply = response[0];
  if (!best || best.before !== move.before || best.uci === move.uci || !reply || reply.before !== move.after) return null;
  const better = new Chess(best.after);
  const threat = replay(opponentView(before), reply);
  if (reply.san.endsWith('#') && !better.isGameOver() && !better.moves().some(m => m.endsWith('#'))) {
    const cause = threat?.san.endsWith('#') ? 'leaves the mate threat unanswered' : 'allows mate in one';
    return difference('allows-mate', `${move.san} ${cause}. ${side(reply.color)} has ${reply.san}, while ${best.san} prevents an immediate mate.`,
      move, best, [reply.to], { reply: reply.uci, linePly: 2 });
  }
  if (normal(move) && normal(reply) && normal(best) && reply.captured && !best.san.endsWith('#') &&
      (VALUES[move.captured] || 0) < VALUES[reply.captured] && !takesOn(new Chess(reply.after), reply.to).length) {
    const moved = move.to === reply.to;
    // A piece that walked onto an attacked square was at its origin
    // before the move. Compare the attack on that piece at its old square.
    const victimSquare = moved ? move.from : reply.to;
    const original = before.get(victimSquare);
    if (original?.color === move.color && original.type === reply.captured) {
      const prevention = moved && best.to !== move.to
        ? (!takesOn(better, best.from === victimSquare ? best.to : victimSquare).length && !better.isGameOver()
          ? { text: best.san + ' keeps the ' + PIECE_NAMES[reply.captured] + ' out of reach on ' + (best.from === victimSquare ? best.to : victimSquare) + '.' } : null)
        : !moved && defenceAgainst(reply, best);
      if (prevention) {
        const known = !moved && threat?.captured === reply.captured && !takesOn(new Chess(threat.after), reply.to).length;
        const victim = PIECE_NAMES[reply.captured];
        const effect = moved ? `puts the ${victim} on ${reply.to}`
          : known ? `ignores the attack on the ${victim} on ${reply.to}`
          : `leaves the ${victim} on ${reply.to} exposed`;
        const text = `${move.san} ${effect}. ${reply.san} takes it without an immediate recapture. ${prevention.text}`;
        return difference(known ? 'ignored-threat' : 'allows-capture', text, move, best, [reply.to],
          { reply: reply.uci, linePly: 2, answer: prevention.back ? [prevention.take.lan, prevention.back.lan] : [] });
      }
    }
  }
  const allowed = combination(response);
  if (allowed && !better.isGameOver() && !replay(better, reply)) {
    return difference('allows-' + allowed.kind, `${allowed.text} ${best.san} prevents ${reply.san}.`,
      move, best, allowed.squares, { reply: reply.uci, linePly: allowed.length + 1 });
  }
  return pressureDifference(move, best, reply, better);
}
