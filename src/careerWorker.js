import { careerStats, getArchives, getMonthGames, normalizeUsername } from './chesscom.js';
import { summarize } from './career.js';
import { isArchiveMonth, openCareerCache, readCompleteReport, requestValue } from './careerCache.js';
import { activeArchiveCooldown, createArchiveRetry } from './careerRetry.js';

async function readMonth(db, key) {
  if (!db) return null;
  try { return await requestValue(db.transaction('months').objectStore('months').get(key)); }
  catch { return null; }
}

async function saveMonth(db, key, entry) {
  if (!db) return;
  try {
    const tx = db.transaction('months', 'readwrite');
    // Commit before reporting this checkpoint, so cancellation doesn't lose it.
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
      tx.objectStore('months').put(entry, key);
    });
  } catch { /* Storage is optional. */ }
}

async function run({ name, loaded = [], known = [], wantSaved = true, forceCurrent = false, retryAt: paused }) {
  const username = normalizeUsername(name);
  const db = await openCareerCache();
  try {
    const saved = wantSaved ? await readCompleteReport(db, username) : null;
    if (saved) self.postMessage({ saved });
    const cooldown = activeArchiveCooldown(paused);
    if (cooldown) {
      self.postMessage({ error: 'Live refresh is paused until the Chess.com cooldown ends.', retryAt: cooldown, finished: true });
      return;
    }

    const complete = new Set(loaded.filter(isArchiveMonth));
    let total = 0, reused = 0, skipped = 0, retryAt;
    const progress = fields => self.postMessage({ done: complete.size, total, reused, ...fields });
    const retry = createArchiveRetry(retrying => progress({ retrying }));
    const { archives } = await retry('the archive list', () => getArchives(username));
    const byMonth = new Map(archives.map(archive => [archive.month, archive]));
    const expected = [...new Set([...byMonth.keys(), ...complete, ...known, ...(saved?.loaded || [])].filter(isArchiveMonth))].sort().reverse();
    total = expected.length;
    const queue = [...byMonth.values()].filter(archive => !complete.has(archive.month));
    // An incomplete archive index must not quietly shrink an earlier report.
    const missing = expected.filter(month => !byMonth.has(month) && !complete.has(month))
      .map(month => ({ month, reason: 'Chess.com did not list this previously known month in its archive index.' }));
    const current = new Date().toISOString().slice(0, 7);
    const seen = new Set();
    progress({});
    for (let i = 0; i < queue.length; i++) {
      const archive = queue[i];
      const key = `v4/${username}/${archive.month}`;
      let entry = await readMonth(db, key);
      const ttl = archive.month === current ? 120000 : 7 * 86400000;
      const valid = entry && Date.now() - entry.time < ttl && Array.isArray(entry.rows) &&
        entry.rows.every(row => row?.url?.startsWith('https://www.chess.com/game/'));
      if (valid && !(forceCurrent && archive.month === current)) reused++;
      else {
        try {
          const games = await retry(archive.month, () => getMonthGames(archive, undefined, true));
          entry = { rows: [], time: Date.now(), skipped: 0 };
          for (const game of games) {
            let row;
            try { row = summarize(game, username); } catch { /* Skip malformed records. */ }
            if (row) entry.rows.push(row); else entry.skipped++;
          }
          await saveMonth(db, key, entry);
        } catch (error) {
          missing.push({ month: archive.month, reason: error.message });
          entry = null;
          if (error.retryAt || error.status === 401 || error.status === 403) {
            retryAt = error.retryAt;
            const reason = retryAt ? 'Not requested before the Chess.com cooldown.' : 'Not requested after Chess.com refused access.';
            missing.push(...queue.slice(i + 1).map(({ month }) => ({ month, reason })));
            break;
          }
        }
      }
      const rows = [];
      if (entry) {
        skipped += entry.skipped || 0;
        for (const row of entry.rows) {
          if (seen.has(row.url)) continue;
          seen.add(row.url);
          rows.push(row);
        }
        complete.add(archive.month);
      }
      progress({ rows });
    }

    let stats = null;
    if (!missing.length) {
      try { stats = await careerStats(username); }
      catch (error) { retryAt = error.retryAt; }
    }
    progress({ stats, finished: true, missing, skipped, retryAt, loaded: [...complete], expected });
  } finally { db?.close(); }
}

self.onmessage = event => run(event.data).catch(error =>
  self.postMessage({ error: error.message, retryAt: error.retryAt, finished: true }));
