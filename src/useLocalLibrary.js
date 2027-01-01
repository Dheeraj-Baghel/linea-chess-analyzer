import { useEffect, useRef, useState } from 'react';
import { createLibrary, gameFromSaved } from './library.js';
import { readWorkspaceRoute, workspaceUrl, writeWorkspaceRoute } from './workspaceRoute.js';

// Persistence is owned above panel presentations. It never uploads data and a
// failed save must not replace a completed in-memory result with an empty object.
export function useLocalLibrary({ game, draft, onOpen, onRoute, onLibrary }) {
  const [library] = useState(() => createLibrary());
  const [state, setState] = useState({ games: [], currentKey: null, currentGameId: null, status: 'loading', error: '', notice: '' });
  const latest = useRef(null), active = useRef(null), opening = useRef(0), deleted = useRef(new Set());
  const deletedSessions = useRef(new Set());
  const returnPath = useRef(null);
  latest.current = { game, draft, onOpen, onRoute, onLibrary };
  const fail = error => setState(previous => ({ ...previous, status: 'error', error: error.message || 'Local save failed. Your current work remains in memory.' }));
  const refresh = async () => {
    try { const games = await library.listGames(); setState(previous => ({ ...previous, games, status: previous.error ? 'error' : 'saved' })); }
    catch (error) { fail(error); }
  };
  const openSaved = async (key, route = null) => {
    const epoch = ++opening.current;
    try {
      const record = await library.getGame(key);
      if (epoch !== opening.current) return;
      if (!record) {
        if (route) { returnPath.current = '/'; latest.current.onRoute({ kind: 'unavailable' }); return; }
        throw new Error('That game is no longer saved. Choose another recent game.');
      }
      const [savedDraft, archivedReview] = await Promise.all([
        library.read('drafts', key), library.hasArchivedReview(key).catch(() => false),
      ]);
      if (epoch !== opening.current) return;
      const value = savedDraft?.signature === record.signature ? savedDraft.value : {};
      const next = { ...gameFromSaved(record), archivedReview };
      deleted.current.delete(key);
      const wholeGame = route?.ply == null && next.moves.length > 0;
      const ply = route?.ply ?? (wholeGame ? next.moves.length : value.ply ?? 0);
      if (route?.reportKey) {
        // A report can be for the opposite side of a game saved before.
        next.source = { ...next.source, color: route.color, returnReportId: route.reportKey };
        latest.current.onOpen(next, { ...value, ply, variation: null, flipped: route.color === 'b', guided: !wholeGame && ply > 0 });
      } else latest.current.onOpen(next, { ...value, ply, wholeGame, variation: wholeGame || ply === value.ply ? value.variation : null });
      writeWorkspaceRoute(workspaceUrl(key, ply), { replace: Boolean(route && !route.reportKey) });
    } catch (error) {
      if (epoch !== opening.current) return;
      if (route) { returnPath.current = '/'; latest.current.onRoute({ kind: 'unavailable', message: error.message }); }
      else fail(error);
    }
  };
  const actions = useRef(null);
  actions.current = { refresh, openSaved, fail };

  useEffect(() => {
    let alive = true;
    const unsubscribe = library.subscribe(event => {
      if (!alive) return;
      if (event.error) actions.current.fail(new Error(event.error));
      if (event.kind === 'games') actions.current.refresh();
    });
    // `initial` is the first route after the library opens. A dialog the player
    // opened while it was opening (a quick tap on a slow phone) must stay open.
    const route = async initial => {
      const first = { initial: initial === true };
      opening.current++;
      const next = readWorkspaceRoute();
      if (['library', 'missing'].includes(next.kind)) { returnPath.current = '/'; latest.current.onRoute({ kind: 'root' }); latest.current.onLibrary(); return; }
      if (['root', 'practice', 'sample', 'games', 'player-report'].includes(next.kind)) { latest.current.onRoute(next, first); return; }
      if (next.kind === 'saved') {
        await actions.current.openSaved(next.key, next);
      }
    };
    library.ready().then(async () => {
      if (!alive) return;
      await actions.current.refresh();
      if (alive) await route(true);
    }).catch(error => {
      if (!alive) return;
      if (readWorkspaceRoute().kind === 'saved') { returnPath.current = '/'; latest.current.onRoute({ kind: 'unavailable', message: error.message }); }
      else actions.current.fail(error);
    });
    window.addEventListener('popstate', route);
    return () => { alive = false; unsubscribe(); window.removeEventListener('popstate', route); library.close(); };
  }, [library]);


  useEffect(() => {
    const epoch = ++opening.current;
    const startingPath = window.location.pathname;
    active.current = null;
    if (game.isSample || game.source?.practice || deleted.current.has(game.localKey)) return;
    let obsolete = false;
    setState(previous => ({ ...previous, status: 'saving', error: '', notice: '' }));
    library.saveGame(game).then(async record => {
      if (obsolete || epoch !== opening.current) return;
      deleted.current.delete(record.key);
      active.current = record;
      if (window.location.pathname === startingPath) writeWorkspaceRoute(workspaceUrl(record.key, latest.current.draft.ply), { replace: Boolean(game.localKey) });
      setState(previous => ({ ...previous, currentKey: record.key, currentGameId: game.id, status: 'saved' }));
      if (!game.localKey) {
        // Reimporting the original PGN must not replace a saved branch or marks.
        const previous = await library.read('drafts', record.key);
        if (obsolete || epoch !== opening.current) return;
        if (previous?.signature === record.signature) {
          latest.current.onOpen({ ...game, localKey: record.key }, { ...previous.value, wholeGame: true });
        } else await library.saveDraft(record.key, record.signature, latest.current.draft);
      }
    }).catch(error => {
      if (obsolete) return;
      actions.current.fail(error);
    });
    return () => { obsolete = true; };
  }, [game, library]);

  useEffect(() => {
    const current = active.current;
    if (!current || deleted.current.has(current.key)) return;
    // Only user edits write a draft; opening saved data does not migrate it.
    library.saveDraft(current.key, current.signature, draft).catch(error => actions.current.fail(error));
    const route = readWorkspaceRoute();
    if (route.kind === 'saved' && route.key === current.key) writeWorkspaceRoute(workspaceUrl(current.key, draft.ply), { replace: true });
  }, [draft, library]);

  return { ...state, library,
    openSaved,
    show() { returnPath.current = window.location.pathname + window.location.search; writeWorkspaceRoute('/library'); onLibrary(); refresh(); },
    close() { const current = active.current; writeWorkspaceRoute(returnPath.current || (current ? workspaceUrl(current.key, draft.ply) : '/'), { replace: true }); },
    async remove(key) {
      opening.current++; deleted.current.add(key);
      if (active.current?.key === key) { deletedSessions.current.add(game.id); active.current = null; setState(previous => ({ ...previous, currentKey: null, notice: 'Local copy deleted. This open board remains in memory; new background writes are disabled.' })); }
      try { await library.deleteGame(key); await refresh(); } catch (error) { fail(error); throw error; }
    },
    async clear() {
      opening.current++; deletedSessions.current.add(game.id); for (const row of state.games) deleted.current.add(row.key); active.current = null;
      try { await library.clear(); setState(previous => ({ ...previous, games: [], currentKey: null, notice: 'Linea library cleared. Display preferences and the open in-memory board are unchanged.' })); } catch (error) { fail(error); throw error; }
    },
    async retry() {
      try {
        await library.retry();
        if (!game.isSample && !game.source?.practice && !deletedSessions.current.has(game.id)) {
          const record = await library.saveGame(game); active.current = record;
          await library.saveDraft(record.key, record.signature, draft);
          setState(previous => ({ ...previous, currentKey: record.key, currentGameId: game.id, status: 'saved', error: '' }));
        } else setState(previous => ({ ...previous, status: 'saved', error: '' }));
        await refresh();
      } catch (error) { fail(error); }
    },
  };
}
