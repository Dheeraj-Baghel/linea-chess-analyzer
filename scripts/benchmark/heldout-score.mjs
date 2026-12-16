// Scores Linea's reviews of the held-out real games against a deep reference.
//
//   node scripts/benchmark/heldout-games.mjs <games.json>
//   node scripts/benchmark/reference.mjs <stockfish-binary> games <games.json> <reference.json> 2000000
//   node scripts/review-comparison/run-review.mjs --set validation --split evaluation --label <label>
//   node scripts/benchmark/heldout-score.mjs <label> <reference.json> [more reference files] [--out file.json]
//
// The games are the evaluation split of the frozen validation set: real games
// that were never used to develop or tune anything. For every move the
// reference gives the loss on the app's win-chance scale; the same limits as
// the curated benchmark turn it into error (12 points or more), sound (2 or
// less) or unclear (not scored).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// The app's modules use extension-less imports, so they are loaded the way the
// review runner loads them: through Vite, unbundled and unchanged.
const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
const [{ parseGame }, { chanceLoss }, { moveExplanation }] = await Promise.all(['/src/chess.js', '/src/accuracy.js', '/src/review.js'].map(file => server.ssrLoadModule(file)));
const args = process.argv.slice(2), outIndex = args.indexOf('--out');
const outFile = outIndex >= 0 ? args[outIndex + 1] : null, positional = args.filter((value, index) => index !== outIndex && index !== outIndex + 1 || outIndex < 0);
const [label, ...referenceFiles] = positional;
if (!label || !referenceFiles.length) { console.error('usage: heldout-score.mjs <label> <reference.json> [...] [--out file.json]'); process.exit(2); }
const ERROR = 12, SOUND = 2, EQUAL = 3, SERIOUS = ['mistake', 'blunder', 'miss'], FLAGGED = [...SERIOUS, 'inaccuracy'];
const reference = new Map(), meta = {};
for (const file of referenceFiles) { const data = JSON.parse(readFileSync(file, 'utf8')); Object.assign(meta, { engine: data.engine, nodes: data.nodes }); for (const game of data.results) reference.set(game.id, game.positions); }
const frozen = JSON.parse(readFileSync(path.join(root, 'tests/fixtures/review-comparison/validation-set.json'), 'utf8'));
const dir = path.join(root, 'artifacts/testing/review-comparison', `validation-${label}`);
const band = rating => rating < 1300 ? 'under 1300' : rating < 1900 ? '1300 to 1899' : rating < 2500 ? '1900 to 2499' : '2500 and over';
const san = (fen, uci) => { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san; } catch { return uci; } };

const moves = [], games = [];
for (const item of frozen.games.filter(entry => entry.split === 'evaluation')) {
  const positions = reference.get(item.id);
  if (!positions) throw new Error(`No reference for game ${item.id}`);
  const run = JSON.parse(readFileSync(path.join(dir, `${item.id}-run1.json`), 'utf8')), evidence = run.evidence;
  const game = { ...parseGame(evidence.originalPgn), id: item.id };
  const records = Object.fromEntries(evidence.records.map(entry => [entry.ply, entry.evidence]));
  const board = new Chess(game.initialFen);
  games.push({ id: item.id, plies: game.moves.length, timeClass: item.timeClass, whiteRating: item.whiteRating, blackRating: item.blackRating, reviewSeconds: run.run.elapsedMs / 1000, accuracy: { w: evidence.accuracy.w.accuracy, b: evidence.accuracy.b.accuracy }, chesscom: item.chesscomAccuracy });
  game.moves.forEach((move, index) => {
    const ply = index + 1, record = records[ply], before = positions[index], after = positions[ply];
    const fen = board.fen(), officers = fen.split(' ')[0].replace(/[^nbrqNBRQ]/g, '').length;
    const phase = move.number <= 10 ? 'opening' : officers <= 6 ? 'endgame' : 'middlegame';
    const loss = chanceLoss(before.lines[0], after.lines[0], move.color);
    const truth = loss >= ERROR ? 'error' : loss <= SOUND ? 'sound' : 'unclear';
    const best = before.lines.filter(line => chanceLoss(before.lines[0], line, move.color) <= EQUAL).map(line => line.uci);
    const complete = best.length < before.lines.length || board.moves().length <= before.lines.length;
    const source = record.comparisonBefore || record.recheck?.best || record.before, suggested = source?.pv?.[0] || null;
    const explanation = moveExplanation(move, record, { game, ply, records, coachColor: move.color });
    const text = explanation ? [explanation.body, explanation.more, ...(explanation.teach?.points || []).map(point => point.text)].filter(Boolean).join(' ') : '';
    const sign = move.color === 'w' ? 1 : -1;
    // A reference mate that backs a mate mentioned in the explanation: for either side, before or after the move.
    const referenceMate = [before.lines[0], after.lines[0]].some(line => line.mate !== null && line.mate !== undefined) || Boolean(after.terminal === 'checkmate');
    moves.push({
      game: item.id, ply, san: move.san, color: move.color, phase, timeClass: item.timeClass, band: band(move.color === 'w' ? item.whiteRating : item.blackRating),
      referenceLoss: Math.round(loss * 10) / 10, truth, label: record.type, lineaLoss: Number.isFinite(record.loss) ? Math.round(record.loss * 10) / 10 : null, provisional: Boolean(record.provisional),
      suggested: suggested ? san(fen, suggested) : null, trueBest: best.map(uci => san(fen, uci)), bestPass: truth !== 'error' ? null : suggested && best.includes(suggested) ? true : complete ? false : null,
      explained: Boolean(text), mentionsMate: /\bmate\b|checkmate/i.test(text), referenceMate, mateForMover: before.lines[0].mate !== null && before.lines[0].mate * sign > 0, text,
    });
    board.move({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), promotion: move.uci[4] });
  });
}

const share = (list, test) => ({ count: list.filter(test).length, of: list.length, percent: list.length ? Math.round(1000 * list.filter(test).length / list.length) / 10 : null });
const verdicts = list => {
  const errors = list.filter(move => move.truth === 'error'), sound = list.filter(move => move.truth === 'sound');
  return { moves: list.length, errors: errors.length, sound: sound.length, unclear: list.length - errors.length - sound.length,
    errorsCaught: share(errors, move => SERIOUS.includes(move.label)), errorsFlaggedAtAll: share(errors, move => FLAGGED.includes(move.label)),
    soundNotFlagged: share(sound, move => !FLAGGED.includes(move.label)), soundNotSerious: share(sound, move => !SERIOUS.includes(move.label)) };
};
const groups = key => Object.fromEntries([...new Set(moves.map(move => move[key]))].map(value => [value, verdicts(moves.filter(move => move[key] === value))]));
const serious = moves.filter(move => SERIOUS.includes(move.label));
const accuracyPairs = games.flatMap(game => ['w', 'b'].filter(color => Number.isFinite(game.accuracy[color]) && Number.isFinite(game.chesscom?.[color])).map(color => game.accuracy[color] - game.chesscom[color]));
const summary = {
  label, reference: meta, limits: { error: ERROR, sound: SOUND, equal: EQUAL }, games: games.length,
  overall: verdicts(moves), byPhase: groups('phase'), byTimeClass: groups('timeClass'), byRatingBand: groups('band'),
  // Of the moves Linea called a serious error, how many the reference agrees are at least not sound.
  seriousLabels: { total: serious.length, referenceError: serious.filter(move => move.truth === 'error').length, referenceUnclear: serious.filter(move => move.truth === 'unclear').length, referenceSound: serious.filter(move => move.truth === 'sound').length },
  bestMove: (() => { const scored = moves.filter(move => move.bestPass !== null); return { scored: scored.length, passed: scored.filter(move => move.bestPass).length }; })(),
  explanations: { moves: moves.length, explained: moves.filter(move => move.explained).length, mentionMate: moves.filter(move => move.mentionsMate).length, mentionMateWithReferenceMate: moves.filter(move => move.mentionsMate && move.referenceMate).length },
  accuracyAgainstChesscom: { players: accuracyPairs.length, meanAbsoluteDifference: Math.round(100 * accuracyPairs.reduce((total, value) => total + Math.abs(value), 0) / accuracyPairs.length) / 100, meanDifference: Math.round(100 * accuracyPairs.reduce((total, value) => total + value, 0) / accuracyPairs.length) / 100 },
  speed: { plies: moves.length, reviewSeconds: Math.round(games.reduce((total, game) => total + game.reviewSeconds, 0)), msPerPly: Math.round(1000 * games.reduce((total, game) => total + game.reviewSeconds, 0) / moves.length) },
};
const lists = {
  errorsNotCaught: moves.filter(move => move.truth === 'error' && !SERIOUS.includes(move.label)),
  soundCalledSerious: moves.filter(move => move.truth === 'sound' && SERIOUS.includes(move.label)),
  wrongBestMove: moves.filter(move => move.bestPass === false),
  mateMentionedWithoutReferenceMate: moves.filter(move => move.mentionsMate && !move.referenceMate),
};
await server.close();
if (outFile) writeFileSync(outFile, `${JSON.stringify({ summary, games, lists, moves }, null, 1)}\n`);
console.log(JSON.stringify(summary, null, 1));
for (const [name, list] of Object.entries(lists)) {
  console.log(`\n${name}: ${list.length}`);
  for (const move of list.slice(0, 40)) console.log(`  ${move.game} ply ${move.ply} ${move.san} [${move.label}] reference loss ${move.referenceLoss}, Linea loss ${move.lineaLoss}, suggested ${move.suggested}, true best ${move.trueBest.join('/')}${name.startsWith('mate') ? ` :: ${move.text.slice(0, 160)}` : ''}`);
}
