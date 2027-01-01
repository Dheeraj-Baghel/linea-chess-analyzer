// Only completed, public standard games are imported. No Chess.com login or cookies.
// PubAPI has no documented numeric-game endpoint: resolve links through public page
// metadata, then find the exact ID in official monthly archives. If metadata is
// unavailable, let the user supply either player's username instead of guessing.
const API = 'https://api.chess.com';
const cache = new Map();
let requests = Promise.resolve(), cooldownUntil = 0;
const cancelled = () => new DOMException('Import cancelled', 'AbortError');

function readRetryTime(header, now) {
  if (/^\d+$/.test(header || '')) {
    const time = now + Number(header) * 1000;
    return Number.isSafeInteger(time) ? time : 0;
  }
  const time = Date.parse(header || '');
  return Number.isFinite(time) && time > now ? time : 0;
}

export function parseChessComUrl(value) {
  let url;
  try { url = new URL(value.trim()); } catch { throw new Error('Paste a full Chess.com game link, including https://.'); }
  if (url.protocol !== 'https:' || !['chess.com', 'www.chess.com'].includes(url.hostname) || url.username || url.password || url.port) throw new Error('Use an https://www.chess.com game link.');
  const match = url.pathname.match(/^\/(?:analysis\/)?game\/(live|daily)\/(\d{1,20})(?:\/(?:analysis|review))?\/?$/) || url.pathname.match(/^\/(live|daily)\/game\/(\d{1,20})\/?$/);
  if (!match) throw new Error('Use a completed game link such as https://www.chess.com/game/live/123456789. Analysis-board links without a game ID cannot be imported.');
  return { type: match[1], id: match[2], url: `https://www.chess.com/game/${match[1]}/${match[2]}` };
}

export function normalizeUsername(value) {
  const username = value.trim().replace(/^@/, '');
  if (!/^[a-zA-Z0-9_-]{2,30}$/.test(username)) throw new Error('Enter a Chess.com username using 2–30 letters, numbers, hyphens or underscores.');
  return username.toLowerCase();
}

async function publicJson(path, signal, career = false) {
  const maxBytes = career ? 32000000 : 4000000;
  if (signal?.aborted) throw cancelled();
  const stored = cache.get(path);
  if (stored && Date.now() - stored.time < 120000) return stored.data;
  // Serialize requests, including across searches. Never flood the Published Data API.
  const task = requests.catch(() => {}).then(async () => {
    if (signal?.aborted) throw cancelled();
    if (Date.now() < cooldownUntil) throw Object.assign(new Error(`Chess.com is rate limiting requests. Wait ${Math.ceil((cooldownUntil - Date.now()) / 1000)} seconds, then continue.`), { retryAt: cooldownUntil });
    const controller = new AbortController();
    const abort = () => controller.abort(); signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const options = { signal: controller.signal, credentials: 'omit', headers: { Accept: 'application/json' } };
        let response;
        try {
          response = await fetch(`${API}${path}`, options);
        } catch (error) {
          if (!import.meta.env.PROD || controller.signal.aborted || !(error instanceof TypeError)) throw error;
          response = await fetch(`/api/public-games?provider=chesscom&path=${encodeURIComponent(path)}`, options);
        }
      if (response.status === 404) throw Object.assign(new Error('That public player or archive was not found. Check the username or month.'), { status: 404 });
      if (response.status === 429) {
        const now = Date.now();
        cooldownUntil = Math.max(now + 60000, readRetryTime(response.headers.get('retry-after'), now));
        throw Object.assign(new Error(`Chess.com is rate limiting requests. Wait at least ${Math.ceil((cooldownUntil - now) / 1000)} seconds, then continue.`), { status: 429, retryAt: cooldownUntil });
      }
      if (!response.ok) {
        const now = Date.now();
        const retryAt = response.status === 503 ? readRetryTime(response.headers.get('retry-after'), now) : 0;
        if (retryAt > now) cooldownUntil = retryAt;
        throw Object.assign(new Error(`Chess.com could not return this archive (HTTP ${response.status}). Try again or import its PGN.`), { status: response.status, retryAt: retryAt > now ? retryAt : undefined });
      }
      if (Number(response.headers.get('content-length')) > maxBytes) throw new Error(career ? 'Archive exceeds 32 MB.' : 'Chess.com archive exceeds the 4 MB response limit. Import a single PGN instead.');
      const reader = response.body?.getReader();
      let text = '';
      if (reader) {
        let bytes = 0; const decoder = new TextDecoder();
        try { for (;;) { const next = await reader.read(); if (next.done) break; bytes += next.value.byteLength; if (bytes > maxBytes) throw new Error(career ? 'Archive exceeds 32 MB.' : 'Chess.com archive exceeds the 4 MB response limit. Import a single PGN instead.'); text += decoder.decode(next.value, { stream: true }); } text += decoder.decode(); }
        catch (error) { await reader.cancel().catch(() => {}); throw error; }
        finally { reader.releaseLock(); }
      } else text = await response.text();
      if (new TextEncoder().encode(text).length > maxBytes) throw new Error('Chess.com archive exceeds the response limit.');
      let data; try { data = JSON.parse(text); } catch { throw new Error('Chess.com returned malformed or truncated JSON. Existing games were not replaced.'); }
      if (career) return data;
      if (cache.size > 36) cache.delete(cache.keys().next().value);
      cache.set(path, { data, time: Date.now() });
      return data;
    } catch (reason) {
      if (signal?.aborted) throw cancelled();
      if (reason.name === 'AbortError') throw Object.assign(new Error('Chess.com took too long to respond. Try again or import the PGN.'), { code: 'timeout' });
      if (reason instanceof TypeError) throw Object.assign(new Error('Could not reach Chess.com. Check your connection or import a downloaded PGN.'), { code: 'network' });
      throw reason;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
  });
  requests = task; return task;
}

export async function getArchives(username, signal) {
  const name = normalizeUsername(username);
  const data = await publicJson(`/pub/player/${name}/games/archives`, signal);
  if (!Array.isArray(data?.archives)) throw new Error('Chess.com returned an unreadable archive list.');
  const archives = data.archives.flatMap(value => {
    try {
      const url = new URL(value);
      const match = url.pathname.match(/^\/pub\/player\/([^/]+)\/games\/(\d{4})\/(\d{2})$/);
      return url.origin === API && match && match[1].toLowerCase() === name && Number(match[3]) >= 1 && Number(match[3]) <= 12 ? [{ month: `${match[2]}-${match[3]}`, path: url.pathname }] : [];
    } catch { return []; }
  }).sort((a, b) => b.month.localeCompare(a.month));
  if (!archives.length) throw new Error('No completed public games are available for this player.');
  return { username: name, archives };
}

export async function getMonthGames(archive, signal, career = false) {
  if (!/^\/pub\/player\/[a-zA-Z0-9_-]+\/games\/\d{4}\/(0[1-9]|1[0-2])$/.test(archive.path)) throw new Error('Invalid archive month.');
  const data = await publicJson(archive.path, signal, career);
  if (!Array.isArray(data?.games)) throw new Error('Chess.com returned an unreadable game archive.');
  return data.games.filter(game => (career || game.rules === 'chess') && typeof game.pgn === 'string' && game.pgn.trim()).sort((a, b) => (b.end_time || 0) - (a.end_time || 0));
}

function matchesGame(game, target) {
  try { const source = parseChessComUrl(game.url); return source.id === target.id && source.type === target.type; } catch { return false; }
}

async function resolveMetadata(target, signal) {
  try {
    const response = await fetch(`/api/chesscom/resolve?url=${encodeURIComponent(target.url)}`, { signal, credentials: 'omit', headers: { Accept: 'application/json' } });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null;
    return await response.json();
  } catch (reason) { if (signal?.aborted) throw cancelled(); return null; }
}

export async function findGameByUrl({ url, username, month, signal, onProgress }) {
  const target = parseChessComUrl(url);
  onProgress?.('Reading the public game link…');
  const supplied = username?.trim();
  const hint = new URL(url.trim()).searchParams.get('username');
  const linkedPlayer = !supplied && /^[a-zA-Z0-9_-]{2,30}$/.test(hint || '') ? normalizeUsername(hint) : null;
  // Shared links often identify a player. Verify the exact game in their latest
  // archive before relying on optional page metadata for older games.
  let checkedPath;
  if (linkedPlayer && !month) {
    let account;
    try { account = await getArchives(linkedPlayer, signal); }
    catch (error) {
      if (error.status !== 404 && !error.message.startsWith('No completed public games')) throw error;
    }
    if (account) {
      const latest = account.archives[0];
      const games = await getMonthGames(latest, signal);
      const match = games.find(game => matchesGame(game, target));
      if (match) return { ...match, importUsername: account.username };
      checkedPath = latest.path;
    }
  }
  const meta = supplied ? null : await resolveMetadata(target, signal);
  const candidates = [...new Set([supplied, linkedPlayer, ...(Array.isArray(meta?.usernames) ? meta.usernames : [])].filter(value => typeof value === 'string' && value.trim()))].slice(0, 3);
  const preferred = month || meta?.month;
  let foundAccount = false, remaining = checkedPath ? 17 : 18;
  // Keep a typo from triggering an unbounded account-history crawl. Older games
  // remain reachable by selecting the known month or a username archive. Reserve
  // search budget for all public-page candidates: an unrelated member link must
  // not prevent the actual players from being checked.
  for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex++) {
    const candidate = candidates[candidateIndex];
    let account;
    try { account = await getArchives(candidate, signal); }
    catch (reason) {
      if (signal?.aborted || reason.name === 'AbortError') throw cancelled();
      if (supplied || /rate limiting|Could not reach|HTTP 5|too long/.test(reason.message)) throw reason;
      continue;
    }
    foundAccount = true;
    const ordered = account.archives.filter(archive => archive.path !== checkedPath).sort((a, b) => (a.month === b.month ? 0 : preferred && a.month === preferred ? -1 : preferred && b.month === preferred ? 1 : b.month.localeCompare(a.month)));
    const allocation = Math.ceil(remaining / (candidates.length - candidateIndex));
    const limit = month ? ordered.filter(archive => archive.month === month) : ordered.slice(0, allocation);
    if (!limit.length && supplied) throw new Error('This player has no public archive for the selected month. Choose a different month.');
    for (const archive of limit) {
      if (signal?.aborted) throw cancelled();
      onProgress?.(`Looking in ${account.username} · ${archive.month} (${19 - remaining}/18 max)…`);
      const games = await getMonthGames(archive, signal);
      remaining--;
      const match = games.find(game => matchesGame(game, target));
      if (match) return { ...match, importUsername: account.username };
    }
  }
  if (!foundAccount) throw new Error('Chess.com did not expose the players on this link. Try searching by player name or importing the PGN.');
  throw new Error('This game was not found in the searched public archives. Try searching by player name or importing the PGN. Ongoing, private and variant games are not available.');
}

export function careerStats(name) {
  return publicJson('/pub/player/'+normalizeUsername(name)+'/stats', undefined, true);
}

export async function getPublicAvatar(name, signal) {
  const profile = await publicJson('/pub/player/' + normalizeUsername(name), signal);
  if (typeof profile?.avatar !== 'string') return null;
  try {
    const url = new URL(profile.avatar);
    return url.protocol === 'https:' && url.origin === 'https://images.chesscomfiles.com' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
