import { getArchives, getMonthGames, careerStats } from './chesscom.js';
import { summarize } from './career.js';

function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function run({ name, loaded = [] }) {
  const { archives, username } = await getArchives(name);
  let db;
  try {
    const open = indexedDB.open('linea-career', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('months');
    db = await request(open);
  } catch {
    /* Storage may be disabled. */
  }
  const complete = new Set(loaded);
  let retryAt;
  const seen = new Set(),
    missing = [];
  let done = loaded.length,
    skipped = 0,
    reused = 0,
    pending = [];
  const current = new Date().toISOString().slice(0, 7);
  const remaining = archives.filter(a => !complete.has(a.month));
  const total = done + remaining.length;
  for (const archive of remaining) {
    const key = 'v4/' + username + '/' + archive.month;
    let entry;
    try {
      if (db) entry = await request(db.transaction('months').objectStore('months').get(key));
    } catch {
      db = null;
    }
    const ttl = archive.month === current ? 120000 : 7 * 86400000;
    if (
      entry &&
      Date.now() - entry.time < ttl &&
      Array.isArray(entry.rows) &&
      entry.rows.every((r) => r?.url?.startsWith('https://www.chess.com/game/'))
    ) {
      reused++;
    } else {
      try {
        const games = await getMonthGames(archive, undefined, true);
        entry = { rows: [], time: Date.now(), skipped: 0 };
        for (const game of games) {
          let row;
          try {
            row = summarize(game, username);
          } catch {
            /* Skip malformed records. */
          }
          if (row) entry.rows.push(row);
          else entry.skipped++;
        }
        try {
          // Wait for the commit before the UI can terminate this worker.
          if (db)
            await new Promise((resolve, reject) => {
              const tx = db.transaction('months', 'readwrite');
              tx.oncomplete = resolve;
              tx.onabort = () => reject(tx.error);
              tx.objectStore('months').put(entry, key);
            });
        } catch {
          db = null;
        }
      } catch (error) {
        missing.push({ month: archive.month, reason: error.message });
        entry = null;
        if (error.retryAt) {
          retryAt = error.retryAt;
          break;
        }
      }
    }
    skipped += entry?.skipped || 0;
    for (const row of entry?.rows || []) {
      if (!seen.has(row.url)) {
        seen.add(row.url);
        pending.push(row);
      }
    }
    if (entry) { done++; complete.add(archive.month); }
    self.postMessage({ done, total, reused, skipped, rows: pending });
    pending = [];
  }
  db?.close();
  const stats = missing.length ? null : await careerStats(username).catch(() => null);
  self.postMessage({ stats, finished: true, done, total, missing, skipped, reused, retryAt, loaded: [...complete] });
}
self.onmessage = (e) =>
  run(e.data).catch((error) => self.postMessage({ error: error.message, retryAt: error.retryAt, finished: true }));
