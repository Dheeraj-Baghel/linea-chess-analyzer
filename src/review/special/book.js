import { positionKey } from '../../openings.js';

// Is a position known from the CC0 opening data? Positions are looked up one by one, so a game that
// leaves the known lines and comes back is Book again. Loaded when the first review needs it; after a
// failure the next one tries again, and until then no move is Book.
let loading = null;
export function loadBook(load = () => import('../../data/opening-book-positions.json').then(module => module.default)) {
  loading ??= Promise.resolve().then(load).then(({ positions }) => {
    const known = new Set(positions), seen = new Map();
    return fen => { if (!seen.has(fen)) { if (seen.size > 2000) seen.clear(); seen.set(fen, known.has(positionKey(fen))); } return seen.get(fen); };
  }).catch(error => { loading = null; throw error; });
  return loading;
}
