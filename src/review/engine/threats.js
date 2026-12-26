import { Chess } from 'chess.js';
import { sameJson, validResult } from './record.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from './settings.js';

// The threat search: the same position with the other side to move. Its best line is what that
// player would do with two moves in a row. It runs after the main scan, in its own record, so a
// review is complete without it. Change anything here and `version` must change with it.
export const THREAT_SETTINGS = Object.freeze({ version: 'linea-threat-settings-1', depth: 12, nodes: 200000, multiPv: 1 });
export const THREAT_FORMAT = 'linea-threat-record-1';

// Stockfish 19 stops for good on an illegal position, and the worker with it, so nothing
// unchecked is ever sent. chess.js refuses missing or extra kings and pawns on an outer rank.
// Flipping cannot change the number of pieces, which the main scan has already searched.
const HOMES = { K: ['w', 'e1', 'h1'], Q: ['w', 'e1', 'a1'], k: ['b', 'e8', 'h8'], q: ['b', 'e8', 'a8'] };
function possible(chess, castling) {
  const [white, black] = ['w', 'b'].map(color => chess.findPiece({ type: 'k', color })[0]);
  if (Math.max(Math.abs(white.charCodeAt(0) - black.charCodeAt(0)), Math.abs(white[1] - black[1])) < 2) return false;
  const stands = (square, type, color) => { const piece = chess.get(square); return piece?.type === type && piece.color === color; };
  return castling === '-' || [...castling].every(right => { const [color, king, rook] = HOMES[right]; return stands(king, 'k', color) && stands(rook, 'r', color); });
}
// Only the side to move changes. En passant belonged to the move just made, and the clocks
// start again because the search has no history.
export function flipSide(fen) {
  const [board, turn, castling] = fen.split(' '), skip = skipped => ({ fen: null, skipped });
  const flipped = `${board} ${turn === 'w' ? 'b' : 'w'} ${castling} - 0 1`;
  let chess;
  try { chess = new Chess(flipped); } catch { return skip('invalid'); }
  // In check after the flip: the player who had just moved left the king attacked.
  if (!possible(chess, castling) || chess.isCheck()) return skip('invalid');
  // A player in check cannot give up the move: the king would be taken.
  if (chess.isAttacked(chess.findPiece({ type: 'k', color: turn })[0], chess.turn())) return skip('check');
  return chess.moves().length ? { fen: flipped, skipped: null } : skip('no-moves');
}
// `plan` comes from reviewPositions(game).
export function threatPlan(plan) {
  return plan.map(({ ply, fen, finished }) => ({ ply, ...(finished ? { fen: null, skipped: 'finished' } : flipSide(fen)) }));
}

// The saved form, beside the main record in the `reviews` store. The key also names the main
// settings, because the record names them and is refused when they differ.
export function threatKey({ gameKey, signature }, engine = REVIEW_ENGINE, settings = THREAT_SETTINGS, reviewSettings = REVIEW_SETTINGS.version) {
  return JSON.stringify([THREAT_FORMAT, gameKey, signature, engine.version, engine.wasmSha256, settings.version, reviewSettings]);
}
export function toThreatRecord({ gameKey, signature, threats, results, status, info, now }) {
  return {
    key: threatKey({ gameKey, signature }), format: THREAT_FORMAT, gameKey, signature, engine: { ...REVIEW_ENGINE }, settings: { ...THREAT_SETTINGS }, reviewSettings: REVIEW_SETTINGS.version, status,
    positions: threats.map(position => savedThreat(position, results[position.ply])), info: { ...info, savedAt: now },
  };
}
export function savedThreat({ ply, fen, skipped }, result) { return { ply, fen, skipped, result: result ?? null }; }

// Results by ply, with null for a skipped position, or null for a record of another game, build
// or settings. A damaged position is left out, so it is searched again.
export function readThreatRecord(record, { gameKey, signature, threats }) {
  if (record?.format !== THREAT_FORMAT || record.key !== threatKey({ gameKey, signature }) || record.gameKey !== gameKey || record.signature !== signature ||
    !sameJson(record.engine, REVIEW_ENGINE) || !sameJson(record.settings, THREAT_SETTINGS) || record.reviewSettings !== REVIEW_SETTINGS.version ||
    !['complete', 'unfinished'].includes(record.status) || !Array.isArray(record.positions) || record.positions.length !== threats.length) return null;
  const results = {};
  for (const position of threats) {
    const saved = record.positions[position.ply];
    if (saved && sameJson(savedThreat(position, saved.result), saved) && (position.skipped ? saved.result === null : validResult(saved.result, position))) results[position.ply] = saved.result;
  }
  return { results, info: record.info || {} };
}
