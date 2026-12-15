import { toUci } from './chess.js';

// Shared building blocks for endgame coaching facts.
// Evidence tiers, never an engine score:
//   proven      a rule of chess, a solved table, a rule checked against tablebases, or a mate on the board
//   calculated  counted by replaying legal moves (pawn runs, races, promotions, stored engine lines)
//   observed    a feature of the position after an engine-approved move
//   engine      what the engine's evaluation did; always worded as the engine's view
export const LESSONS = {
  Stalemate: 'When the opponent has only a few moves left, check that one of them is still legal before you play a quiet move.',
  Opposition: 'When the kings face each other with one square between them, the player who does not have to move holds the opposition.',
  'Key squares': 'Bring the king to the squares in front of the pawn before pushing it.',
  'King and pawn ending': 'Lead with the king and keep the pawn behind it until the way is clear.',
  'Pawn race': 'Count the moves each pawn needs, then check whether either promotion comes with check.',
  'Square of the pawn': 'Picture a square from the pawn to its promotion square. A king that can step inside it catches the pawn.',
  'Passed pawn': 'Look for a piece that could stand in front of the pawn before deciding whether to push again.',
  Blockade: 'The safest way to stop a passed pawn is a piece on the square in front of it.',
  Promotion: 'Before promoting, check the opponent’s next move. A queen is usually right, unless it gives stalemate.',
  'King activity': 'With few pieces left the king is a fighting piece. Compare where each king is heading.',
  'Drawn material': 'Count what is left after every capture. A lone bishop or knight cannot give checkmate.',
  'Keeping the win': 'Before each move, check which of your pieces the enemy king can reach.',
  'Rook pawn': 'A pawn on the a- or h-file is the hardest to promote: the defending king only has to reach the corner.',
  'Into the endgame': 'With fewer pieces left, the kings can come toward the center and passed pawns gain in value.',
  'Corresponding squares': 'Some king squares only work as a pair: for each square the enemy king takes, find the one square that answers it.',
  Fortress: 'A fortress is a set-up the stronger side cannot break down. A few occur often and are worth knowing by heart.',
  'Converting an advantage': 'When ahead, keep it simple: stop the opponent’s counterplay first, then trade pieces and advance.',
  'Holding the draw': 'When worse, look for the one resource that holds: a blockade, a safe corner, a perpetual check or the right king square.',
  Zugzwang: 'Zugzwang means every available move makes your position worse. Look for positions where you would rather pass.',
  Triangulation: 'When the same position with the other side to move would win, look for a three-move king route back to the same square.',
  'Spare move': 'Count each side’s free pawn moves before the kings meet. The player with a spare move decides who must give way.',
  Breakthrough: 'When pawns face each other, check whether giving one or two away lets a third run through.',
  'Outside passed pawn': 'A passed pawn far from the other pawns pulls the enemy king away. Look at what your own king can win in the meantime.',
  'Connected passed pawns': 'Advance connected passed pawns side by side so that each can protect the other.',
  'Lucena position': 'With the pawn one step from promotion and your king in front of it, bring the rook four ranks up the board to shelter the king from checks.',
  'Philidor position': 'Keep the rook on the rank in front of the enemy king until the pawn advances onto it, then drop back and check from behind.',
  'Rook activity': 'In rook endings an active rook is usually worth more than a pawn. Compare what each rook attacks.',
  'Cutting off the king': 'A rook can hold the enemy king behind a file or rank. Count how many files separate it from the pawn.',
  'Rook behind the pawn': 'Rooks belong behind passed pawns: the pawn’s advance gives the rook more room.',
  'Checking distance': 'Give rook checks from as far away as possible, so the king cannot attack the rook while it escapes.',
  'Opposite-colored bishops': 'With bishops on opposite colors, each side controls squares the other bishop can never touch. A blockade on those squares often holds a pawn down.',
  'Wrong-colored bishop': 'A rook pawn only wins with a bishop that controls its promotion square. Check the color of the corner first.',
  'Bishop ending': 'Keep your pawns off the color of your own bishop and aim at enemy pawns fixed on the color of yours.',
  'Knight ending': 'A knight stops a passed pawn best from the square in front of it or by guarding that square.',
  'Stopping the pawn': 'Control the square in front of a passed pawn before it gets there.',
  'Perpetual check': 'When you are worse, look for a series of checks the king cannot escape. Repeating the position draws.',
  'King safety': 'In queen endings, count the checks each queen has before making a quiet move.',
  'Promotion threat': 'A pawn on the seventh rank forces the opponent to react at once. Count the moves that actually stop it.',
  Simplification: 'When you are ahead, even trades bring you closer to a winning ending. Check what is left after every exchange.',
  'Mating technique': 'Shrink the area the lone king can reach, bring your own king closer, and check that the king always keeps one legal move.',
  'Piece activity': 'Compare the squares the piece can reach from each post.',
};
export const SOURCES = { proven: 'endgame-proof', calculated: 'legal-calculation', observed: 'board-rules', engine: 'engine-evaluation' };
const LEVELS = { proven: 'consequence', calculated: 'consequence', observed: 'observable', engine: 'comparative' };

export const side = color => color === 'w' ? 'White' : 'Black';
export const list = values => values.length < 2 ? values[0] || '' : `${values.slice(0, -1).join(', ')} and ${values.at(-1)}`;
// Ranks are always named as they are numbered on the board, for either color.
const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
export const rankName = square => `${ORDINALS[Number(square[1])]} rank`;
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export const described = raw => ({ ...raw, uci: toUci(raw), number: Number(raw.before.split(' ')[5]) });

// `marks` is a list of [square, tone]; empty entries are dropped so callers can use `condition && [...]`.
// `extra.paths` is a list of [from, to] steps drawn as route arrows on the board.
export function fact(kind, tier, topic, text, marks, extra = {}) {
  const shown = marks.filter(Boolean);
  return {
    id: kind, kind, tier, topic, lesson: LESSONS[topic], text,
    squares: shown.map(([square]) => square), marks: shown.map(([square, tone]) => ({ square, tone })),
    level: LEVELS[tier], source: SOURCES[tier],
    ...extra, evidence: { provesClassification: false, ...extra.evidence },
  };
}
