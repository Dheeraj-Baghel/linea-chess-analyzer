import { parseGame } from '../../chess.js';
import { normalizeUsername, parseChessComUrl } from '../../chesscom.js';
import { MAX_ANALYSIS_GAMES, SUPPORTED_FORMATS } from '../../gameBrowser.js';
import { normalizeLichessUsername, parseLichessGameId } from '../../lichess.js';
import { gameFromSaved, gamePayload, gameSignature } from '../../library.js';

export const PREFIX = 'report-v2:';
const FORMAT = 'linea-player-report-2';
const account = ({ provider, username, filter, games }) => {
  if (!['chesscom', 'lichess'].includes(provider) || !['all', ...SUPPORTED_FORMATS].includes(filter) ||
      !Array.isArray(games) || !games.length || games.length > MAX_ANALYSIS_GAMES || new Set(games.map(row => row.key)).size !== games.length) {
    throw new Error(`Choose 1–${MAX_ANALYSIS_GAMES} different games from one account.`);
  }
  return (provider === 'lichess' ? normalizeLichessUsername : normalizeUsername)(username || '');
};
const matches = (row, provider, filter) => ['w', 'b'].includes(row.color) && SUPPORTED_FORMATS.includes(row.format) &&
  (filter === 'all' || filter === row.format) && (provider === 'lichess' ? /^lichess:[a-zA-Z0-9]{8}$/ : /^chess\.com:(live|daily):\d{1,20}$/).test(row.key);

export function isManifest(row) {
  if (row?.format !== FORMAT || typeof row.key !== 'string' || !row.key.startsWith(PREFIX) ||
      !['queued', 'running', 'paused', 'completed', 'cancelled'].includes(row.status)) return false;
  try {
    return account({ ...row, games: row.selectedGames }) === row.username && row.selectedGames.every(item =>
      matches(item, row.provider, row.filter) && typeof item.signature === 'string' && typeof item.opponent === 'string' && ['win', 'draw', 'loss'].includes(item.result));
  } catch { return false; }
}

// The account used for an earlier import of this game may be the opponent. Resolve the
// side from this selection and the actual PGN, not the saved game's source.color.
function player(game, color, username) {
  const { White, Black, Result, Variant } = game.headers;
  const [own, other] = color === 'w' ? [White, Black] : [Black, White];
  if (own?.trim().toLowerCase() !== username || other?.trim().toLowerCase() === username) throw new Error('The player and color do not match the game.');
  if (!game.moves.length || !['1-0', '0-1', '1/2-1/2'].includes(Result) || (Variant && !/^(standard|chess)$/i.test(Variant))) throw new Error('Choose completed standard games with recorded moves.');
  const result = Result === '1/2-1/2' ? 'draw' : (Result === '1-0') === (color === 'w') ? 'win' : 'loss';
  return { opponent: other && other !== '?' ? other : 'Unknown opponent', result };
}

// Validate the whole sample before saving any games. Only references and the minimum
// needed to describe the selection if a game becomes unavailable go into reports.
export async function saveSelection(library, sample, active) {
  const username = account(sample), { provider, filter } = sample;
  const prepared = sample.games.map(row => {
    const { key, id, url, pgn, color, format, date } = row;
    const lichess = provider === 'lichess';
    const identity = lichess ? { id: parseLichessGameId(url) } : parseChessComUrl(url);
    if (!matches(row, provider, filter) || row.provider !== (lichess ? 'lichess' : 'chess.com') ||
        id !== identity.id || key !== (lichess ? `lichess:${id}` : `chess.com:${identity.type}:${id}`) ||
        row.username?.toLowerCase() !== username || typeof pgn !== 'string' || pgn.length > 2000000) throw new Error('This game does not match the selected account, provider or format.');
    const game = parseGame(pgn), side = player(game, color, username);
    const name = (color === 'w' ? row.white : row.black)?.name;
    if (name?.toLowerCase() !== username) throw new Error('The selected player color is inconsistent.');
    game.source = { provider: row.provider, id, url: lichess ? `https://lichess.org/${id}` : identity.url, username, color };
    return { game, item: { key, color, format, date: Number.isFinite(Date.parse(date)) ? date : null, ...side } };
  });
  const selectedGames = [];
  for (const { game, item } of prepared) {
    const stored = await library.getGame(item.key);
    if (!active()) return null;
    if (stored && stored.signature !== await gameSignature(gamePayload(game))) throw new Error('A different game is already saved with this ID. The original is unchanged.');
    const record = stored ?? await library.saveGame(game);
    if (record.key !== item.key) throw new Error('The saved game does not match its provider key.');
    selectedGames.push({ ...item, signature: record.signature });
  }
  return { key: PREFIX + crypto.randomUUID(), format: FORMAT, provider, username, filter, fetchedAt: sample.fetchedAt ?? null,
    createdAt: new Date().toISOString(), selectedGames, status: 'queued' };
}

export async function readGame(library, item, username) {
  const saved = await library.getGame(item.key);
  if (!saved || saved.key !== item.key || saved.signature !== item.signature) return null;
  const game = gameFromSaved(saved);
  if (await gameSignature(gamePayload(game)) !== item.signature || player(game, item.color, username).result !== item.result) return null;
  return game;
}
