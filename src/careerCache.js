const reportKey = name => `complete/v1/${name}`;
const recentKey = 'complete/v1:recent';
const maxReports = 3;

export const isArchiveMonth = month => typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
export const isCompleteReport = report => report?.total > 0 && report.done === report.total;

export function requestValue(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function openCareerCache() {
  return new Promise(resolve => {
    let open;
    try { open = indexedDB.open('linea-career', 1); }
    catch { resolve(null); return; }
    let blocked = false;
    open.onblocked = () => { blocked = true; resolve(null); };
    open.onerror = () => resolve(null);
    open.onupgradeneeded = () => open.result.createObjectStore('months');
    open.onsuccess = () => {
      const db = open.result;
      db.onversionchange = () => db.close();
      if (blocked) db.close(); else resolve(db);
    };
  });
}

export async function readCompleteReport(db, username) {
  if (!db) return null;
  try {
    const value = await requestValue(db.transaction('months').objectStore('months').get(reportKey(username)));
    if (value?.username === username && Number.isFinite(value.savedAt) && value.savedAt > 0 &&
        isCompleteReport(value) && Array.isArray(value.loaded) && new Set(value.loaded).size === value.total &&
        value.loaded.every(isArchiveMonth) && Array.isArray(value.rows) && value.rows.length &&
        value.rows.every(row => /^https:\/\/www\.chess\.com\/game\/(live|daily)\/\d+$/.test(row?.url))) return value;
  } catch { /* Storage is optional. */ }
  return null;
}

// A complete report is separate from the monthly checkpoints: a later partial
// refresh may update a month, but must not change the report we can restore.
export async function saveCompleteReport(username, report) {
  if (!isCompleteReport(report) || !report.rows.length || !report.savedAt) return;
  const db = await openCareerCache();
  if (!db) return;
  try {
    const { rows, stats, loaded, skipped, done, total, savedAt } = report;
    const snapshot = { username, rows, stats, loaded, skipped, done, total, savedAt, expected: loaded };
    const tx = db.transaction('months', 'readwrite');
    const store = tx.objectStore('months');
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
      const recent = store.get(recentKey);
      recent.onsuccess = () => {
        const names = Array.isArray(recent.result) ? recent.result.filter(name => typeof name === 'string' && /^[a-z0-9_-]{2,30}$/.test(name)) : [];
        const next = [...new Set([username, ...names])];
        store.put(snapshot, reportKey(username));
        store.put(next.slice(0, maxReports), recentKey);
        for (const name of next.slice(maxReports)) store.delete(reportKey(name));
      };
    });
  } catch { /* The verified report is still usable in memory. */ }
  finally { db.close(); }
}