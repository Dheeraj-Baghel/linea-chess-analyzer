import { KING, PAWN, QUEEN, ROOK, VALUE, attackers, colorOf, findMove, inCheck, index, legalMoves, make, name, other, parse, pass, typeOf, uci } from '../facts/position.js';
import { bestCapture, gainOf, within, worth } from '../facts/material.js';
import { ERROR_LABELS, moveFacts } from '../facts/index.js';
import { replay } from '../facts/threats.js';
import { ANSWERS, CAPTURES, CONCRETE, best, doesOf, protectedFrom, sceneOf } from './does.js';
import { changed, lateLoss } from './changes.js';
import { chanceFor } from '../grading/grade.js';
import { checkComment } from './check.js';
import { PIECES, amount, ing, joined, openingName, pieceOn, san, side } from './words.js';

// A comment for one move. The plan lists what could be said, the most telling first; the checker
// reads each finished text, and the first one that passes is taken. The last one is always true.
// Which wording is used follows from the number of the move, so a game always reads the same and
// neighbours differ.
export const COACH_VERSION = 'linea-coach-1';
const STRENGTH = { inaccuracy: 'a little better', mistake: 'better', blunder: 'much better' }, RISKY = 5, LONGEST_MATE = 3, LINE = 5, EQUAL = 2, WINS = 80, TELLING = 29, SMALL = 20, SEEN = new Set(['takes the king out of check']);

// The proofs of one comment share a limit, counted in positions, so every device says the same.
const LIMIT = 300000;
export const coach = (input, { facts = moveFacts(input), check = checkComment } = {}) => within(LIMIT, () => compose(input, facts, check));
function compose(input, facts, check) {
  const c = contextOf(input, facts), view = viewOf(input, c), failed = [], seen = new Set();
  const accepted = draft => {
    const comment = finished(draft, c), text = comment.sentences.join(' '); if (seen.has(text)) return null; seen.add(text);
    const verdict = check(comment, view); if (verdict.ok) return { version: COACH_VERSION, ...comment, failed };
    failed.push({ text, problems: verdict.problems });
    // Of two reasons for the better move only one was refused: the other one may still stand.
    const [bad] = verdict.problems, halves = verdict.problems.length === 1 && c.halves.get(bad.sentence); if (!halves) return null;
    for (const half of halves) { const found = accepted({ ...draft, sentences: draft.sentences.map(item => item === bad.sentence ? half.text : item), clauses: draft.clauses.filter(item => !half.without.includes(item)) }); if (found) return found; } return null;
  };
  for (const build of planOf(c)) { const draft = build(), found = draft?.sentences.length ? accepted(draft) : null; if (found) return found; }
  return { version: COACH_VERSION, sentences: [], level: 'none', facts: [], squares: [], arrows: [], punishment: [], better: [], dull: true, failed };
}

function contextOf(input, facts) {
  const { before: from, after: to, previous = null, user = null, label, special = null } = input, before = parse(from.fen), move = findMove(before, from.played), earlier = previous?.played ? findMove(parse(previous.fen), previous.played) : null;
  const scene = sceneOf(before, move, earlier), X = side(scene.mover, user), Y = side(scene.foe, user), line = from.result?.line ?? [], answer = to.result?.line ?? [];
  const bestMove = line[0] ? findMove(before, line[0]) : null, reply = answer[0] ? findMove(scene.after, answer[0]) : null;
  return {
    ...scene, input, facts, label, special, X, Y, line, answer, bestMove, reply, turn: input.ply ?? 0, avoid: input.avoid ?? '',
    played: san(before, move), better: bestMove && bestMove !== move ? san(before, bestMove) : null, response: reply ? san(scene.after, reply) : null, piece: PIECES[move.piece],
    does: doesOf(scene, facts?.facts, X.name),
    // Worked out only when a sentence asks for them: most sound moves never do.
    halves: new Map(),
    get betterDoes() { return this.better ? this.keptBetter ??= doesOf(sceneOf(before, bestMove, earlier), undefined, X.name) : []; },
    get replyDoes() { return reply ? this.keptReply ??= doesOf(sceneOf(scene.after, reply, move), undefined, Y.name) : []; },
  };
}
export const viewOf = (input, c) => ({
  user: input.user ?? null, previous: input.previous ? { fen: input.previous.fen, played: input.previous.played } : null, label: input.label, special: input.special ?? null, legalMoves: input.legalMoves ?? legalMoves(c.before).length, history: input.history ?? [],
  before: { fen: input.before.fen, played: input.before.played, line: c.line, mate: input.before.result?.mate ?? null, winner: input.before.result?.winner ?? null, cp: input.before.result?.cp ?? null },
  after: { fen: input.after.fen, line: c.answer, mate: input.after.result?.mate ?? null, winner: input.after.result?.winner ?? null, cp: input.after.result?.cp ?? null },
  levels: input.levels ?? null, others: input.others ?? null, loss: input.loss ?? null, offer: input.offer ?? null, opening: input.opening ?? null,
  threatBefore: c.facts?.threat?.before?.evidence.moves ?? null, threatAfter: c.facts?.threat?.after && !c.facts.threat.after.evidence.afterCheck ? c.facts.threat.after.evidence.moves : null,
});

// ---- Small parts
const firstWord = text => text.split(/[ ,.:]/)[0];
function pick(c, list) {
  const variants = list.filter(Boolean); if (!variants.length) return null; const start = c.turn % variants.length, turned = [...variants.slice(start), ...variants.slice(0, start)];
  return turned.find(text => firstWord(text) !== c.avoid) ?? turned[0];
}
const say = (level, sentences, clauses = [], more = {}) => ({ level, sentences: sentences.filter(Boolean).flatMap(text => text.split('\n')), clauses: clauses.filter(Boolean), ...more });
// A better move is named already, so "it castles" or "it gives check" would add nothing.
// Neither would a square that some piece can no longer use, or a king that is a step nearer.
const THIN = new Set(['castles', 'covers-entry', 'stops-advance', 'king-to-centre', 'king-to-passed-pawn']);
// After an error, only what the played move does not do as well; of a check that both give, what it attacks.
const own = c => usable(c.betterDoes).flatMap(item => item.type === 'check' && item.also && c.does.some(mine => mine.type === 'check') ? { ...item.also, type: 'attacks-piece', weight: item.weight, dull: false } : item).filter(item => !c.does.some(mine => mine.text === item.text || mine.type === 'check' && mine.also?.text === item.text) && !(item.about && /^(?:protects|attacks|supports)/.test(item.text) && attackers(c.after, index(item.about), c.mover).includes(c.move.to)));
const usable = clauses => clauses.filter(clause => !THIN.has(clause.type) && !(clause.type === 'check' && !clause.also)).map(clause => clause.whole ? { ...clause, whole: null } : clause);
const wasBetter = c => c.bestMove.castle && !c.move.castle ? `Castling was ${STRENGTH[c.label]}.` : `${c.better} was ${STRENGTH[c.label]}.`;
// The second thing a move does. "with check" when it is one, and otherwise one of several ways.
const ALSO = new Set(['enables-castling', 'blocks-check', 'unpins', 'opens-path', 'king-escape', 'frees-passed-pawn']);
function tailOf(c, first, clause, free = true) {
  const text = free && ['passed-pawn', 'near-queen'].includes(clause.type) ? clause.text : clause.short ?? clause.text; if (first.includes(', which')) return `, and it ${text}`; if (clause.type === 'check') return clause.also ? `, ${ing(clause.also.text)}` : ' with check'; if (clause.alone) return `, ${ing(text)}`;
  if (ALSO.has(clause.type) && c.turn % 2 && /^(?:puts?|brings?|moves?) /.test(first)) return `, which also ${text}`; if (free && c.turn % 5 === 0) return `, and it ${text}`; if (free && c.turn % 5 === 3) return `.\nIt also ${text}`; return `, ${ing(text)}`;
}
// What the played move does, in one sentence.
function playedSentence(c, clauses) {
  const [first, second] = clauses; if (!first) return null; if (first.whole) return first.whole;
  // "attacks the unprotected queen" leaves room for a second thing.
  const top = second && first.short?.startsWith('attacks the unprotected') ? { ...first, text: first.short } : first, tail = second ? tailOf(c, top.text, second) : top.also ? `, ${ing(top.also.text)}` : '';
  if (second && ['passed-pawn', 'near-queen'].includes(second.type) && CAPTURES.has(top.type)) return `${c.played} ${top.short ?? top.text}, ${ing(second.short)}.`;
  if (top.type === 'develops' && second?.type === 'enables-castling') return `${c.X.Name} ${c.X.verb(top.text)} and can castle next.`;
  // "White lets White castle" names a side twice: then the move or the piece is the subject.
  const helps = top.notSide || second?.notSide;
  return pick(c, [!helps && `${c.X.Name} ${c.X.verb(top.text)}${tail}.`, !top.alone && !second?.alone && !(c.move.piece === PAWN && / pawn on [a-h][1-8]$/.test(top.text)) && `The ${c.piece} ${top.text}${tail}.`, top.type !== 'castles' && !top.piece && `${c.played} ${top.short ?? top.text}${tail}.`].filter(item => item && !(top.piece && item.startsWith(c.X.Name))));
}
// After "and": of a check that also attacks something, only what the + does not show.
const more = clause => clause.also ? clause.also.text : clause.short ?? clause.text;
const withAlso = clause => clause.also ? `${clause.text} and ${clause.also.text}` : clause.short ?? clause.text;
const CONCRETE_REPLY = new Set(['forces-mate', 'free', 'wins', 'fork', 'promotion', 'discovered-attack', 'trapped-piece', 'near-queen', 'attacks-free', 'attacks-more', 'attacks-piece', 'pin', 'check']);
// A check alone is seen from the + of the move and says nothing more.
const concrete = list => list.find(item => CONCRETE_REPLY.has(item.type) && item.weight >= 36 && !(item.type === 'check' && !item.also));
// A plain capture says too little about a reply: the piece may be taken back, or more may be lost.
const captureOr = list => concrete(list) ?? list.find(item => item.type === 'takes');
// What a named move does after "which": a capture is told before what else it does.
function doing(list, top) { if (top.type === 'answers-check' && top.text.startsWith('takes')) return top.text; const capture = list.find(item => CAPTURES.has(item.type)); return capture && capture !== top && !CAPTURES.has(top.type) && top.type !== 'forces-mate' ? `${capture.short ?? capture.text} and ${more(top)}` : withAlso(top); }
const main = clauses => [...clauses].sort((a, b) => b.weight - a.weight)[0];
// What the opponent can play next, and what that does. Never given as the reason.
function replySentence(c) {
  // A reply that follows the better move as well is not what this move changed.
  if (c.answer[0] && c.line[1] === c.answer[0]) return null; const top = concrete(c.replyDoes); if (!top) return null; const text = doing(c.replyDoes, top), open = text.includes(', which');
  if (c.Y.you && c.special !== 'book' && /^wins /.test(text)) return { clause: top, text: `You can win ${text.slice(5)} now: ${c.response}.` };
  // Both sides may have a move of the same name: then it is said whose it is.
  if (c.response === c.better || c.special === 'miss' && !open) return { clause: top, text: `Now ${c.Y.name} can play ${c.response}, which ${text}.` };
  return { clause: top, text: pick(c, [!open && `After this, ${c.Y.name} can play ${c.response}, which ${text}.`, `Now ${c.response} ${text}.`, !open && `Now ${c.Y.name} can play ${c.response}, which ${text}.`, `After this, ${c.response} ${text}.`]) };
}
// A piece that can simply be taken: the one that moved, or another one. This is the main point then.
function pieceLost(c) {
  const take = c.reply; if (c.line[1] === c.answer[0]) return null; if (!take?.captured || take.enPassant || VALUE[take.captured] < 3) return null;
  const value = VALUE[take.captured], piece = PIECES[take.captured], square = name(take.to), gain = gainOf(c.after, take), net = gain === null ? 0 : gain - worth(c.move), clause = { type: 'loses-piece', squares: [square, name(take.from)] }, own = take.to === c.move.to;
  if (!stays(c.after, take) || (own ? net < value - 1 : gain < Math.max(2, value - 1))) return null;
  if (c.Y.you) return { clause, text: `You can win the ${piece} on ${square} now: ${c.response}.` };
  if (own) return { clause, text: `This gives ${c.X.own} ${piece} away: ${c.response} takes it${protectedFrom(c.after, take) ? '' : ', and nothing takes back'}.` };
  const view = pass(c.before), before = view && legalMoves(view).some(move => move.from === take.from && move.to === take.to), by = PIECES[take.piece];
  const text = before ? `This leaves ${c.X.own} ${piece} on ${square} where the ${by} can take it.` : `Now the ${by} can take ${c.X.own} ${piece} on ${square}.`;
  if (!c.bestMove || c.bestMove === c.move) return { clause, text };
  // A better move that takes something is told by what it takes.
  const safe = c.bestMove.captured ? null : c.bestMove.from === take.to ? `${c.better} moves it to safety.` : attackers(make(c.before, c.bestMove), take.to, c.mover).includes(c.bestMove.to) ? `${c.better} protects it.` : takenLater(c, name(take.to)) ? null : `${c.better} keeps it safe.`; return { clause, text, safe };
}
// What a capture brings when only its own square counts, each side taking there with its smallest piece.
function onSquare(position, move) {
  const after = make(position, move), [back] = legalMoves(after).filter(item => item.to === move.to && item.captured).sort((a, b) => VALUE[a.piece] - VALUE[b.piece]); return worth(move) - (back ? Math.max(0, onSquare(after, back)) : 0);
}
const stays = (position, move) => onSquare(position, move) >= Math.max(1, VALUE[move.captured] - 1);
// The better line itself lets the piece on that square be taken: then it is not safe there.
function takenLater(c, square) {
  let at = index(square); for (const [i, move] of replay(c.before, c.line).moves.entries()) { if (i % 2 && move.captured && move.to === at) return true; if (i % 2 === 0 && move.from === at) at = move.to; } return false;
}
// What a threatened move would do, when it is no mate: ", which attacks the queen on d2".
function purpose(c, view, move) { const top = san(view, move).endsWith('#') ? null : concrete(doesOf(sceneOf(view, move), undefined, c.Y.name)); return top ? `, which ${top.plain ?? more(top)}` : ''; }
// What the opponent threatened before the move and still can do.
function ignored(c) {
  const { threat } = c.facts ?? {}; if (threat?.status?.status !== 'still-there' || threat.before?.source !== 'board') return null; const view = pass(c.before), move = view && findMove(view, threat.before.evidence.moves[0]);
  return move ? { clause: { type: 'threat-before', squares: threat.before.squares }, text: `${c.Y.Name} ${c.Y.were} threatening ${san(view, move)}${purpose(c, view, move)}, and this does not stop it.` } : null;
}
// What could follow the better move, when its line shows something concrete two half-moves later.
function follow(c, start, moves, at, name) {
  const { moves: line } = replay(start, moves), move = line[at]; if (!move) return null; let before = start; for (const item of line.slice(0, at)) before = make(before, item);
  const list = doesOf(sceneOf(before, move, line[at - 1]), undefined, name), top = concrete(list); return top ? { clause: top, text: `${san(before, move)}, which ${doing(list, top)}.` } : null;
}
function laterSentence(c) {
  if (!c.better) return null; const next = follow(c, c.before, c.line, 2, c.X.name); return next && { ...next, text: `After ${c.bestMove.castle ? 'castling' : c.better}, ${c.X.name} could go on with ${next.text}` };
}
function betterSentence(c, { keep = null } = {}) {
  if (!c.better) return null; const how = STRENGTH[c.label]; if (!how) return null;
  if (keep && !(c.bestMove.captured && name(c.bestMove.from) === keep.square)) return { clauses: [], text: `${c.better} keeps it safe.` };
  if (c.bestMove.castle && !c.move.castle) return { clauses: [{ type: 'castles', squares: [name(c.bestMove.to)] }], text: `Castling was ${how}.` };
  // For an error a small point about the better move is still better than none.
  const good = own(c), clauses = best(good, { least: 36 }).length ? best(good, { least: 36 }) : good.filter(item => item.weight >= SMALL && !SEEN.has(item.text)).slice(0, 1), [top, second] = clauses;
  if (!top) return { clauses, text: `${c.better} was ${how}.` };
  const text = `${c.better} was ${how}: it ${top.also ? `${top.text}, ${ing(top.also.text)}` : top.short ?? top.text}${second && !top.also ? tailOf(c, top.short ?? top.text, second, false).replace(', and it ', ', and ') : ''}.`;
  const parts = top.also ? [top.also] : second ? [top, second] : []; if (parts.length) c.halves.set(text, parts.map(item => ({ text: `${c.better} was ${how}: it ${item.short ?? item.text}.`, without: clauses.filter(other => other !== item && other !== top || other === top && parts.includes(top) && item !== top) }))); return { clauses, text };
}

// ---- What went
// The pieces each side loses along a line, with the square on which each stood after the played move.
function losses(c, moves) {
  const mine = [], theirs = []; let at = c.after; const home = new Map(); if (c.move.captured) theirs.push({ type: c.move.captured, square: null });
  for (const [i, text] of moves.entries()) {
    const move = findMove(at, text); if (!move) break;
    if (move.captured) { const square = move.enPassant ? move.to + (at.turn ? 8 : -8) : move.to; (at.turn === c.foe ? mine : theirs).push({ type: move.captured, square: name(home.get(square) ?? square), taken: name(square), ply: i, move, position: at }); }
    home.set(move.to, home.get(move.from) ?? move.from); home.delete(move.from); at = make(at, move);
  }
  return { mine, theirs };
}

// ---- Plans
function* planOf(c) {
  if (!legalMoves(c.after).length && inCheck(c.after)) yield () => say('fact', ['Checkmate.'], [{ type: 'checkmate', squares: [name(c.move.to)] }]);
  if (c.special === 'forced') { yield () => say('forced', [pick(c, ['The only legal move.', `${c.X.Name} ${c.X.has} no other legal move.`])]); }
  if (c.special === 'book') yield* book(c);
  if (c.special === 'brilliant') yield* brilliant(c);
  if (c.special === 'great') yield* great(c);
  if (c.special === 'miss') yield* miss(c);
  if (ERROR_LABELS.includes(c.label)) yield* error(c);
  // An error is never told like a sound move.
  if (!ERROR_LABELS.includes(c.label) || ['book', 'forced', 'great', 'brilliant'].includes(c.special)) yield* sound(c);
  yield () => say('fact', [`The ${c.piece} goes to ${name(c.move.to)}.`], [{ type: 'goes', squares: [name(c.move.to)] }], { dull: true });
}

function* book(c) {
  const { opening } = c.input, title = opening ? openingName(opening) : null, clauses = best(c.does, { least: 36 }), does = playedSentence(c, clauses), risky = (c.input.loss ?? 0) >= RISKY && c.bestMove !== c.move, reply = risky ? replySentence(c) : null;
  if (title && risky) yield () => say('book', [`This is ${title}.`, 'It is a risky one.', reply?.text], [reply?.clause]);
  if (title) { const named = `This is ${title}.`; if (does) yield () => say('book', [named, does], clauses); yield () => say('book', [named]); }
  if (does) yield () => say('book', [does], clauses);
  for (const item of c.does.filter(item => item.weight >= SMALL && item.weight < 36)) yield () => say('book', [playedSentence(c, [item])], [item], { dull: item.dull });
  yield () => say('book', ['A known opening move.'], [], { dull: true });
}

function* great(c) {
  // One point is enough here: why the others were worse is what counts.
  const points = best(c.does, { least: 36 }), clauses = points[0] && (ANSWERS.has(points[0].type) || CAPTURES.has(points[0].type)) ? points : [main(points)].filter(Boolean), does = playedSentence(c, clauses), others = c.input.others ?? [], ot = others[0] ? findMove(c.before, others[0]) : null, then = ot ? make(c.before, ot) : null, reply = then && others[1] ? findMove(then, others[1]) : null;
  let example = null, top = null;
  if (reply) {
    const other = san(c.before, ot); top = captureOr(doesOf(sceneOf(then, reply, ot), undefined, c.Y.name)); const instead = `If ${c.X.name} ${c.X.verb('plays')} ${other} instead,`;
    if (top && ['takes', 'free', 'wins'].includes(top.type) && reply.captured && !reply.enPassant) example = `${instead} ${c.Y.name} can take the ${PIECES[reply.captured]} on ${name(reply.to)}.`;
    else if (top) example = `${instead} ${c.Y.name} can play ${san(then, reply)}, which ${top.plain ?? withAlso(top)}.`;
  }
  if (does && example) yield () => say('fact', ['The only good move.', does, example], [...clauses, top]);
  if (example) yield () => say('fact', ['The only good move.', example], [top]);
  if (does) yield () => say('fact', ['The only good move.', does], clauses);
  yield () => say('fact', ['The only good move.'], [], { dull: true });
}

function* brilliant(c) {
  const { offer } = c.input; if (!offer) return;
  const at = index(offer.square), take = findMove(c.after, offer.take); if (!take) return; const taken = make(c.after, take), own = at === c.move.to, gives = own ? `${c.X.Name} ${c.X.verb('offers')} ${pieceOn(c.after, at)}.` : `${c.X.Name} ${c.X.verb('leaves')} ${pieceOn(c.after, at)} to be taken.`;
  const line = c.answer[0] === offer.take && c.answer[1] ? findMove(taken, c.answer[1]) : bestCapture(taken)?.move ?? null, clause = line ? concrete(doesOf(sceneOf(taken, line, take), undefined, c.X.name)) : null;
  const after = clause && `If ${c.Y.name} ${c.Y.you ? 'take' : 'takes'} it with ${san(c.after, take)}, ${c.X.name} can play ${san(taken, line)}, which ${clause.plain ?? withAlso(clause)}.`, hit = c.does.find(item => ['attacks-free', 'attacks-more', 'attacks-piece'].includes(item.type) && item.squares[0] === offer.square);
  if (after && hit) yield () => say('fact', [gives, after, `If not, the ${c.piece} ${hit.plain}.`], [clause, hit]);
  if (after) yield () => say('fact', ['A brilliant sacrifice.', gives, after], [clause]);
  const back = legalMoves(taken).filter(move => move.to === take.to && move.captured).sort((a, b) => VALUE[a.piece] - VALUE[b.piece])[0]; if (back) yield () => say('fact', ['A brilliant sacrifice.', gives, `If ${c.Y.name} ${c.Y.you ? 'take' : 'takes'} it with ${san(c.after, take)}, ${c.X.name} can take back with ${san(taken, back)}.`]);
  const next = c.reply && c.answer[1] ? findMove(make(c.after, c.reply), c.answer[1]) : null;
  if (next) { const then = make(c.after, c.reply), top = concrete(doesOf(sceneOf(then, next, c.reply), undefined, c.X.name)); yield () => say('fact', ['A brilliant sacrifice.', gives, `After ${c.response}, ${c.X.name} can go on with ${san(then, next)}${top ? `, which ${top.plain ?? withAlso(top)}` : ''}.`], [top]); }
  yield () => say('fact', ['A brilliant sacrifice.', gives]);
}

function* miss(c) {
  yield* chance(c); const loss = lineLoss(c); if (loss && loss.net >= (c.reply?.captured ? VALUE[c.reply.captured] : 0) + 2) { const good = betterSentence(c); for (const text of loss.texts) { if (good) yield () => say('A', [text, good.text], good.clauses, { cut: LINE }); yield () => say('A', [text, c.better && `${c.better} was ${STRENGTH[c.label]}.`], [], { cut: LINE }); } } yield* lost(c); yield* cause(c);
  if (!c.better) return; const top = main(best(own(c).filter(item => item.type !== 'takes'), { least: 39 })) ?? c.betterDoes.find(item => CAPTURES.has(item.type)), reply = replySentence(c), what = top && doing(c.betterDoes, top), before = `${c.Y.Name} had just made a mistake, and ${c.X.name} could have played ${c.better}`;
  if (top) {
    const lead = pick(c, [CONCRETE_REPLY.has(top.type) && `${c.X.Name} missed a chance: ${c.better} ${what}.`, `${before}, which ${what}.`]);
    // The reader's own chance comes first.
    if (reply) yield () => say('B', c.Y.you ? [reply.text, lead] : [lead, reply.text], [top, reply.clause]); yield () => say('B', [lead], [top]);
  }
  if (reply) yield () => say('B', [`${before}.`, reply.text], [reply.clause]); yield () => say('C', [`${before}.`]);
}
// The main point first: a piece can be taken. Then what would have kept it.
function* lost(c) {
  const found = pieceLost(c); if (!found) return; const better = betterSentence(c), level = c.facts?.error?.complete && c.facts.error.wrong.kind === 'loses-material' ? 'A' : 'B';
  if (found.safe) yield () => say(level, [found.text, found.safe], [found.clause]);
  if (better) yield () => say(level, [found.text, better.text], [found.clause, ...better.clauses]); if (c.better && STRENGTH[c.label]) yield () => say(level, [found.text, wasBetter(c)], [found.clause]); yield () => say(level, [found.text], [found.clause]);
}
// A mate that was there.
function* chance(c) {
  const { result } = c.input.before; if (result?.mate == null || (result.winner === 'b') !== Boolean(c.mover) || !c.better) return;
  const shown = replay(c.before, c.line); if (!shown.mated) return; const count = Math.ceil(shown.moves.length / 2), reply = replySentence(c);
  if (count === 1) { yield () => say('A', [pick(c, [`${c.X.Name} missed ${c.better}.`]), reply?.text], [reply?.clause]); yield () => say('A', [`${c.X.Name} missed ${c.better}.`]); }
  else if (count <= LONGEST_MATE) yield () => say('A', [`${c.X.Name} had mate in ${count}: ${sans(c.before, shown.moves)}.`, `After ${c.played} the chance is gone.`]), yield () => say('A', [`${c.X.Name} had mate in ${count}: ${sans(c.before, shown.moves)}.`]);
  else { const lead = `${c.X.Name} missed a forced mate, starting with ${c.better}.`; if (reply) yield () => say('A', [lead, reply.text], [reply.clause]); yield () => say('A', [lead]); }
}
const sans = (start, moves) => { let at = start; return moves.map(move => { const text = san(at, move); at = make(at, move); return text; }).join(' '); };

// The loss that the line itself shows within five half-moves, when it stays: how much, and the moves.
// The line ends with a capture, and with the capture that wins something back at once. The greatest
// loss that has a name comes first; a piece that is lost on its square is the other way to say it.
function lineLoss(c) {
  const { moves } = replay(c.after, c.answer), nets = []; let net = -worth(c.move); for (const [i, move] of moves.entries()) { net += worth(move) * (i % 2 ? -1 : 1); nets.push(net); }
  // What the mover takes and loses again at once on the same square was not won back.
  const settled = nets.map((value, k) => k % 2 && moves[k].captured && moves[k + 1]?.captured && moves[k + 1].to === moves[k].to ? Math.max(value, nets[k + 1]) : value), found = [];
  for (let i = 0; i < Math.min(LINE, nets.length); i += 2) {
    const least = Math.min(...settled.slice(i, i + 7)); if (least < 1 || !moves[i].captured) continue;
    // The captures that follow at once on the same square belong to this one; one elsewhere is shown with it.
    let end = i + 1; while (moves[end]?.captured && moves[end].to === moves[i].to) end++; const elsewhere = end === i + 1 && moves[i + 1]?.captured, until = elsewhere ? i + 2 : end;
    const types = list => list.map(item => item.type), told = losses(c, c.answer.slice(0, until)), first = losses(c, c.answer.slice(0, i + 1)), items = lootOf(types(told.mine), types(told.theirs)), plain = lootOf(types(first.mine), types(first.theirs));
    const count = elsewhere || items && items.won !== plain?.won && i + 2 <= LINE + 1 ? i + 2 : i + 1, shown = sans(c.after, moves.slice(0, count)), prey = first.mine.at(-1);
    const tell = what => what && (count === 1 ? `This loses ${what}: ${c.Y.name} can play ${c.response}.` : `This loses ${what}: ${shown}.`);
    const piece = prey && VALUE[prey.type] >= 3 && least >= 2 && c.after.board[index(prey.square)] && prey.ply === i && stays(prey.position, prey.move) ? `the ${PIECES[prey.type]} on ${prey.square}` : null;
    const named = piece && i && `This loses ${piece}: ${sans(c.after, moves.slice(0, i + 1))}.`, many = (list, moves) => list && moves.includes(' ') && /and |^(?:two|three|four) | (?:two|three|four) /.test(`${list.lost} ${list.won}`) ? `This loses ${list.lost}${list.won ? ` for ${list.won}` : ''}: ${moves}.` : null, both = many(items, shown), before = elsewhere ? many(plain, sans(c.after, moves.slice(0, i + 1))) : null, exact = tell(amount(nets[until - 1], types(told.mine), types(told.theirs)));
    // When a piece comes back, both sides are named; else the piece and its square say more.
    const texts = [exact, ...(items?.big ? [both, before, named] : [named, both, before]), i && least >= 2 && `This loses material: ${sans(c.after, moves.slice(0, i + 1))}.`].filter(Boolean);
    if (texts.length) found.push({ net: least, long: i > 0, texts: [...new Set(texts)], small: !prey || VALUE[prey.type] < 3 });
  }
  // One pawn more does not make the line longer once a piece is lost.
  return found.reduce((best, item) => !best || item.net >= best.net + (best.small ? 1 : 2) ? item : best, null);
}
// "the queen and a rook" for "a knight": what each side lost, without equal pieces and without a knight against a bishop.
function lootOf(mine, theirs) {
  const left = [0, 0, 0, 0, 0, 0]; for (const type of mine) left[type]++; for (const type of theirs) left[type]--;
  while (left[2] * left[3] < 0) { const sign = Math.sign(left[2]); left[2] -= sign; left[3] += sign; }
  const say = sign => { const kinds = [5, 4, 3, 2, 1].filter(type => left[type] * sign > 0); if (kinds.length > 2) return null; const words = kinds.map(type => { const number = left[type] * sign; return number > 4 || number > 2 && type !== PAWN || number > 1 && type === QUEEN ? null : number === 1 ? `${type === QUEEN ? 'the' : 'a'} ${PIECES[type]}` : `${['', '', 'two', 'three', 'four'][number]} ${PIECES[type]}s`; }); return words.includes(null) ? null : words.join(' and '); };
  const lost = say(1), won = say(-1); return lost && won !== null ? { lost, won, big: [2, 3, 4, 5].some(type => left[type] < 0) } : null;
}
function* error(c) {
  yield* chance(c); const loss = lineLoss(c), A = (sentences, clauses = []) => say('A', sentences, clauses, { cut: LINE }), found = pieceLost(c), first = c.reply?.captured ? VALUE[c.reply.captured] : 0;
  const tell = function* () { if (!loss) return; const good = betterSentence(c); for (const text of loss.texts) { if (good) yield () => A([text, good.text], good.clauses); yield () => A([text, c.better && wasBetter(c)]); yield () => A([text]); } };
  // A mate in the line is told before anything that is lost on the way.
  const { result } = c.input.after, mated = result?.mate != null && (result.winner === 'b') === Boolean(c.foe) && c.response && replay(c.after, c.answer).mated;
  if (mated) { yield* cause(c); const good = betterSentence(c), text = `Now ${c.response} starts a forced mate.`; if (good) yield () => say('A', [text, good.text], good.clauses); yield () => say('A', [text]); }
  // A piece that was free for the mover comes first when it is worth as much as what is lost.
  const gain = c.bestMove?.captured && c.bestMove !== c.move && VALUE[c.bestMove.captured] >= 3 ? gainOf(c.before, c.bestMove) ?? 0 : 0, free = gain >= VALUE[c.bestMove?.captured] - 1 ? gain : 0;
  if (free && loss && free >= loss.net) yield* missing(c, { length: 1, won: VALUE[c.bestMove.captured], points: VALUE[c.bestMove.captured] }, A);
  // The larger loss of the line comes before a smaller first capture.
  if (loss && loss.net >= first + 2) yield* tell(); yield* cause(c); if (found) yield* lost(c); if (loss && (loss.net >= 2 || loss.long)) yield* tell();
  if (free && !(loss && free >= loss.net)) yield* missing(c, { length: 1, won: VALUE[c.bestMove.captured], points: VALUE[c.bestMove.captured] }, A);
  const reply = replySentence(c), better = betterSentence(c), later = laterSentence(c), checks = row(c), differs = changed(c.input.before.fen, [c.input.before.played, ...c.answer], c.line, c.label)[0];
  const now = c.turn % 2 ? 'Now' : 'After this,', told = differs && c.better && { cover: `${now} ${c.X.own} king has fewer pawns in front of it than after ${c.better}.`, openKing: `${now} there are more open files next to ${c.X.own} king than after ${c.better}.`, moves: `${now} ${c.X.own} pieces have fewer safe squares than after ${c.better}.` }[differs];
  if (checks) yield () => say('B', [checks, better?.text], better?.clauses);
  const still = ignored(c), calm = c.label === 'inaccuracy' && c.better && `Nothing is lost at once, but ${c.better} was the stronger move.`;
  if (still) { if (better) yield () => say('B', [still.text, better.text], [still.clause, ...better.clauses]); yield () => say('B', [still.text], [still.clause]); }
  // The better move answers exactly what was just told.
  if (reply && better && prevented(c, reply.clause)) {
    const castles = c.bestMove.castle && !c.move.castle, top = castles ? null : better.clauses.find(item => CAPTURES.has(item.type)) ?? main(better.clauses.filter(item => item.type !== 'escapes-attack')), lead = `${castles ? 'Castling' : c.better} was ${STRENGTH[c.label]}: it prevents this`;
    if (top) yield () => say('B', [reply.text, `${lead} and ${more(top)}.`], [reply.clause, top]); yield () => say('B', [reply.text, `${lead}.`], [reply.clause]);
  }
  if (reply && better && later && !better.clauses.length) yield () => say('B', [reply.text, better.text, later.text], [reply.clause, later.clause]);
  if (reply && better) yield () => say('B', [reply.text, better.text], [reply.clause, ...better.clauses]);
  // A better move that takes something is told by that, not by a comparison.
  // Nor is a castled king's cover: every king has more of it after castling.
  if (told && !c.bestMove.captured && !c.bestMove.castle) yield () => say('B', [told], [{ type: differs, squares: [name(c.after.kings[c.mover >> 3])] }]);
  if (better && lateLoss(c.input.before.fen, c.input.before.played, c.input.levels)) yield () => say('B', ['A few moves later in the best line, a piece is lost.', better.text], better.clauses);
  if (reply) yield () => say('B', [reply.text, c.better && wasBetter(c)], [reply.clause]);
  // Nothing concrete is proven: a Mistake or a Blunder still says how much it spoils.
  const spoils = c.label === 'inaccuracy' ? [] : damage(c);
  if (better) for (const text of spoils) { if (later && !better.clauses.some(item => item.weight >= CONCRETE)) yield () => say('B', [text, better.text, later.text], [...better.clauses, later.clause]); yield () => say('B', [text, better.text], better.clauses); }
  if (c.better) for (const text of spoils) yield () => say('B', [text, wasBetter(c)]);
  for (const text of spoils) yield () => say('B', [text]);
  if (better && later && !better.clauses.some(item => item.weight >= CONCRETE)) yield () => say('C', [better.text, later.text], [...better.clauses, later.clause]);
  if (better?.clauses.length) yield () => say('C', [better.text], better.clauses);
  if (calm) yield () => say('C', [calm], [], { dull: true });
  if (better) { yield () => say('C', [better.text], better.clauses, { dull: !better.clauses.length }); yield () => say('C', [wasBetter(c)], [], { dull: true }); }
}
// After the better move the reply is not possible, or no longer does what was said of it.
function prevented(c, clause) {
  const after = make(c.before, c.bestMove), move = findMove(after, c.answer[0]); return !move || !doesOf(sceneOf(after, move, c.bestMove), undefined, c.Y.name).some(item => item.text === clause.text || item.also && clause.also && item.also.text === clause.also.text);
}
// What the winning chances before and after say about a Mistake or a Blunder, in words. The limits
// are in README.md; the checker works the chances out again from the evaluations.
function damage(c) {
  const color = c.mover ? 'b' : 'w', [w, v] = [c.input.before.result, c.input.after.result].map(result => result ? chanceFor(color, result) : null); if (w === null || v === null) return [];
  const left = (v - 50) / (w - 50);
  return [
    c.Y.you && w >= 60 && v >= 40 && v <= 60 && 'This lets you back into the game.', w >= 75 && v <= 35 && `This turns a winning game into a losing one for ${c.X.name}.`, c.Y.you && v <= 35 && w >= 40 && 'Now you are clearly better.', w >= 75 && v >= 40 && v <= 60 && `This turns a winning game into an even one for ${c.X.name}.`,
    w >= 60 && v >= 40 && left <= 1 / 3 && `This throws away most of ${c.X.own} advantage.`, w >= 65 && left > 1 / 3 && left <= 2 / 3 && `This gives back a large part of ${c.X.own} advantage.`,
    w >= 60 && w <= 75 && v < 40 && `This turns a good game into a difficult one for ${c.X.name}.`, w >= 40 && w <= 60 && v <= 35 && `This turns an even game into a difficult one for ${c.X.name}.`,
    w < 40 && w - v >= 10 && `This makes a difficult game much harder for ${c.X.name}.`, w - v >= 10 && `${c.X.own[0].toUpperCase()}${c.X.own.slice(1)} position gets much worse after this.`,
  ].filter(Boolean);
}
// Two or three checks one after another in the line that follows.
function row(c) {
  const { moves } = replay(c.after, c.answer), names = []; let at = c.after;
  for (const [i, move] of moves.entries()) { if (i % 2 === 0) { const text = san(at, move); if (!text.endsWith('+') || names.length === 3) break; names.push(text); } at = make(at, move); }
  return names.length === 3 && new Set(names).size === 3 ? `Now ${c.Y.name} can give three checks in a row: ${joined(names)}.` : null;
}

// The proven reason.
function* cause(c) {
  const error = c.facts?.error; if (!error?.complete) return; const { wrong } = error, better = betterSentence(c), A = (sentences, clauses = []) => say('A', sentences, clauses, { cut: wrong.length });
  const two = sentences => [() => A([...sentences, better?.text], better?.clauses), () => A([...sentences, c.better && STRENGTH[c.label] && wasBetter(c)]), () => A(sentences)];
  if (wrong.kind === 'allows-mate') {
    const shown = replay(c.after, c.answer), count = Math.ceil(shown.moves.length / 2); if (!shown.mated) return;
    if (count === 1) yield* two([c.Y.you ? `You can checkmate now: ${c.response}.` : `This allows ${c.response}.`]); else if (count <= LONGEST_MATE) yield* two([c.Y.you ? `You have mate in ${count} now: ${sans(c.after, shown.moves)}.` : `This allows mate in ${count}: ${sans(c.after, shown.moves)}.`]); else yield* two([`Now ${c.response} starts a forced mate.`]); return;
  }
  if (wrong.kind === 'allows-draw') { yield* two([`This lets ${c.Y.name} draw by repeating moves.`]); return; }
  if (wrong.kind === 'misses-draw') { if (c.better && STRENGTH[c.label]) yield () => A([`${c.X.Name} could have drawn by repeating moves.`, wasBetter(c)]); yield () => A([`${c.X.Name} could have drawn by repeating moves.`]); return; }
  if (wrong.kind === 'ends-in-draw') { yield* two([wrong.reason === 'stalemate' ? 'This is stalemate, a draw.' : 'This leaves too little material to win, a draw.']); return; }
  if (wrong.kind === 'loses-material') yield* losing(c, wrong, better, A, two);
  if (wrong.kind === 'misses-material' || wrong.also?.kind === 'misses-material') yield* missing(c, wrong, A);
}
function* losing(c, wrong, better, A, two) {
  const { mine, theirs } = losses(c, c.answer.slice(0, Math.max(1, (wrong.length ?? 2) - 1))), what = amount(wrong.points, mine.map(item => item.type), theirs.map(item => item.type)), prey = [...mine].sort((a, b) => VALUE[b.type] - VALUE[a.type])[0];
  const gone = prey && wrong.points >= VALUE[prey.type] - 1, named = prey && { piece: PIECES[prey.type], square: prey.square }, still = named && c.after.board[index(prey.square)], safe = still && error4(c, named), hit = concrete(c.replyDoes);
  if (prey && prey.ply === 0 && gone && wrong.points <= VALUE[prey.type]) {
    const second = [...legalMoves(c.after)].filter(move => move.captured && move !== c.reply && move.to !== c.reply.to && VALUE[move.captured] >= VALUE[prey.type] && !protectedFrom(c.after, move))[0], both = second && `${c.Y.Name} can take the ${named.piece} on ${named.square} with ${c.response}, or the ${PIECES[second.captured]} on ${name(second.to)} with ${san(c.after, second)}.`;
    const plain = `${c.Y.Name} can take the ${named.piece} on ${named.square} with ${c.response}.`;
    const net = stays(c.after, c.reply); if (both && what && net) for (const build of two([`This loses ${what}.`, both])) yield build;
    yield* lost(c); if (!net) return;
    if (safe) yield () => A([plain, safe]); yield* two([plain]); return;
  }
  const played = replay(c.after, c.answer).moves;
  // Lost a few moves later: the attack on its protector when that is the way, or else the moves.
  const line = count => { const { moves } = replay(c.after, c.answer.slice(0, count)); return moves.length === count && count > 1 && count <= LINE ? sans(c.after, moves) : null; };
  const taken = prey && played[prey.ply], back = taken && !stays(prey.position, prey.move);
  if (still && gone && prey.ply > 0 && !back) {
    const target = hit?.target ?? hit?.also?.squares?.[1], on = target && target !== named.square && typeOf(c.after.board[index(target)]) !== KING && prey.taken === named.square ? `${c.response} attacks ${pieceOn(c.after, index(target))}, and then ${c.Y.name} can take the ${named.piece} on ${named.square}.` : null, shown = line(prey.ply + 1);
    const leads = [on && [`This loses the ${named.piece} on ${named.square}.`, on], shown && [`This loses the ${named.piece} on ${named.square}: ${shown}.`]].filter(Boolean);
    for (const lead of leads) { if (safe) yield () => A([...lead, safe]); if (better) yield () => A([...lead, better.text], better.clauses); yield () => A(lead); }
  }
  // The moves that are shown end with a capture: what follows it is not part of the loss.
  let moves = (wrong.length ?? 2) - 1; while (moves > 1 && !played[moves - 1]?.captured) moves--;
  const shown = line(moves), text = what && (moves === 1 ? c.Y.you ? `You can win ${what} now: ${c.response}.` : `This loses ${what}: ${c.Y.name} can play ${c.response}.` : shown && `This loses ${what}: ${shown}.`);
  if (text) yield* two([text]);
}
// "Be4 keeps the bishop on b7 safe": the better move leaves the piece, or takes it away.
const error4 = (c, named) => c.better && !takenLater(c, named.square) && c.facts.error.whyBetter.kind === 'keeps-material' && name(c.move.to) !== named.square ? betterSentence(c, { keep: named })?.text : null;
function* missing(c, wrong, A) {
  if (!c.better) return; const reply = replySentence(c), captures = c.bestMove.captured && !c.bestMove.enPassant, free = captures && !protectedFrom(c.before, c.bestMove), open = free && !attackers(c.before, c.bestMove.to, c.foe).length, sure = free || captures && (gainOf(c.before, c.bestMove) ?? 0) >= VALUE[c.bestMove.captured] - 1, prey = captures ? PIECES[c.bestMove.captured] : '', tail = [reply?.text].filter(Boolean);
  const shown = replay(c.before, c.line.slice(0, wrong.length || 1)), won = [], paid = []; for (const [i, move] of shown.moves.entries()) if (move.captured) (i % 2 ? paid : won).push(move.captured); const what = amount(wrong.won || wrong.points, won, paid);
  const leads = [];
  if (sure) leads.push(pick(c, [`${c.X.Name} missed ${c.better}, taking the ${prey}${open ? ', which nothing protected' : ''}.`, free && `The ${prey} on ${name(c.bestMove.to)} was free: ${c.X.name} could play ${c.better}.`]));
  if (what) leads.push(`${c.better} would have won ${what}.`); if (sure) leads.push(`${c.X.Name} missed ${c.better}, taking the ${prey}.`);
  for (const lead of leads) { for (const text of tail) yield () => A([lead, text], [reply?.text === text ? reply.clause : null]); yield () => A([lead]); }
}

function* sound(c) {
  const { result } = c.input.after, own = result?.mate != null && (result.winner === 'b') === Boolean(c.mover), { threat } = c.facts ?? {}, clauses = best(c.does, { least: 36 }), does = playedSentence(c, clauses), quicker = c.label === 'good' && c.better ? c.input.before.result?.mate != null && own ? `This still wins, but ${c.better} was ${c.better.endsWith('#') ? 'checkmate' : `quicker${runs(c)}`}.` : null : null;
  const step = c.label === 'good' && c.better ? (() => { const list = best(usable(c.betterDoes), { least: 36 }); if (c.bestMove.castle && !c.move.castle) return 'Castling was a little better.'; const other = list.find(item => !c.does.some(own => own.text === item.text)); return `${c.better} was a little better${other ? `, and ${more(other)}` : ''}.`; })() : null;
  if (quicker) { yield () => say('fact', [quicker]); }
  if (own) { const shown = replay(c.after, result.line), count = Math.floor(shown.moves.length / 2); if (shown.mated && count && c.does[0]?.type !== 'forces-mate') { const mate = `${c.X.Name} can force mate${count === 2 || count === 3 ? `, in ${count} moves at most` : ''}.`; if (does) yield () => say('fact', [mate, does], clauses); yield () => say('fact', [mate]); } }
  // After a check or with a capture nothing is told without saying that first.
  const must = Boolean(c.move.captured || inCheck(c.before)), strong = clauses.some(item => item.weight >= 80), shown = fact => fact?.source === 'board', next = shown(threat?.after) ? threatened(c, threat.after) : null, stops = threat?.status?.status === 'stopped' && shown(threat.before) ? stopped(c, threat.before) : null;
  if (strong) yield () => say('fact', [does, step], clauses);
  // The threatened piece simply goes away, or takes: then that is what the move does.
  const target = threat?.before?.evidence.moves[0]?.slice(2, 4), away = stops && !c.move.captured && target === name(c.move.from);
  if (away) { const flee = c.does.find(item => item.type === 'escapes-attack'), text = flee ? playedSentence(c, [flee]) : `${c.X.Name} ${c.X.verb('moves')} the ${c.piece} to safety.`; if (next) yield () => say('fact', [text, next.text], [stops, next]); yield () => say('fact', [text, step], [stops]); }
  if (stops && !away && !must) { if (next) yield () => say('fact', [stops.text, next.text], [stops, next]); yield () => say('fact', [stops.text, step], [stops]); }
  if (next) { if (does) yield () => say('fact', [does, next.text], [...clauses, next]); if (!must) yield () => say('fact', [next.text, step], [next]); }
  if (does) { const shield = clauses[0].type === 'castles' ? shieldOf(c) : null; if (shield) yield () => say('fact', [does, shield, step], clauses); yield () => say('fact', [does, step], clauses); if (clauses[1]) yield () => say('fact', [playedSentence(c, [clauses[0]]), step], [clauses[0]]); }
  if (must) {
    yield () => say('fact', [playedSentence(c, best(c.does, { second: 99 }))], best(c.does, { second: 99 })); const plain = c.move.captured && !inCheck(c.before) && { type: 'takes', text: `takes the ${PIECES[c.move.captured]} on ${name(c.move.to)}`, squares: [name(c.move.to)] };
    if (plain && !c.move.enPassant) yield () => say('fact', [playedSentence(c, [plain])], [plain]); if (c.move.captured && inCheck(c.before)) yield () => say('fact', [`The ${c.piece} takes the ${PIECES[c.move.captured]} on ${name(c.move.to)}.`]); return;
  }
  for (const item of c.does.filter(item => item.weight >= 36)) yield () => say('fact', [playedSentence(c, [item]), step], [item]);
  const guard = c.facts?.facts.find(item => item.type === 'outpost'); if (guard) yield () => say('fact', [`The ${c.piece} on ${name(c.move.to)} is protected by a pawn, and no pawn can attack it.`, step], [guard]);
  if (step) yield () => say('fact', [step], [], { dull: !step.includes(', and ') });
  // Another move was as good and wins something: that is worth knowing.
  if (['best', 'excellent', 'good'].includes(c.label) && c.reply) { const next = follow(c, c.after, c.answer, 1, c.X.name), view = pass(c.after), early = view && c.answer[1] && findMove(view, c.answer[1]), at = early && concrete(doesOf(sceneOf(view, early), undefined, c.X.name));
    // What comes next whatever the other side does, and else what the likely reply allows.
    if (at) yield () => say('fact', [`Next, ${c.X.name} can play ${san(view, early)}, which ${withAlso(at)}.`, step], [at]);
    for (const item of c.does.filter(item => item.weight < 36 && item.weight >= TELLING && !item.dull)) yield () => say('fact', [playedSentence(c, [item])], [item]);
    // Only when the other side's move is one that a player expects: a capture or a check.
    if (next && (c.reply.captured || c.response.endsWith('+')) && c.answer[1].slice(2, 4) !== c.answer[0].slice(2, 4)) yield () => say('fact', [`If ${c.Y.name} ${c.Y.you ? 'play' : 'plays'} ${c.response}, ${c.X.name} can play ${next.text}`, step], [next.clause]); }
  if (c.better && c.label === 'excellent' && (c.input.loss ?? 9) < EQUAL) { const [top] = best(usable(c.betterDoes), { least: WINS }); if (top) yield () => say('fact', [`${c.better} was just as good, and ${withAlso(top)}.`], [top]); }
  for (const item of c.does.filter(item => item.weight < 36)) yield () => say('fact', [playedSentence(c, [item])], [item], { dull: item.dull });
}
// The better move runs a pawn that becomes a queen soon.
function runs(c) {
  if (c.bestMove.piece !== PAWN || c.bestMove.promotion) return ''; const { moves } = replay(c.before, c.line); let at = c.bestMove.to;
  for (const count of [2, 3]) { const move = moves[2 * count - 2]; if (!move || moves[2 * count - 3].to === at) return ''; if (move.from !== at) continue; at = move.to; if (move.promotion) return PIECES[move.promotion] === 'queen' ? `: the pawn becomes a queen in ${count === 2 ? 'two' : 'three'} moves` : ''; }
  return '';
}
function shieldOf(c) { const at = c.facts?.facts.find(item => item.type === 'castles')?.evidence.shield ?? []; return at.length >= 2 ? `The king now stands behind the pawns on ${joined(at)}.` : null; }
function threatened(c, fact) {
  if (!fact || fact.evidence.afterCheck || c.does.some(item => item.type === 'offers-trade' && fact.evidence.moves[0].slice(2, 4) === item.about)) return null; const view = pass(c.after), move = view && findMove(view, fact.evidence.moves[0]); if (!move) return null;
  const text = san(view, move), mate = text.endsWith('#'), top = mate ? null : concrete(doesOf(sceneOf(view, move), undefined, c.X.name)); if (!mate && !top) return null; return { type: 'threat-after', squares: fact.squares, text: `The threat is ${text}${top ? `, which ${top.plain ?? withAlso(top)}` : ''}.` };
}
function stopped(c, fact) {
  const code = fact.evidence.moves[0];
  if (code === c.answer[0] || code === c.input.quick?.after?.line?.[0]) return null;
  const view = pass(c.before), move = view && findMove(view, fact.evidence.moves[0]); if (!move) return null;
  return { type: 'threat-before', squares: fact.squares, text: `${c.Y.Name} ${c.Y.were} threatening ${san(view, move)}${purpose(c, view, move)}, and this stops it.` };
}

// The data around the words: what to show on the board.
function finished({ level, sentences, clauses, dull, cut }, c) {
  const move = c.input.before.played, arrow = text => [text.slice(0, 2), text.slice(2, 4)], bad = ['A', 'B', 'C'].includes(level), used = clauses.filter(Boolean);
  return { sentences, level, facts: [...new Set(used.map(item => item.type))], squares: [...new Set([name(c.move.to), ...used.flatMap(item => item.squares ?? [])])].slice(0, 5), arrows: [arrow(move), ...(bad && c.answer[0] ? [arrow(c.answer[0])] : [])], punishment: bad ? c.answer.slice(0, Math.max(1, (cut ?? 4) - 1)) : [], better: bad && c.better ? c.line.slice(0, Math.max(1, Math.min(cut ?? 5, 6))) : [], dull: Boolean(dull ?? (used.length > 0 && used.every(item => item.dull))) };
}
