import { parseGame, gameFromFen } from './chess.js';
import { REVIEW_FORMAT, reviewKey } from './review/engine/record.js';
import { THREAT_FORMAT, threatKey } from './review/engine/threats.js';
import { DEEP_FORMAT, deepKey, joinDeepRecords } from './review/deep/record.js';
import { SPECIAL_FORMAT, joinSpecialRecords, specialKey } from './review/special/record.js';
// Browser/device-local data only. Never clear the origin or another app's stores.
export const LIBRARY_DATABASE = 'linea-library';
export const LIBRARY_SCHEMA = 1;
const STORES = ['games', 'reviews', 'drafts', 'accounts', 'batches', 'reports', 'meta'];
export function gamePayload(game) {
  // Deliberately excludes the session id: reimporting the same original game
  // has the same content signature but a new session identity/generation.
  return JSON.stringify({ initialFen: game.initialFen, pgn: game.rawPgn, moves: game.moves.map(move => [move.uci, move.color]) });
}
export async function gameSignature(payload) {
  if (!globalThis.crypto?.subtle) throw new Error('This browser cannot create the game fingerprint. Use a secure localhost/browser context.');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
}

export function gameFromSaved(record) {
  const parsed = record.kind === 'position' ? gameFromFen(record.initialFen) : parseGame(record.originalPgn);
  return { ...parsed, source: record.source, isSample: Boolean(record.isSample), localKey: record.key, contentSignature: record.signature };
}

// Native transaction events, not request success, establish a completed write.
// There are no unrelated awaits inside an active IndexedDB transaction.
export function createLibrary({ indexedDB = globalThis.indexedDB, name = LIBRARY_DATABASE, schemaVersion = LIBRARY_SCHEMA, now = () => new Date().toISOString() } = {}) {
  let connection = null, opening = null, closed = false, failure = '';
  const listeners = new Set();
  const announce = (kind, error = '') => { failure = error; for (const listener of listeners) listener({ kind, error }); };
  const open = () => {
    if (closed) return Promise.reject(new Error('Local library is closed.'));
    if (connection) return Promise.resolve(connection);
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      if (!indexedDB) { reject(new Error('Local saving is unavailable in this browser. Your current work stays in memory.')); return; }
      let request, settled = false;
      const fail = error => { if (!settled) { settled = true; reject(error); } };
      try { request = indexedDB.open(name, schemaVersion); } catch (error) { fail(error); return; }
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const store of STORES) if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'key' });
      };
      request.onblocked = () => fail(new Error('Local library upgrade is blocked by another Linea tab. Close it and retry.'));
      request.onerror = () => fail(request.error || new Error('Cannot open the local library.'));
      request.onsuccess = () => {
        if (settled || closed) { request.result.close(); return; }
        settled = true; connection = request.result;
        connection.onversionchange = () => { connection.close(); connection = null; opening = null; announce('error', 'The local library changed in another tab. Retry saving after that update.'); };
        resolve(connection);
      };
    }).catch(error => { opening = null; announce('error', error.message); throw error; });
    return opening;
  };
  const transaction = async (stores, mode, action) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      let tx, result, failed = false;
      const fail = error => { if (!failed) { failed = true; announce('error', error?.message || 'Local save failed. Current work is still in memory.'); reject(error || new Error('Local transaction failed.')); } };
      try {
        tx = db.transaction(stores, mode);
        tx.oncomplete = () => { if (!failed) resolve(typeof result === 'function' ? result() : result); };
        tx.onabort = () => fail(tx.error || new Error('Local save was aborted. Storage may be full; export your current work.'));
        tx.onerror = () => {}; // Abort is the final transaction outcome.
        const guard = callback => (...args) => { try { callback(...args); } catch (error) { fail(error); try { tx.abort(); } catch { /* Already inactive. */ } } };
        result = action(tx, guard);
      } catch (error) { try { tx?.abort(); } catch { /* Already inactive. */ } fail(error); }
    });
  };
  const read = (store, key) => transaction([store], 'readonly', tx => { const request = tx.objectStore(store).get(key); return () => request.result ?? null; });
  const all = store => transaction([store], 'readonly', tx => { const request = tx.objectStore(store).getAll(); return () => request.result; });
  const put = async (store, value) => { await transaction([store], 'readwrite', tx => tx.objectStore(store).put(value)); announce(store); return value; };
  // Game reviews, their deep checks, special searches and threat searches. Only records of the named format are read, replaced or
  // removed here. Those of the removed review system share the store and are left alone.
  const readOwn = async (key, format) => { const saved = await read('reviews', key); return saved?.format === format ? saved : null; };
  // Saves only for a game that is still in the library.
  const saveOwn = async (row, format, replacesComplete, join = (_, next) => next) => {
    let saved = false;
    await transaction(['games', 'reviews'], 'readwrite', (tx, guard) => {
      const game = tx.objectStore('games').get(row.gameKey), reviews = tx.objectStore('reviews'), previous = reviews.get(row.key);
      previous.onsuccess = guard(() => {
        if (row.format !== format || game.result?.signature !== row.signature) return;
        if (previous.result && (previous.result.format !== format || previous.result.status === 'complete' && !replacesComplete)) return;
        reviews.put(join(previous.result, row)); saved = true;
      });
    });
    return saved;
  };
  const removeUnfinished = async (key, format) => {
    await transaction(['reviews'], 'readwrite', (tx, guard) => {
      const reviews = tx.objectStore('reviews'), previous = reviews.get(key);
      previous.onsuccess = guard(() => { if (previous.result?.format === format && previous.result.status !== 'complete') reviews.delete(key); });
    });
  };
  return {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    getError: () => failure,
    ready: open,
    retry() { opening = null; return open(); },
    read, all, put,
    async saveGame(game) {
      const signature = await gameSignature(gamePayload(game));
      const source = game.source;
      const providerKey = source?.provider && source?.id ? `${source.provider}:${source.provider === 'chess.com' ? source.url?.includes('/daily/') ? 'daily:' : 'live:' : ''}${source.id}` : null;
      const key = game.localKey || providerKey || `local:${signature}`;
      const record = { key, signature, kind: game.moves.length ? 'game' : 'position', originalPgn: game.rawPgn, initialFen: game.initialFen, source, isSample: game.isSample, players: { w: game.headers.White || 'White', b: game.headers.Black || 'Black' }, result: game.headers.Result || '*', plies: game.moves.length, importedAt: now(), lastOpenedAt: now() };
      await transaction(['games'], 'readwrite', (tx, guard) => {
        const store = tx.objectStore('games'), previous = store.get(key);
        previous.onsuccess = guard(() => {
          const saved = previous.result;
          if (saved && saved.signature !== signature) throw new Error('This game ID already has a different saved game. The original is unchanged.');
          store.put(saved ? { ...saved, lastOpenedAt: record.lastOpenedAt } : record);
        });
      });
      announce('games'); return record;
    },
    getGame: key => read('games', key),
    // The hosted review used `${gameKey}\n${identity}`. Read a key only, not
    // all the archived games or scores. The original stays downloadable.
    hasArchivedReview(key) {
      return transaction(['reviews'], 'readonly', tx => {
        const prefix = `${key}\n`;
        const request = tx.objectStore('reviews').getAllKeys(IDBKeyRange.bound(prefix, `${prefix}\uffff`), 1);
        return () => request.result.length > 0;
      });
    },
    async listGames() { return (await all('games')).sort((a, b) => b.lastOpenedAt.localeCompare(a.lastOpenedAt)); },
    readReview: target => readOwn(reviewKey(target), REVIEW_FORMAT),
    // A finished review is never replaced, for example from another tab.
    saveReview: review => saveOwn(review, REVIEW_FORMAT, false),
    removeUnfinishedReview: target => removeUnfinished(reviewKey(target), REVIEW_FORMAT),
    // The threat searches of a review, in their own record. A finished one gives way only to
    // another finished one, which is how a damaged record is repaired.
    readThreats: target => readOwn(threatKey(target), THREAT_FORMAT),
    saveThreats: threats => saveOwn(threats, THREAT_FORMAT, threats.status === 'complete'),
    removeUnfinishedThreats: target => removeUnfinished(threatKey(target), THREAT_FORMAT),
    // The deep check of a review. A write adds to what is saved, also from another tab.
    readDeep: target => readOwn(deepKey(target), DEEP_FORMAT),
    saveDeep: deep => saveOwn(deep, DEEP_FORMAT, true, joinDeepRecords),
    // The searches for Great and Brilliant, joined in the same way.
    readSpecial: target => readOwn(specialKey(target), SPECIAL_FORMAT),
    saveSpecial: special => saveOwn(special, SPECIAL_FORMAT, true, joinSpecialRecords),
    async saveDraft(key, signature, draft) {
      let saved = false;
      await transaction(['games', 'drafts', 'meta'], 'readwrite', (tx, guard) => {
        const game = tx.objectStore('games').get(key);
        game.onsuccess = guard(() => {
          if (game.result?.signature !== signature) return;
          // Preserve fields from previous versions for a non-destructive rollback.
          const drafts = tx.objectStore('drafts'), previous = drafts.get(key);
          previous.onsuccess = guard(() => {
            const prior = previous.result?.signature === signature ? previous.result.value : {};
            drafts.put({ key, signature, value: { ...prior, ...draft }, updatedAt: now() });
          });
          tx.objectStore('meta').put({ key: 'last-workspace', gameKey: key }); saved = true;
        });
      });
      return saved;
    },
    async deleteGame(key) {
      await transaction(['games', 'reviews', 'drafts', 'batches', 'reports', 'meta'], 'readwrite', (tx, guard) => {
        tx.objectStore('games').delete(key); tx.objectStore('drafts').delete(key);
        for (const name of ['reviews', 'batches', 'reports']) {
          const request = tx.objectStore(name).openCursor();
          request.onsuccess = guard(() => { const cursor = request.result; if (!cursor) return;
            const row = cursor.value;
            if (row.gameKey === key || row.gameKeys?.includes(key) || row.selectedGames?.some(game => game.key === key)) cursor.delete();
            cursor.continue();
          });
        }
        const last = tx.objectStore('meta').get('last-workspace'); last.onsuccess = guard(() => { if (last.result?.gameKey === key) tx.objectStore('meta').delete('last-workspace'); });
      });
      announce('games');
    },
    async clear() {
      // Keep database/schema; no origin-wide clear and no implicit preference reset.
      await transaction(STORES, 'readwrite', tx => { for (const name of STORES) tx.objectStore(name).clear(); });
      announce('games');
    },
    close() { closed = true; connection?.close(); connection = null; listeners.clear(); },
  };
}
