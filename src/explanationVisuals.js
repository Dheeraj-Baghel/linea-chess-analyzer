// Explanation visuals are presentation-only, separate from manual annotations
// and live-engine recommendations. Past moves use highlights on the after-board;
// move arrows require the correct before-board and a legal side-to-move move.
export function legalExplanationArrow(board, move, kind, label) {
  if (!move || board.fen() !== move.before || board.get(move.from)?.color !== board.turn()) return null;
  const legal = board.moves({ square: move.from, verbose: true }).some(candidate => candidate.to === move.to && candidate.promotion === move.promotion);
  return legal ? { from: move.from, to: move.to, illustrative: true, explanationKind: kind, label } : null;
}
export function ideaHighlights(explanation, board) {
  if (!explanation || board.fen() !== explanation.move.after) return [];
  const selected = explanation.facts.filter(fact => explanation.supportingFactIds.includes(fact.id));
  const facts = selected.flatMap(fact => [fact, ...(fact.supports || []).flatMap(id => explanation.facts.filter(item => item.id === id))]);
  const squares = new Set();
  for (const fact of facts) {
    if (fact.fen && fact.fen !== board.fen()) continue;
    if (fact.kind === 'opened-routes') { for (const route of fact.evidence.routes) squares.add(route.from); }
    else if (fact.kind === 'central-control') { for (const square of fact.evidence.legalDestinations) squares.add(square); }
    else if (['absolute-pin', 'relative-pin', 'skewer', 'discovered-attack', 'discovered-check', 'verified-sacrifice', 'doubled-pawns', 'isolated-pawn', 'lost-castling-rights', 'checking-fork', 'new-attack', 'escape-attack', 'new-defense', 'check-evasion', 'king-diagonal'].includes(fact.kind)) { for (const square of fact.squares) squares.add(square); }
    else if (fact.kind === 'rook-activation') squares.add(fact.evidence.to);
  }
  return [...squares].map(square => ({ square, label: 'Square supporting the selected move explanation' }));
}
// A retrospective cue is distinct from a legal next-move recommendation.
// Only reuse a verified knight path if the source and destination are unchanged.
function knightCue(explanation, board) {
  const knight = explanation.alternative;
  if (knight?.piece !== 'n' || knight.before !== explanation.move.before || knight.captured ||
      board.get(knight.from)?.type !== 'n' || board.get(knight.from)?.color !== knight.color || board.get(knight.to)) return null;
  return { from: knight.from, to: knight.to, illustrative: true, explanationKind: 'instead',
    label: `${knight.san} instead of ${explanation.move.san}` };
}
export function coachVisuals(explanation, board) {
  const result = { arrows: [], marks: ideaHighlights(explanation, board) };
  if (!explanation || board.fen() !== explanation.move.after) return result;
  const fact = explanation.facts.find(item => explanation.supportingFactIds.includes(item.id));
  const kind = fact?.kind;
  const mark = (square, tone, label) => ({ square, tone, label });
  const reply = explanation.response[0];
  if (fact?.marks) {
    // Endgame facts name their own squares; a refuting reply is drawn only if legal here.
    result.marks = fact.marks.map(item => mark(item.square, item.tone, fact.text));
    const arrow = fact.reply && legalExplanationArrow(board, fact.reply, 'threat', fact.text);
    if (arrow) result.arrows.push(arrow);
    // King routes and promotion paths: future steps, so they are drawn as routes, not as legal moves.
    for (const [from, to] of fact.paths || []) result.arrows.push({ from, to, illustrative: true, explanationKind: 'route', label: fact.text });
  } else if (['ignored-threat', 'allowed-fork', 'abandoned-defense', 'immediate-capture-comparison', 'immediate-mate-comparison'].includes(kind) || kind?.startsWith('allows-')) {
    const arrow = legalExplanationArrow(board, reply, 'threat', fact.text);
    if (arrow) result.arrows.push(arrow);
    result.marks = [mark(reply.to, 'threat', fact.text)];
    if (kind === 'allows-trade' && fact.squares[1]) result.marks.push(mark(fact.squares[1], 'defense', fact.text));
    if (kind === 'abandoned-defense') result.marks.push(mark(fact.squares[2], 'defense', fact.text));
    if (kind === 'allowed-fork' || kind === 'allows-pressure') result.marks.push(...fact.squares.slice(1).map(s => mark(s, 'threat', fact.text)));
  } else if (['overload', 'trapped-piece', 'forcing-check'].includes(kind)) {
    result.marks = fact.squares.map((s, i) => mark(s, i ? 'threat' : 'preferred', fact.text));
  } else if (['answers-threat', 'rook-battery', 'prevents-mate'].includes(kind)) {
    result.marks = fact.squares.map((s, i) => mark(s, i === 2 ? 'threat' : 'defense', fact.text));
  } else if (kind === 'missed-attack') {
    const [, destination, target] = fact.squares;
    result.marks = [mark(destination, 'preferred', fact.text), mark(target, 'threat', fact.text)];
  } else if (kind === 'missed-fork' || kind === 'checking-fork') {
    const [destination, ...targets] = fact.squares;
    result.marks = [mark(destination, 'preferred', fact.text), ...targets.map(s => mark(s, 'threat', fact.text))];
    // A fork is a relationship, not two playable moves. Mark both victims.
  } else if (kind === 'piece-exchange') {
    const arrow = legalExplanationArrow(board, reply, 'reply', fact.text);
    if (arrow) result.arrows.push(arrow);
    result.marks = [mark(reply.to, 'plan', fact.text)];
  } else if (kind === 'king-exposure') {
    const arrow = legalExplanationArrow(board, reply, 'threat', fact.text);
    if (arrow) result.arrows.push(arrow);
    result.marks = fact.squares.map(s => mark(s, 'threat', fact.text));
  } else if (fact?.evidence?.alternativeSquares) {
    result.marks = [mark(explanation.alternative.to, 'preferred', fact.text)];
  } else if (['opening-plan', 'completed-exchange', 'king-escape', 'knight-outpost', 'open-file', 'semi-open-file', 'pawn-break', 'passed-pawn', 'piece-activity'].includes(kind)) {
    result.marks = fact.squares.map(s => mark(s, 'plan', fact.text));
  } else if (kind === 'rook-support') {
    result.marks = fact.squares.map(s => mark(s, 'defense', fact.text));
  } else if (['favorable-trade', 'intermediate-check', 'remove-defender', 'deflection', 'tempo-attack'].includes(kind)) {
    result.marks = fact.squares.map((s, i) => mark(s, i ? 'threat' : 'preferred', fact.text));
  } else if (kind === 'new-defense') {
    result.marks = fact.squares.map((s, i) => mark(s, i === 2 ? 'threat' : 'defense', fact.text));
  } else if (['new-attack', 'skewer', 'absolute-pin', 'relative-pin'].includes(kind)) {
    result.marks = fact.squares.map((s, i) => mark(s, i ? 'threat' : 'preferred', fact.text));
  } else if (explanation.alternative && (fact?.level === 'comparative' || !fact && explanation.reason.includes(explanation.alternative.san))) {
    result.marks.push(mark(explanation.alternative.to, 'preferred', explanation.reason));
  }
  if (kind === 'missed-fork' || kind === 'missed-attack') {
    const cue = knightCue(explanation, board);
    if (cue) result.arrows.push(cue);
  }
  return result;
}

export function illustrationVisuals(illustration, board) {
  const { explanation, step, line, lineMode = 'played', view = 'idea' } = illustration;
  if (step === 0) {
    const arrow = legalExplanationArrow(board, line[0], lineMode === 'alternative' ? 'alternative' : 'played', lineMode === 'alternative' ? 'Preferred alternative from the before-position' : 'The selected move from its before-position');
    return { arrows: arrow ? [arrow] : [], marks: [] };
  }
  if (lineMode === 'played' && view === 'idea' && step === 1) return coachVisuals(explanation, board);
  const next = line[step], opponent = next?.color !== explanation.move.color;
  const label = opponent ? `Opponent's suggested reply in the ${lineMode} continuation` : `Next mover continuation in the ${lineMode} line`;
  const arrow = legalExplanationArrow(board, next, opponent ? 'reply' : 'continuation', label);
  return { arrows: arrow ? [arrow] : [], marks: [] };
}

// Restore the user's preview before pressing Next without confusing it with
// an explanation of the move just played. Read accepted current-root evidence;
// never draw the preceding move's before-PV on its after-position.
export function nextMoveRecommendation(board, { generationId, nextRecord, position, currentRecord }) {
  const accepted = record => record && (!generationId || record.provenance?.generationId === generationId);
  const candidates = [
    accepted(nextRecord) ? nextRecord.comparisonBefore || nextRecord.recheck?.best || nextRecord.before : null,
    position,
    accepted(currentRecord) ? currentRecord.after : null,
  ];
  for (const evaluation of candidates) {
    if (!evaluation || !Number.isFinite(evaluation.cp) || evaluation.fen !== board.fen() || evaluation.generationId && evaluation.generationId !== generationId) continue;
    const uci = evaluation.pv?.[0];
    if (typeof uci !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci) || board.get(uci.slice(0, 2))?.color !== board.turn()) continue;
    const move = board.moves({ square: uci.slice(0, 2), verbose: true }).find(move => move.to === uci.slice(2, 4) && (move.promotion || '') === uci.slice(4));
    if (move) return { from: move.from, to: move.to, best: true, recommendation: true, san: move.san, label: `Best next move for ${move.color === 'w' ? 'White' : 'Black'}: ${move.san}` };
  }
  return null;
}
