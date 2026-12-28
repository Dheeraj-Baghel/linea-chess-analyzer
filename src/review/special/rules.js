import { resultAt } from '../deep/rules.js';
import { VALUE, findMove, legalMoves, make, parse, uci } from '../facts/position.js';
import { wonOn, worth } from '../facts/material.js';
import { chanceFor } from '../grading/grade.js';
import { SPECIAL, SPECIAL_SEARCH } from './config.js';
import { offerOf } from './offer.js';

// Which moves are Forced, Book, Brilliant, Great or a Miss, and which searches are still needed to
// say so. Pure functions over saved results. Every rule leaves a reason, given or refused.
export const searchKey = ({ ply, without, depth }) => `${ply}/${without ? 'others' : 'all'}/${depth}`;
const isError = label => label === 'inaccuracy' || label === 'mistake' || label === 'blunder', isSerious = label => label === 'mistake' || label === 'blunder';
// A known position is Book even when the move to it is an Inaccuracy or a Mistake by its loss: the
// owner's rule of 27 December 2026. Only a Blunder, and a move that allows a forced mate, is not.
const LOSES_TO_MATE = new Set(['mate-allowed', 'mate-reversed']);

// What the board alone says about a move. The same for every state of a review, so it is kept.
const known = new Map();
function boardOf(before, played, earlier) {
  const key = `${before.fen} ${played} ${earlier?.fen ?? ''} ${earlier?.played ?? ''}`; if (known.has(key)) return known.get(key);
  const position = parse(before.fen), move = findMove(position, played), last = earlier?.played ? findMove(parse(earlier.fen), earlier.played) : null;
  const board = move && {
    recapture: Boolean(move.captured && last?.captured && last.to === move.to), takes: move.captured ? VALUE[move.captured] : 0,
    gains: move.captured ? Math.max(0, worth(move) - wonOn(make(position, move), move.to)) : 0,
    offer: offerOf({ before: position, move, previous: last, cost: SPECIAL.brilliant.cost }),
    others: legalMoves(position).map(uci).filter(item => item !== played),
  };
  if (known.size > 4000) known.clear();
  known.set(key, board); return board;
}

// `positions` is the finished quick scan, `moves` the grades that stand and `deep` the results of the
// deep check, as deepReview() has them. `results` are the finished searches of this stage by
// searchKey. `book(fen)` tells whether a position is known, or is null while that is not loaded.
// `extra` is false as long as the deep check is not complete: then Great and Brilliant are left out,
// because the scores they rest on may still change.
//   moves     by ply: { label, reasons, waiting }. `label` is null when the ordinary one stands
//   wanted    the searches that are missing: { ply, without, searchMoves, depth, nodes }
//   complete  nothing is wanted
//   done, total  moves that need a search
export function specialReview(positions, moves, { deep = {}, results = {}, book = null, extra = true, config = SPECIAL, search = SPECIAL_SEARCH } = {}) {
  const wanted = [], out = {}; let done = 0, total = 0;
  const { great: G, brilliant: B, miss: M } = config;
  for (let ply = 1; ply < positions.length; ply++) {
    const grade = moves[ply], from = positions[ply - 1], to = positions[ply]; if (!grade) continue;
    const reasons = {}, say = (label, given, why, more = {}) => { reasons[label] = { given, why, ...more }; }, color = grade.color, own = grade.rule === 'engine-move';
    if (grade.rule === 'checkmate') { out[ply] = { label: null, reasons: { checkmate: { given: false, why: 'stays-best' } }, waiting: false }; continue; }

    if (from.legalMoves === 1) say('forced', true, 'only-legal-move'); else say('forced', false, 'other-moves', { legal: from.legalMoves });

    if (ply > config.book.plies) say('book', false, 'late'); else if (!book) say('book', false, 'not-loaded'); else if (!book(to.fen)) say('book', false, 'unknown-position'); else if (grade.label === 'blunder' || LOSES_TO_MATE.has(grade.rule)) say('book', false, 'blunder'); else say('book', true, 'known-position', { loss: grade.loss });

    // The position again without the played move, and the position after it.
    const ask = (limits, needs) => {
      const found = needs.map(without => { const ask = { ply: without ? ply - 1 : ply, without, depth: limits.depth }; return without || to.result.source === 'engine' ? results[searchKey(ask)] ?? (wanted.push({ ...ask, nodes: limits.nodes, searchMoves: without ? board.others : [] }), null) : to.result; });
      return found.every(Boolean) ? found.map(result => chanceFor(color, result)) : null;
    };
    const board = own && from.legalMoves > 1 ? boardOf(from, from.played, positions[ply - 2]) : null; let waiting = false, asked = false;
    const refuseBoth = why => { say('brilliant', false, why); say('great', false, why); };
    if (from.legalMoves === 1) refuseBoth('only-legal-move'); else if (!own || !board) refuseBoth('not-the-engine-move'); else if (!extra) refuseBoth('not-checked');
    else {
      const { offer } = board, found = offer && { square: offer.square, piece: offer.piece, cost: offer.cost, take: offer.take, how: offer.how };
      if (!offer) say('brilliant', false, 'gives-nothing'); else if (offer.refused) say('brilliant', false, offer.refused, found); else if (grade.after < B.chance) say('brilliant', false, 'worse-afterwards', { ...found, after: grade.after });
      else {
        const chances = ask(search.brilliant, [null, from.played]); asked = true;
        if (!chances) { waiting = true; say('brilliant', false, 'waiting', found); } else {
          const [after, others] = chances, why = after < B.chance ? 'worse-afterwards' : others > B.others ? 'winning-anyway' : after - others < B.gap ? 'another-move-as-good' : null;
          say('brilliant', !why, why ?? 'sound-offer', { ...found, after, others });
        }
      }
      if (grade.before < G.chance) say('great', false, 'lost-position', { before: grade.before }); else if (board.recapture) say('great', false, 'recapture'); else if (board.takes >= G.takes || board.gains >= G.gains) say('great', false, 'simple-capture', { takes: board.takes, gains: board.gains });
      else {
        const chances = ask(search.great, [from.played]); asked = true;
        if (!chances) { waiting = true; say('great', false, 'waiting'); } else {
          const [others] = chances, why = others > G.others ? 'winning-anyway' : grade.before - others < G.gap ? 'another-move-as-good' : null;
          say('great', !why, why ?? 'only-good-move', { before: grade.before, others });
        }
      }
    }
    if (asked) { total++; if (!waiting) done++; }

    const theirs = moves[ply - 1], mateIn = position => { const result = resultAt(position, deep, grade.level ?? 0); return result?.mate !== null && result?.winner === color ? Math.abs(result.mate) : null; }, had = mateIn(from), has = mateIn(to);
    if (own || from.legalMoves === 1) say('miss', false, own ? 'engine-move' : 'only-legal-move');
    else if (had === 1 && has !== 1) say('miss', true, 'mate-in-one', { mateIn: 1 });
    else if (had === 2 && has === null && grade.loss >= M.mateLoss) say('miss', true, 'mate-lost', { mateIn: 2, loss: grade.loss });
    else if (!isError(grade.label)) say('miss', false, 'no-error');
    else if (!theirs || !isSerious(theirs.label) || theirs.loss < M.theirs) say('miss', false, 'no-chance-before');
    else if (grade.loss < M.loss || grade.before < M.chance) say('miss', false, 'little-to-miss', { before: grade.before });
    else if (grade.after < M.left) say('miss', false, 'loses-the-game', { after: grade.after });
    else say('miss', true, 'chance-thrown-away', { theirs: theirs.loss, loss: grade.loss, before: grade.before, after: grade.after });

    // A move that waits shows its ordinary label, so that a special one appears once and stays.
    const label = config.order.find(name => reasons[name].given || waiting && (name === 'brilliant' || name === 'great')) ?? null;
    out[ply] = { label: label && reasons[label].given ? label : null, reasons, waiting };
  }
  return { version: config.version, complete: !wanted.length, wanted, moves: out, done, total };
}
