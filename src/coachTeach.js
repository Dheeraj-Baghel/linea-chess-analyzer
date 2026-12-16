import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';
import { normal, opponentView, side, takesOn } from './threatDetection.js';
import { outcomeShift } from './endgameOutlook.js';
import { coachVoice } from './coachVoice.js';

// The teaching layer. The bubble gives one reason; this module answers the
// questions a coach would go through for any move, each from something that
// can be checked on the board with legal moves:
//   what kind of move it is and what it does,
//   what the opponent was threatening and whether the move dealt with it,
//   why it works or what it cost,
//   why the better move was stronger,
//   the principle to remember.
// Nothing here changes the label of a move or the chosen explanation.
const ERRORS = ['inaccuracy', 'mistake', 'blunder', 'miss'];
const HOME = { w: { n: ['b1', 'g1'], b: ['c1', 'f1'] }, b: { n: ['b8', 'g8'], b: ['c8', 'f8'] } };

// Captures that win material at once: the piece taken has no defender, or it
// is worth more than the piece that takes it. One exchange deep, no more.
export function winningCaptures(board, minimum = 1) {
  return board.moves({ verbose: true }).filter(move => move.captured && move.captured !== 'k' && normal(move)).map(move => {
    const defended = takesOn(new Chess(move.after), move.to).length > 0;
    return { move, defended, gain: defended ? VALUES[move.captured] - VALUES[move.piece] : VALUES[move.captured] };
  }).filter(item => item.gain >= minimum).sort((a, b) => b.gain - a.gain || a.move.san.localeCompare(b.move.san));
}
// A threat is worth naming from two points up: a piece, or a piece for a cheaper one.
// A loose pawn is too often a gambit or a poisoned pawn to be called a threat.
const THREAT = 2;
// A promotion counts when the new queen cannot be taken at once.
const promotionBy = (board, from) => board.moves({ verbose: true }).find(move => move.promotion === 'q' && (!from || move.from === from) && !takesOn(new Chess(move.after), move.to).length);
const captureText = item => item.defended
  ? `${item.move.san}, taking the ${PIECE_NAMES[item.move.captured]} on ${item.move.to} with a ${PIECE_NAMES[item.move.piece]}`
  : `${item.move.san}, taking the ${PIECE_NAMES[item.move.captured]} on ${item.move.to} for free`;

// What the opponent could do if the player simply passed: mate in one, or a
// capture that wins material. Null in check, where no pass can be imagined.
export function standingThreat(before) {
  const view = opponentView(before);
  if (!view) return null;
  const mate = view.moves({ verbose: true }).find(move => move.san.endsWith('#'));
  if (mate) return { kind: 'mate', move: mate, text: `${mate.san}, checkmate` };
  const [capture] = winningCaptures(view, THREAT);
  if (capture) return { kind: 'capture', ...capture, text: captureText(capture) };
  const queen = promotionBy(view);
  return queen ? { kind: 'promotion', move: queen, text: `${queen.san}, making a queen` } : null;
}

// After the move: is the same threat still on the board?
// 'stopped', 'remains', or 'delayed' when only a check stands in its way.
export function threatStatus(threat, move, after) {
  if (after.isGameOver()) return 'stopped';
  let there;
  if (threat.kind === 'mate') there = after.moves().some(san => san.endsWith('#'));
  else if (threat.kind === 'promotion') there = Boolean(promotionBy(after, threat.move.from));
  else {
    // Taking the attacker ends the threat; a capture by the attacked piece starts an exchange of its own.
    if (move.to === threat.move.from) return 'stopped';
    const target = threat.move.to === move.from ? move.to : threat.move.to, piece = after.get(target);
    there = Boolean(piece && piece.color === move.color && piece.type === threat.move.captured) &&
      winningCaptures(after, THREAT).some(item => item.move.to === target);
    if (there && move.captured && target === move.to) return 'exchange';
  }
  if (there) return 'remains';
  return after.isCheck() ? 'delayed' : 'stopped';
}

// A threat the move creates: something the player could do next that was not
// possible before the move.
export function createdThreat(move, before, after) {
  const view = opponentView(after);
  if (!view) return null;
  const mate = view.moves({ verbose: true }).find(item => item.san.endsWith('#'));
  if (mate && !before.moves().some(san => san.endsWith('#')) && (!before.isCheck() || mate.from === move.to)) return { kind: 'mate', move: mate, text: `${mate.san}, checkmate` };
  const earlier = new Set(winningCaptures(before, THREAT).map(item => item.move.to));
  // In check only evasions were legal, so the earlier captures are unknown: count the moved piece alone.
  // A piece that is simply lost next move threatens nothing: something cheaper can take it, or it has no defender.
  const loose = square => { const piece = after.get(square); return Boolean(piece) && after.moves({ verbose: true }).some(reply => reply.captured && reply.to === square && (VALUES[reply.piece] < VALUES[piece.type] || after.attackers(square, piece.color).length === 0)); };
  const fresh = winningCaptures(view, THREAT).find(item => !earlier.has(item.move.to) && (!before.isCheck() || item.move.from === move.to) && !loose(item.move.from));
  if (fresh) return { kind: 'capture', ...fresh, text: captureText(fresh) };
  // A pawn that has just reached the seventh rank threatens to promote.
  const queen = move.piece === 'p' ? promotionBy(view, move.to) : null;
  return queen ? { kind: 'promotion', move: queen, text: `${queen.san}, making a queen` } : null;
}

// A quiet pawn move that takes a square away from an enemy knight or bishop
// which could have gone there: checked by playing that move and capturing.
function coveredSquare(move, before, after) {
  if (move.piece !== 'p' || move.captured || move.promotion) return null;
  const view = opponentView(before);
  if (!view) return null;
  const step = move.color === 'w' ? 1 : -1, rank = Number(move.to[1]) + step;
  for (const shift of [-1, 1]) {
    const file = String.fromCharCode(move.to.charCodeAt(0) + shift);
    if (file < 'a' || file > 'h' || rank < 1 || rank > 8) continue;
    const square = file + rank;
    if (after.get(square)) continue;
    const guarded = before.attackers(square, move.color).some(from => before.get(from)?.type === 'p');
    if (guarded) continue;
    // A bishop before a knight, so that the answer does not depend on move order.
    const visitor = view.moves({ verbose: true }).filter(item => item.to === square && 'nb'.includes(item.piece)).sort((a, b) => a.piece.localeCompare(b.piece) || a.from.localeCompare(b.from))[0];
    if (!visitor) continue;
    // After the pawn move the same piece move must be legal and the pawn must be able to take it.
    const same = after.moves({ verbose: true }).find(item => item.from === visitor.from && item.to === square);
    if (!same) continue;
    if (new Chess(same.after).moves({ verbose: true }).some(item => item.from === move.to && item.to === square)) return { square, piece: visitor.piece };
  }
  return null;
}

function improvement(move, before, after, kinds) {
  if (/[kq]/.test(move.flags)) return 'the king goes behind its pawns and the rook comes toward the centre';
  if (HOME[move.color][move.piece]?.includes(move.from)) return `it brings the ${PIECE_NAMES[move.piece]} into play`;
  if (kinds.has('open-file')) return 'the rook takes an open file';
  if (kinds.has('semi-open-file')) return 'the rook takes a half-open file';
  if (kinds.has('king-center')) return 'the king comes closer to the centre';
  if (kinds.has('passed-pawn-advance')) return 'the passed pawn comes a step closer to promotion';
  const view = opponentView(after);
  if (!view || move.piece === 'p' || move.piece === 'k') return null;
  const from = before.moves({ verbose: true }).filter(item => item.from === move.from).length;
  const to = view.moves({ verbose: true }).filter(item => item.from === move.to).length;
  return to - from >= 2 ? `from ${move.to} the ${PIECE_NAMES[move.piece]} has ${to} moves, up from ${from}` : null;
}

// One label for the move, most forcing first.
export function moveType(move, before, after, facts = []) {
  const kinds = new Set(facts.map(fact => fact.kind)), them = side(after.turn());
  const threat = standingThreat(before), status = threat ? threatStatus(threat, move, after) : null;
  const base = { threat, status };
  if (before.moves().length === 1) return { ...base, id: 'forced', label: 'Forced move', text: 'The only legal move in the position.' };
  if (after.isCheckmate()) return { ...base, id: 'mate', label: 'Checkmate', text: 'Checkmate ends the game.' };
  if (after.isCheck()) return { ...base, id: 'check', label: 'Forcing move', text: `A forcing move: ${them} has to answer the check at once.` };
  if (move.promotion) return { ...base, id: 'promotion', label: 'Promotion', text: `The pawn becomes a ${PIECE_NAMES[move.promotion]}.` };
  if (move.captured) return { ...base, id: 'capture', label: 'Capture', text: `A capture: it takes the ${PIECE_NAMES[move.captured]} on ${move.flags.includes('e') ? move.to[0] + move.from[1] : move.to}.` };
  if (before.isCheck()) return { ...base, created: createdThreat(move, before, after), id: 'evasion', label: 'Answer to a check', text: move.piece === 'k' ? 'The king steps out of check.' : 'It blocks the check.' };
  if (threat && status === 'stopped') return { ...base, id: 'defensive', label: 'Defensive move', text: `A defensive move: it answers the threat of ${threat.text}.` };
  if (kinds.has('escape-attack')) return { ...base, id: 'defensive', label: 'Defensive move', text: `A defensive move: the ${PIECE_NAMES[move.piece]} leaves a square where it was attacked.` };
  if (kinds.has('new-defense') || kinds.has('rook-support')) return { ...base, id: 'defensive', label: 'Defensive move', text: 'A defensive move: it adds a defender to a piece that was attacked.' };
  const created = createdThreat(move, before, after);
  if (created) return { ...base, created, id: 'attacking', label: 'Attacking move', text: `An attacking move: it threatens ${created.text}.` };
  const covered = coveredSquare(move, before, after);
  if (covered) return { ...base, id: 'preventive', label: 'Preventive move', text: `A preventive move: it takes ${covered.square} away from ${them}'s ${PIECE_NAMES[covered.piece]} before it can go there.` };
  if (kinds.has('king-escape')) return { ...base, id: 'preventive', label: 'Preventive move', text: 'A preventive move: the king gets an escape square before a check on the back rank can become a problem.' };
  const better = improvement(move, before, after, kinds);
  if (better) return { ...base, id: 'improving', label: 'Improving move', text: `An improving move: ${better}.` };
  return { ...base, id: 'quiet', label: 'Quiet move', text: 'A quiet move: no capture, no check and no direct threat.' };
}

// Principles, by the kind of the chosen explanation. Endgame and plan facts
// bring their own lesson; these cover the rest.
const PRINCIPLES = [
  [/^(immediate-capture-comparison|allows-capture|abandoned-defense|remove-defender|promotion-lost)/, 'Before you let go of a piece, look at every capture your opponent will have afterwards.'],
  [/^(immediate-mate-comparison|prevents-mate)/, 'Look at the opponent’s checks first. A threat of mate outranks every other plan.'],
  [/^missed-immediate-mate/, 'Look at every check before anything else: checks, then captures, then threats.'],
  [/^missed-capture/, 'Ask of every enemy piece: is it defended? A piece that nobody defends can simply be taken.'],
  [/fork/, 'Two pieces without a defender invite a fork. Look for one move that attacks both.'],
  [/absolute-pin|relative-pin/, 'A pinned piece is a poor defender and an easy target. Count it as missing from the defence.'],
  [/skewer/, 'Pieces standing on one line are a target: when the front piece must move, the one behind it falls.'],
  [/discovered/, 'When a piece moves off a line, look at what the piece behind it now attacks.'],
  [/^(allows-pressure|missed-attack|tempo-attack|new-attack)/, 'An attack that must be answered gains a move. Look for moves that develop or improve a piece and threaten something as well.'],
  [/^(answers-threat|escape-attack|new-defense|rook-support|threat-stood)/, 'Start every move by asking what the opponent’s last move threatens.'],
  [/^doubled-pawns/, 'Doubled pawns cannot protect each other. Accept them only for something in return, such as an open file.'],
  [/^isolated-pawn/, 'A pawn with no neighbours has to be defended by pieces. Keep a pawn beside it when you can.'],
  [/^lost-castling-rights/, 'Keep the right to castle until the king is safe.'],
  [/^(king-diagonal|king-escape)/, 'Every pawn move in front of the king opens a line. Check which enemy piece can use it.'],
  [/^(development|capture-development|development-and-control|development-difference|centre-and-diagonals|central)/, 'In the opening, bring a new piece into play with each move and fight for the centre.'],
  [/^(opened-route|blocked-route|route-difference|piece-activity|open-file|semi-open-file|knight-outpost)/, 'Pieces want open lines and safe squares. Before a pawn move, check which piece it frees and which it shuts in.'],
  [/^(passed-pawn|protected-passed-pawn)/, 'A passed pawn grows stronger with every step. Support it and clear the square in front of it.'],
  [/^(check|forcing-check|short-check)$/, 'A check forces a reply. Make sure it improves your position and does not just chase the king to a better square.'],
  [/^verified-sacrifice/, 'A sacrifice is sound only when you can name what you get back. Calculate the forcing replies first.'],
  [/^forces-mate/, 'When the king is short of squares, look at every check, even one that gives up material.'],
  [/^double-attack/, 'One move that attacks two things usually wins one of them. Look for checks that hit a second target.'],
  [/^line-loses-material/, 'Before you move, follow the forcing replies to the end: checks first, then captures.'],
  [/^line-wins-material/, 'Look at the forcing moves first: checks, then captures, then threats.'],
  [/^(completed-exchange|piece-exchange|simplification|missed-trade)/, 'Before a trade, ask who is left with the better pieces afterwards.'],
];
export function principleFor(kind) {
  return PRINCIPLES.find(([pattern]) => pattern.test(kind || ''))?.[1] || null;
}
const COST = {
  'win-to-level': 'By the engine’s estimate a clearly better position became about level.',
  'win-to-loss': 'By the engine’s estimate a clearly better position became clearly worse.',
  'level-to-loss': 'By the engine’s estimate a level position became clearly worse.',
};
// Where the bubble already says what kind of move it is.
const SAID = { evasion: /^check-evasion$/, forced: /^only-legal-move$/, check: /^(check|forcing-check|short-check|discovered-check|forces-mate|double-attack)$/, capture: /^(capture|recapture|completed-exchange)$/, promotion: /promotion/, mate: /./ };
// Kinds whose sentence already answers "what was threatened".
const THREAT_KINDS = new Set(['answers-threat', 'prevents-mate', 'rook-battery']);

// The teaching points for one explained move. `meaning` is the result of
// moveMeaning; `spoken` is the bubble text, so that nothing is said twice.
export function teach(meaning, record, spoken = '') {
  const move = meaning.move, before = new Chess(move.before), after = new Chess(move.after);
  const errors = ERRORS.includes(record.type), them = side(after.turn());
  const primary = meaning.facts.find(fact => meaning.supportingFactIds.includes(fact.id)) || null;
  const kind = meaning.selection.kind, type = moveType(move, before, after, meaning.facts);
  const points = [], add = (id, label, text) => { if (text && text !== spoken && !points.some(point => point.text === text)) points.push({ id, label, text }); };
  if (!SAID[type.id]?.test(kind)) add('does', 'What the move does', type.text);
  // What the opponent was threatening before the move, and what became of it.
  const { threat, status } = type;
  // A move that mates in its line has no need to answer what the opponent wanted.
  if (threat && status !== 'exchange' && !THREAT_KINDS.has(kind) && kind !== 'forces-mate' && type.id !== 'defensive' && !after.isGameOver()) {
    const outcome = status === 'stopped' ? ` ${move.san} deals with it.` : status === 'remains' ? ` After ${move.san} that is still possible.` : ` ${move.san} gives check, so that has to wait.`;
    add('threat', 'What was threatened', `${them} was threatening ${threat.text}.${outcome}`);
  }
  // Why it works, or what it cost.
  if (errors) {
    const shift = outcomeShift(record, move.color);
    if (shift && !/^engine-/.test(kind)) add('cost', 'What it cost', COST[shift]);
  } else {
    const created = type.created || (type.id !== 'quiet' && !after.isGameOver() ? createdThreat(move, before, after) : null);
    if (created && type.id !== 'attacking') add('works', 'Why it works', `It also threatens ${created.text}.`);
  }
  // Why the better move was stronger, from the two boards.
  const stronger = errors && !meaning.provisional ? meaning.alternative : null;
  let better = null;
  if (stronger && stronger.uci !== move.uci) {
    const comparative = meaning.facts.find(fact => fact !== primary && fact.level === 'comparative' && !fact.restated &&
      /^(development-difference|route-difference|candidate-plan|missed-)/.test(fact.kind) && fact.text.includes(stronger.san));
    const preferred = new Chess(stronger.after), kindOf = moveType(stronger, before, preferred);
    // Material the better move wins at once, unless the played move won as much.
    const captures = stronger.captured ? winningCaptures(before) : [], own = captures.find(item => item.move.san === move.san);
    const gain = captures.find(item => item.move.san === stronger.san), wins = gain && !(own && own.gain >= gain.gain) ? gain : null;
    // "Why" only for what can be checked: a threat met or material won. Anything else is what the move offered.
    let causal = true;
    if (threat && status === 'remains' && threatStatus(threat, stronger, preferred) === 'stopped') better = `${stronger.san} would have dealt with the threat of ${threat.move.san}.`;
    else if (wins) better = kind === 'missed-capture' ? null : `${captureText(wins)}.`;
    else {
      causal = false;
      if (wins) better = null;
      // The label says "offered", so the sentence needs neither its hedge nor the engine as its subject.
      else if (comparative) better = coachVoice(comparative.text, record.type).replace(/ This (observed difference alone does not explain the engine's judgment|is an observable difference, not a proven reason for the judgment)\.$/, '').replace(/^(Slightly better|Better|Much better) was \S+\. /, '');
      // When the bubble is already about the better move, its kind adds nothing.
      else if (!/^(candidate-plan|missed-)/.test(kind) && kindOf.text !== type.text && ['defensive', 'attacking', 'preventive', 'improving', 'check', 'mate'].includes(kindOf.id)) better = kindOf.id === 'mate' ? `${stronger.san} was checkmate.` : `${stronger.san} was ${kindOf.text.charAt(0).toLowerCase()}${kindOf.text.slice(1)}`;
    }
    if (better && !spoken.includes(better)) add('better', causal ? `Why ${stronger.san} was stronger` : `What ${stronger.san} offered`, better);
  }
  // The principle to remember: the fact's own lesson, or one for its kind.
  const principle = primary?.lesson || principleFor(kind) || (errors && threat && status === 'remains' ? principleFor('threat-stood') : null);
  if (principle && errors && !primary?.lesson) add('principle', 'Remember', principle);
  return { type: { id: type.id, label: type.label, text: type.text }, threat: threat ? { kind: threat.kind, san: threat.move.san, status } : null, points, principle };
}
