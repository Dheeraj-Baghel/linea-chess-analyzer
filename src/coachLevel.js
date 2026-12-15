// Adaptive coaching: the same explanation told for a beginner, an
// intermediate player or an advanced player. The level changes how much is
// said and in which words; it never changes the facts, the label of a move or
// the chosen explanation.
export const LEVELS = ['beginner', 'intermediate', 'advanced'];
export const LEVEL_LABELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
export const LEVEL_KEY = 'linea-coach-level';

// Rating bands for the automatic level. Ratings from different sites are not
// the same scale, so this is a starting point that the player can override.
export function levelFromRating(rating) {
  const value = typeof rating === 'string' && rating.trim() === '' ? NaN : Number(rating);
  if (!Number.isFinite(value) || value < 100 || value > 4000) return null;
  return value < 1200 ? 'beginner' : value < 1800 ? 'intermediate' : 'advanced';
}

// An explicit preference wins; otherwise the rating of the player being
// coached in this game; otherwise intermediate.
export function resolveLevel(preference, game, color) {
  if (LEVELS.includes(preference)) return { level: preference, source: 'preference', rating: null };
  const rating = game?.headers?.[color === 'b' ? 'BlackElo' : 'WhiteElo'], level = levelFromRating(rating);
  return level ? { level, source: 'rating', rating: Number(rating) } : { level: 'intermediate', source: 'default', rating: null };
}
export function readLevelPreference(storage) {
  try { const value = (storage || window.localStorage).getItem(LEVEL_KEY); return LEVELS.includes(value) ? value : 'auto'; } catch { return 'auto'; }
}
export function saveLevelPreference(value, storage) {
  try {
    const store = storage || window.localStorage;
    if (LEVELS.includes(value)) store.setItem(LEVEL_KEY, value); else store.removeItem(LEVEL_KEY);
    return true;
  } catch { return false; }
}

// Chess words a beginner may not know, with a one-sentence meaning. The first
// one that occurs in what the coach says is explained.
const GLOSSARY = [
  [/\bpins?\b|\bpinned\b/i, 'Pin', 'A pin is an attack on a piece that cannot move away without exposing a more valuable piece behind it.'],
  [/\bskewers?\b/i, 'Skewer', 'A skewer attacks two pieces on one line: when the front piece moves away, the piece behind it can be taken.'],
  [/\bforks?\b/i, 'Fork', 'A fork is one move that attacks two pieces at the same time.'],
  [/\bdiscovered (attack|check)\b/i, 'Discovered attack', 'A discovered attack happens when a piece moves away and uncovers an attack from the piece behind it.'],
  [/\bstalemate\b/i, 'Stalemate', 'Stalemate means the player to move has no legal move and is not in check. The game is a draw.'],
  [/\bperpetual check\b/i, 'Perpetual check', 'Perpetual check is a series of checks the king can never escape. The game is a draw.'],
  [/\bopposition\b/i, 'Opposition', 'Two kings are in opposition when they face each other with one square between them. The player who does not have to move has the advantage.'],
  [/\bzugzwang\b/i, 'Zugzwang', 'Zugzwang means every move you could make would worsen your position, but you have to move.'],
  [/\btriangulat/i, 'Triangulation', 'Triangulation is a king walk of three moves back to the same square, to hand the move to the opponent.'],
  [/\bpassed pawns?\b/i, 'Passed pawn', 'A passed pawn has no enemy pawn in front of it or on the files beside it, so no pawn can stop it.'],
  [/\bdoubled? (the |your |their )?pawns\b|\bdoubles (your|their) pawns\b/i, 'Doubled pawns', 'Doubled pawns are two pawns of one color on the same file. They cannot protect each other.'],
  [/\bisolated\b/i, 'Isolated pawn', 'An isolated pawn has no pawn of its own color on the files beside it, so only pieces can defend it.'],
  [/\b(half|semi)-open\b/i, 'Half-open file', 'A half-open file has no pawn of your own on it, so your rook can attack along it.'],
  [/\bopen [a-h]-file\b|\bopen file\b/i, 'Open file', 'An open file has no pawns on it. Rooks are strongest there.'],
  [/\boutpost\b/i, 'Outpost', 'An outpost is a square in the enemy half that a pawn protects and no enemy pawn can attack.'],
  [/\bblockade\b|\bblocks the path of the pawn\b/i, 'Blockade', 'A blockade is a piece placed on the square in front of a pawn so that the pawn cannot advance.'],
  [/\bbreakthrough\b/i, 'Breakthrough', 'A breakthrough gives up one or two pawns so that another pawn gets through to promote.'],
  [/\bfortress\b/i, 'Fortress', 'A fortress is a defensive set-up the stronger side cannot break down, so the game is drawn.'],
  [/\bunderpromotion\b|=[NBR]\b/, 'Underpromotion', 'Underpromotion means promoting a pawn to a knight, bishop or rook instead of a queen.'],
  [/\ben passant\b/i, 'En passant', 'En passant: a pawn that advances two squares past an enemy pawn can be taken by it as if it had moved only one square.'],
  [/\bcastl(e|es|ing)\b|\bO-O\b/, 'Castling', 'Castling moves the king two squares toward a rook and the rook to the other side of it, in one move.'],
  [/\bcheckmate\b/i, 'Checkmate', 'Checkmate means the king is attacked and no move can end the attack. The game is over.'],
  [/\bfor free\b/i, 'For free', 'Taking a piece “for free” means the opponent cannot take back on that square.'],
  [/\bgives check\b|\bis check\b|\bin check\b/i, 'Check', 'Check means the king is attacked. The attack must be ended at once: move the king, block, or take the attacker.'],
];
export function glossaryTerm(...texts) {
  for (const text of texts) {
    const found = text && GLOSSARY.find(([pattern]) => pattern.test(text));
    if (found) return { term: found[1], meaning: found[2] };
  }
  return null;
}

// A beginner gets the better move without a row of notation to decode.
const CONTINUATION = / After \S+, (play might continue|a likely continuation is) [^.]+\.$/;
const numbered = moves => moves.map((move, index) => `${move.color === 'w' ? `${move.number}. ` : index === 0 ? `${move.number}… ` : ''}${move.san}`).join(' ');

// `explanation` is the result of moveExplanation at its default (intermediate) wording.
export function adaptExplanation(explanation, level) {
  if (!explanation || !LEVELS.includes(level) || !explanation.teach) return explanation;
  const { teach } = explanation, base = { ...explanation, level };
  if (level === 'intermediate') return base;
  if (level === 'beginner') {
    const body = CONTINUATION.test(explanation.body) ? `${explanation.body.replace(CONTINUATION, '')} Play it on the board to see what changes.` : explanation.body;
    const points = [...teach.points];
    // The principle is worth repeating to a beginner after a good move too.
    if (teach.principle && !points.some(point => point.id === 'principle') && !points.some(point => point.text === teach.principle)) points.push({ id: 'principle', label: 'Remember', text: teach.principle });
    return { ...base, body, term: glossaryTerm(body, explanation.more, ...points.map(point => point.text)), teach: { ...teach, points } };
  }
  // Advanced: no kind of move, no principle; the line instead.
  const points = teach.points.filter(point => !['does', 'principle'].includes(point.id));
  const line = (explanation.response || []).slice(0, 5);
  if (line.length && !explanation.provisional) points.push({ id: 'line', label: `After ${explanation.move.san}`, text: numbered(line) });
  return { ...base, teach: { ...teach, points } };
}
