import { LocalEngine } from './engine.js';

const LOCK = 'linea-stockfish-job-owner';
const ROLES = { position: 'Live position analysis', review: 'Game review' };
export const MAX_WORKERS = 4;
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); promise.catch(() => {}); return { promise, resolve, reject }; };

// One owner at a time, in this tab and across tabs: live position analysis (one worker) or a
// game review (a pool of up to four). An owner keeps the browser lock until every search it
// started has acknowledged its stop, so the two never search at the same time.
export function createEngineCoordinator({ createEngine = () => new LocalEngine(), locks = globalThis.navigator?.locks } = {}) {
  // Slot 0 is shared by both roles and stays loaded. Slots 1-3 exist only during a review.
  const engines = [];
  let queue = Promise.resolve(), disposed = false, active = null;
  let state = { role: null, status: 'idle', message: '' };
  const listeners = new Set(), clients = new Set();
  const cancelled = () => new DOMException('Analysis ownership cancelled', 'AbortError');
  const emit = patch => { state = { ...state, ...patch }; for (const listener of listeners) listener(); };
  const discard = slot => { engines[slot]?.dispose(); delete engines[slot]; };
  async function engineAt(slot) {
    if (!engines[slot] || engines[slot].closed || engines[slot].fatal) { discard(slot); engines[slot] = createEngine(); }
    const engine = engines[slot];
    try { await engine.ready; } catch (error) { if (engines[slot] === engine) discard(slot); error.notLoaded = true; throw error; }
    return engine;
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    // `onPreempt` runs when the other role takes over; the client's searches are then stopped.
    createClient(role, { onPreempt } = {}) {
      if (!Object.hasOwn(ROLES, role)) throw new Error('Unknown engine owner.');
      let ticket = null;
      const requests = new Set();
      const release = () => { if (ticket?.cancelled && !requests.size) ticket.released.resolve(); };
      const acquire = () => {
        if (client.closed || disposed) return Promise.reject(cancelled());
        if (ticket && !ticket.cancelled) return ticket.ready.promise;
        if (ticket?.cancelled) return queue.then(() => acquire());
        for (const other of [...clients]) if (other.role !== role) other.yield();
        const next = { client, cancelled: false, ready: deferred(), released: deferred() }; ticket = next;
        queue = queue.catch(() => {}).then(async () => {
          if (disposed || client.closed || next.cancelled) throw cancelled();
          if (!locks?.request) throw new Error('Exclusive local analysis requires Web Locks support. Saved games and the legal board remain available; use a current supported browser.');
          emit({ role, status: 'waiting', message: 'Checking exclusive browser analysis ownership…' });
          await locks.request(LOCK, { mode: 'exclusive', ifAvailable: true }, async lock => {
            if (!lock) throw new Error('Another Linea tab is analyzing. Pause it there, then try again here.');
            if (disposed || client.closed || next.cancelled) throw cancelled();
            active = next;
            emit({ status: 'loading', message: 'Loading the shared local Stockfish engine…' });
            // A review loads each worker with its first search, so one slow or failed
            // worker does not hold up the others.
            if (role === 'position') await engineAt(0);
            if (next.cancelled || disposed) throw cancelled();
            emit({ status: 'running', message: ROLES[role] });
            next.ready.resolve();
            await next.released.promise;
          });
        }).catch(error => { next.ready.reject(error); }).finally(() => {
          if (role === 'review') for (let slot = 1; slot < MAX_WORKERS; slot++) discard(slot);
          if (ticket === next) ticket = null;
          if (active === next) { active = null; emit({ role: null, status: 'idle', message: '' }); }
        });
        return next.ready.promise;
      };
      const client = { closed: false, fatal: null, role,
        get ready() { return acquire().then(() => {}); },
        async analyze(options, slot = 0) {
          if (!Number.isInteger(slot) || slot < 0 || slot >= (role === 'review' ? MAX_WORKERS : 1)) throw new Error('Unknown engine slot.');
          if (client.closed || disposed || options.signal?.aborted) throw cancelled();
          await acquire();
          const owner = ticket;
          if (!owner || owner.cancelled || client.closed || options.signal?.aborted) throw cancelled();
          const controller = new AbortController(), stopped = deferred(); requests.add(controller);
          controller.signal.addEventListener('abort', () => stopped.reject(cancelled()), { once: true });
          // Stopping one live search gives up ownership. A review stops as a whole, through cancel().
          const abort = () => { controller.abort(); if (role === 'position') client.cancel(); };
          options.signal?.addEventListener('abort', abort, { once: true });
          if (options.signal?.aborted) abort();
          try {
            const native = await Promise.race([engineAt(slot), stopped.promise]);
            return await native.analyze({ ...options, signal: controller.signal });
          } finally { requests.delete(controller); options.signal?.removeEventListener('abort', abort); release(); }
        },
        yield() { if (ticket && !ticket.cancelled) { onPreempt?.(); client.cancel(); } },
        cancel() {
          if (ticket) { ticket.cancelled = true; ticket.ready.reject(cancelled()); }
          for (const controller of requests) controller.abort();
          release();
        },
        dispose() { client.closed = true; client.cancel(); clients.delete(client); },
      };
      clients.add(client); return client;
    },
    async pauseAll() {
      for (const client of clients) { client.cancel(); }
      await queue.catch(() => {});
    },
    dispose() { disposed = true; for (const client of clients) client.dispose(); for (let slot = 0; slot < MAX_WORKERS; slot++) discard(slot); listeners.clear(); },
  };
}
