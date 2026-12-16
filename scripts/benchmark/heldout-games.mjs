// Writes the held-out real games (the evaluation split of the frozen validation
// set) in the form scripts/benchmark/reference.mjs reads in `games` mode.
//   node scripts/benchmark/heldout-games.mjs <output.json> [chunks]
// With `chunks` it writes <output>.1.json ... so several reference searches can run side by side.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseGame } from '../../src/chess.js';

const [output, chunksArg] = process.argv.slice(2), chunks = Number(chunksArg || 1);
const frozen = JSON.parse(readFileSync(new URL('../../tests/fixtures/review-comparison/validation-set.json', import.meta.url), 'utf8'));
const games = frozen.games.filter(item => item.split === 'evaluation').map(item => {
  const game = parseGame(item.pgn);
  return { id: item.id, initialFen: game.initialFen, uci: game.moves.map(move => move.uci), white: item.white, black: item.black, whiteRating: item.whiteRating, blackRating: item.blackRating, timeClass: item.timeClass, timeControl: item.timeControl, plies: game.moves.length };
});
if (chunks <= 1) writeFileSync(output, `${JSON.stringify({ games })}\n`);
else {
  // Longest games first, each to the lightest chunk, so the chunks take about the same time.
  const parts = Array.from({ length: chunks }, () => ({ games: [], plies: 0 }));
  for (const game of [...games].sort((a, b) => b.plies - a.plies)) { const part = parts.reduce((least, item) => item.plies < least.plies ? item : least); part.games.push(game); part.plies += game.plies; }
  parts.forEach((part, index) => writeFileSync(output.replace(/\.json$/, `.${index + 1}.json`), `${JSON.stringify({ games: part.games })}\n`));
}
console.log(games.length, 'games', games.reduce((total, game) => total + game.plies, 0), 'plies', JSON.stringify(games.map(game => [game.id, game.plies, game.timeClass, game.whiteRating, game.blackRating])));
