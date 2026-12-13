const coaches = ['rook', 'knight', 'bishop', 'king'];

function browserSeed() {
  const key = 'linea.coachSeed';
  const fresh = crypto.getRandomValues(new Uint32Array(1))[0];
  try {
    const stored = localStorage.getItem(key);
    if (stored !== null) return Number(stored);
    localStorage.setItem(key, String(fresh));
  } catch { /* Storage disabled: keep the seed for the current session. */ }
  return fresh;
}

const seed = browserSeed();

export function reviewCoach(game) {
  const id = game.source?.id ? game.source.provider + '/' + game.source.id : game.rawPgn || game.initialFen;
  let hash = seed;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  // Mix the final digits of consecutive provider game IDs into the high bits.
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return coaches[hash >>> 30];
}
