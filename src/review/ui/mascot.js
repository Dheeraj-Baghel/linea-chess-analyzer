// Which of the four coaches comments a game. It is the same one every time the game is opened in this
// browser. The choice has nothing to do with the review.
const COACHES = ['rook', 'knight', 'bishop', 'king'], KEY = 'linea.coachSeed';

function browserSeed() {
  const fresh = crypto.getRandomValues(new Uint32Array(1))[0];
  try {
    const stored = localStorage.getItem(KEY);
    if (stored !== null) return Number(stored);
    localStorage.setItem(KEY, String(fresh));
  } catch { /* Storage may be blocked: the choice then holds until the page is closed. */ }
  return fresh;
}
let seed = null;

export function gameCoach(game, start = seed ??= browserSeed()) {
  const id = game.source?.id ? `${game.source.provider}/${game.source.id}` : game.rawPgn || game.initialFen; let hash = start;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  // Mixes the last digits, in which the numbers of games of one day differ.
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b); hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return COACHES[hash >>> 30];
}
