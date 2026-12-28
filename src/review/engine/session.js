import { gamePayload, gameSignature } from '../../library.js';
import { engineResult, reviewPositions } from './positions.js';
import { readRecord, savedPosition, toRecord } from './record.js';
import { REVIEW_SETTINGS } from './settings.js';
import { readThreatRecord, savedThreat, THREAT_SETTINGS, threatPlan, toThreatRecord } from './threats.js';
import { deepResult, readDeepRecord, toDeepRecord } from '../deep/record.js';
import { DEEP_SETTINGS, deepReview } from '../deep/rules.js';
import { SPECIAL_SEARCH } from '../special/config.js';
import { readSpecialRecord, toSpecialRecord } from '../special/record.js';
import { searchKey, specialReview } from '../special/rules.js';

// A worker that cannot load, or fails twice in a row, is given up while others still work: a
// phone may have memory for one worker but not two. When the last worker cannot load, a
// position fails three times or one run has many failures, the review pauses and says why.
// Loading is tried once, because each try may take half a minute to fail.
const WORKER_TRIES = 2, POSITION_TRIES = 3, FAILURES = 8;
const noThreats = total => ({ status: 'idle', done: 0, total, message: '', results: {} });
// `done` and `total` count moves here, not searches: how many are searched depends on what is found.
const noDeep = { status: 'idle', done: 0, total: 0, message: '', results: {} };
const noSpecial = noDeep;
const idle = { gameId: null, status: 'idle', done: 0, total: 0, message: '', error: '', results: {}, info: null, deep: noDeep, special: noSpecial, threats: noThreats(0) };
const count = results => Object.keys(results).length;
const savedInfo = info => ({ workers: info.workers ?? null, crashes: info.crashes ?? 0, elapsedMs: info.elapsedMs ?? 0, startedAt: info.startedAt ?? null });

// One write at a time. Results that finish during a write go into the next one.
function createWriter(write, onError) {
  let saving = null, pending = null, unsaved = false;
  return {
    save(row) {
      pending = row;
      saving ??= (async () => {
        try { while (pending) { const next = pending; pending = null; await write(next); unsaved = false; } }
        catch { unsaved = true; pending = null; onError(); }
        finally { saving = null; }
      })();
    },
    // Drops a write that waits. Resolves when the one that has begun is over.
    stop() { pending = null; return Promise.resolve(saving); },
    get unsaved() { return unsaved; },
  };
}

// One review at a time, for the game on the board. Nothing runs until start() is called.
//   idle -> running -> complete
//             |  ^
//             v  |  (pause, live analysis, reload, repeated crash)
//           paused -> idle (cancel)
// A complete review is saved at once and does not change again. The same run then goes on to three
// more stages, each with its own record and its own state, `deep`, `special` and `threats`:
//   1. the deep check (../deep): critical positions again, at depth 16 and if needed 20
//   2. the searches for Great and Brilliant (../special), which need a finished deep check
//   3. the threat searches (threats.js)
//   idle -> running -> complete
//             |  ^
//             v  |  (the same reasons, or skipped by the user; startChecks() goes on)
//           paused or failed -> idle (cancel)
// A complete review from storage starts nothing by itself.
//
// Only finished searches are kept. A search that was interrupted for any reason leaves
// nothing behind and is made again from a cleared engine.
export function createReviewSession({ createClient, store = null, workers = () => 1, checks = ['deep', 'special', 'threats'], now = () => new Date().toISOString(), clock = () => performance.now() }) {
  let state = idle, game = null, gameKey = null, signature = null, plan = null, threats = null, threatInfo = null, deepInfo = null, specialInfo = null, run = null, epoch = 0, disposed = false, removing = null;
  const listeners = new Set();
  const emit = patch => { if (disposed) return; state = { ...state, ...patch }; for (const listener of listeners) listener(); };
  const emitThreats = patch => emit({ threats: { ...state.threats, ...patch } });
  const emitDeep = patch => emit({ deep: { ...state.deep, ...patch } });
  const emitSpecial = patch => emit({ special: { ...state.special, ...patch } });
  const record = status => toRecord({ gameKey, signature, plan, results: state.results, status, info: state.info, now: now() });
  const threatRecord = () => toThreatRecord({ gameKey, signature, threats, results: state.threats.results, status: state.threats.status === 'complete' ? 'complete' : 'unfinished', info: threatInfo, now: now() });
  const deepRecord = () => toDeepRecord({ gameKey, signature, plan, results: state.deep.results, status: state.deep.status === 'complete' ? 'complete' : 'unfinished', info: deepInfo, now: now() });
  const specialRecord = () => toSpecialRecord({ gameKey, signature, plan, results: state.special.results, status: state.special.status === 'complete' ? 'complete' : 'unfinished', info: specialInfo, now: now() });
  const reviewWriter = createWriter(row => store.saveReview(row), () => emit({ message: 'This review could not be saved. It stays here until you close the page.' }));
  const deepWriter = createWriter(row => store.saveDeep(row), () => emitDeep({ message: 'The deep check could not be saved. It stays here until you close the page.' }));
  const specialWriter = createWriter(row => store.saveSpecial(row), () => emitSpecial({ message: 'The search for special moves could not be saved. It stays here until you close the page.' }));
  const threatWriter = createWriter(row => store.saveThreats(row), () => emitThreats({ message: 'The threat check could not be saved. It stays here until you close the page.' }));

  // The records are built here, so a write that still waits when another game opens stays correct.
  function save() { if (store && gameKey && signature && plan) reviewWriter.save(record(state.status === 'complete' ? 'complete' : 'unfinished')); }
  function saveDeep() { if (store && gameKey && signature && plan && deepInfo) deepWriter.save(deepRecord()); }
  function saveSpecial() { if (store && gameKey && signature && plan && specialInfo) specialWriter.save(specialRecord()); }
  function saveThreats() { if (store && gameKey && signature && threats && threatInfo) threatWriter.save(threatRecord()); }

  function begin(stage) {
    const slots = Array.from({ length: Math.max(1, Math.min(4, workers(game.moves.length))) }, (_, slot) => slot);
    const job = run = { stage, slots, workers: slots.length, controller: new AbortController(), began: clock(), active: () => run === job && !disposed };
    job.client = createClient({ onPreempt: () => { if (run === job) halt('paused', job.stage === 'threats' ? 'Threats paused for live analysis.' : 'Paused for live analysis.'); } });
    return job;
  }
  function release() { const job = run; run = null; job?.controller.abort(); job?.client.dispose(); return job; }
  const timed = (info, job) => ({ ...info, elapsedMs: info.elapsedMs + Math.round(clock() - job.began) });
  // Stops the stage that runs. The others are not touched.
  function halt(status, message = '', error = '') {
    if (!run) return;
    const job = release();
    if (job.stage === 'deep') { deepInfo = timed(deepInfo, job); emitDeep({ status, message: error || message }); saveDeep(); return; }
    if (job.stage === 'special') { specialInfo = timed(specialInfo, job); emitSpecial({ status, message: error || message }); saveSpecial(); return; }
    if (job.stage === 'threats') { threatInfo = timed(threatInfo, job); emitThreats({ status, message: error || message }); saveThreats(); return; }
    emit({ status, message, error, info: timed(state.info, job) });
    save();
  }
  async function load() {
    const at = epoch, key = gameKey;
    if (!store || !key || !game) return;
    const digest = await gameSignature(gamePayload(game));
    const stored = await store.readReview({ gameKey: key, signature: digest });
    const current = () => at === epoch && !disposed && key === gameKey;
    if (!current()) return;
    signature = digest;
    if (!stored) return; // Opening a game costs nothing more when it has no review.
    plan ??= reviewPositions(game);
    const saved = readRecord(stored, { gameKey: key, signature: digest, plan });
    if (!saved) return;
    // Another tab may have gone further. Same position, same settings: the results agree.
    const merged = () => ({ ...saved.results, ...state.results });
    // Read before the review is shown, so a finished one never looks for a moment as if its
    // threats were missing.
    const ready = count(merged()) === plan.length, deep = ready ? await readDeep().catch(() => null) : null;
    if (!current()) return;
    const special = ready ? await readSpecial().catch(() => null) : null;
    if (!current()) return;
    const found = ready ? await readThreats().catch(() => null) : null;
    if (!current()) return;
    const results = merged(), done = count(results);
    if (done) emit({ results, done, total: plan.length, info: state.info || savedInfo(saved.info), ...(run ? {} : { status: done === plan.length ? 'complete' : 'paused', message: '' }), ...(found ? { threats: withSaved(found) } : {}), ...(deep ? { deep: withDeep(deep, results) } : {}) });
    if (ready && special) emitSpecial(withSpecial(special));
  }
  async function readDeep() {
    if (!store || !gameKey || !checks.includes('deep')) return null;
    const target = { gameKey, signature, plan };
    return readDeepRecord(await store.readDeep(target), target);
  }
  // Another tab may have searched other positions: both are kept.
  const joined = (one, two) => { const all = { ...one }; for (const [ply, results] of Object.entries(two || {})) all[ply] = { ...all[ply], ...results }; return all; };
  const scanned = results => plan.map(position => savedPosition(position, results[position.ply]));
  function withDeep(saved, quick) {
    const results = joined(saved.results, state.deep.results), { complete, done, total } = deepReview(scanned(quick), results);
    deepInfo ??= savedInfo(saved.info);
    return { ...state.deep, results, done, total, ...(run?.stage === 'deep' ? {} : { status: complete ? 'complete' : 'paused' }) };
  }
  async function readSpecial() {
    if (!store || !gameKey || !checks.includes('special')) return null;
    const target = { gameKey, signature, plan };
    return readSpecialRecord(await store.readSpecial(target), target);
  }
  // What the special stage has and lacks. It rests on the labels of a finished deep check; without
  // one there is nothing to search, and nothing is called complete.
  function specialState(results) {
    const quick = scanned(state.results), deep = deepReview(quick, state.deep.results);
    return deep.complete ? specialReview(quick, deep.moves, { deep: state.deep.results, results }) : { complete: false, wanted: [], done: 0, total: 0 };
  }
  function withSpecial(saved) {
    const results = { ...saved.results, ...state.special.results }, { complete, done, total } = specialState(results);
    specialInfo ??= savedInfo(saved.info);
    return { results, done, total, ...(run?.stage === 'special' ? {} : { status: complete ? 'complete' : 'paused' }) };
  }
  async function readThreats() {
    if (!store || !gameKey) return null;
    const target = { gameKey, signature, threats: threats ??= threatPlan(plan) };
    return readThreatRecord(await store.readThreats(target), target);
  }
  function withSaved(saved) {
    const results = { ...saved.results, ...state.threats.results }, done = count(results);
    threatInfo ??= savedInfo(saved.info);
    return { ...state.threats, results, done, total: threats.length, ...(run?.stage === 'threats' ? {} : { status: done === threats.length ? 'complete' : 'paused' }) };
  }

  // Every stage: searches each waiting position once with the workers of this run. A position may
  // bring its own `limits`, and `read` turns an answer into the saved form. `keep` gets
  // every finished result and `crashed` is told of every failure.
  async function search(job, { waiting, settings, read = engineResult, keep, crashed }) {
    const slots = job.slots.slice(0, waiting.length), tries = new Map(); let failures = 0, working = slots.length;
    const work = async slot => {
      let misses = 0;
      while (job.active() && waiting.length) {
        const position = waiting.shift(), limits = position.limits ?? settings;
        try {
          const data = await job.client.analyze({ fen: position.fen, position: position.command ?? `position fen ${position.fen}`, ...(position.searchMoves?.length ? { searchMoves: position.searchMoves } : {}), depth: limits.depth, nodes: limits.nodes, multiPv: settings.multiPv, fresh: true, signal: job.controller.signal }, slot);
          const result = read(data, limits);
          if (!job.active()) return;
          misses = 0;
          keep(position, result);
        } catch (error) {
          if (!job.active() || error.name === 'AbortError') { if (job.active()) throw error; return; }
          waiting.unshift(position);
          const id = position.id ?? position.ply; tries.set(id, (tries.get(id) || 0) + 1);
          crashed();
          if (tries.get(id) >= POSITION_TRIES || ++failures >= FAILURES || error.notLoaded && working === 1) throw error;
          // The coordinator replaces a dead worker on the next search in this slot. A slot given
          // up here is not tried again in the threat stage of this run.
          if ((++misses >= WORKER_TRIES || error.notLoaded) && working > 1) { job.slots = job.slots.filter(other => other !== slot); break; }
        }
      }
      working--;
    };
    await Promise.all(slots.map(work));
  }

  async function start() {
    if (disposed || !game?.moves.length || run || state.status === 'complete') return;
    const job = begin('review'), { active } = job;
    emit({ status: 'running', message: '', error: '', total: game.moves.length + 1, info: { workers: job.workers, crashes: 0, elapsedMs: 0, startedAt: now(), ...state.info, ...(state.info ? { workers: job.workers } : {}) } });
    try {
      // Another game may open during any of these waits, so nothing is assigned before a check.
      const digest = signature ?? await gameSignature(gamePayload(game));
      if (!active()) return;
      signature = digest; plan ??= reviewPositions(game);
      await removing;
      if (!active()) return;
      await load().catch(() => {}); // Unreadable storage must not prevent a review.
      if (!active()) return;
      const results = { ...state.results };
      for (const position of plan) if (position.finished) results[position.ply] = position.finished;
      emit({ results, done: count(results) });
      const waiting = plan.filter(position => !results[position.ply]);
      // Another tab may have finished this review and still hold the engine for its threats.
      if (waiting.length) await job.client.ready;
      await search(job, {
        waiting, settings: REVIEW_SETTINGS,
        keep({ ply }, result) { const results = { ...state.results, [ply]: result }; emit({ results, done: count(results) }); save(); },
        crashed() { emit({ info: { ...state.info, crashes: state.info.crashes + 1 } }); },
      });
    } catch (error) {
      if (active()) halt('paused', '', error.name === 'AbortError' ? 'The engine was stopped. Resume to continue.' : error.message || 'The review stopped. Resume to continue.');
    }
    if (!active() || state.done !== plan.length) return;
    // The review is finished here; nothing below changes it. The workers stay for the threats.
    const info = timed(state.info, job);
    // The next stage is shown in the same step, so the screen never looks finished in between.
    const stage = nextStage();
    if (stage) openStage(job, stage); else release();
    emit({ status: 'complete', message: '', error: '', info, ...running(stage) });
    save();
    if (stage) await runChecks(job);
  }

  // What a finished review still lacks, in order.
  const nextStage = () => ['deep', 'special', 'threats'].find(stage => checks.includes(stage) && state[stage].status !== 'complete');
  // `resumed` tells a stage that the user started again from one that follows the scan by itself: labels
  // that were already shown for the first are not taken back while it runs.
  const running = (stage, resumed = false) => stage ? { [stage]: { ...state[stage], status: 'running', message: '', ...(stage === 'deep' ? { resumed } : {}) } } : {};
  function openStage(job, stage) {
    const info = { crashes: 0, elapsedMs: 0, startedAt: now(), ...(stage === 'deep' ? deepInfo : stage === 'special' ? specialInfo : threatInfo), workers: job.workers };
    job.stage = stage; job.began = clock();
    if (stage === 'deep') deepInfo = info; else if (stage === 'special') specialInfo = info; else threatInfo = info;
  }
  // Goes on with the checks of a finished review: one from storage that has none, or the rest of
  // one that was paused or skipped.
  async function startChecks() {
    const stage = nextStage();
    if (disposed || run || state.status !== 'complete' || !stage) return;
    const job = begin(stage); openStage(job, stage);
    emit(running(stage, true));
    await runChecks(job);
  }
  async function runChecks(job) {
    if (job.stage === 'deep') {
      await checkDeep(job);
      if (!job.active()) return;
      deepInfo = timed(deepInfo, job);
      const done = { ...state.deep, status: 'complete', message: '' };
      state = { ...state, deep: done }; // Shown below, together with what comes next.
      const stage = nextStage();
      if (stage) openStage(job, stage); else release();
      emit({ deep: done, ...running(stage) });
      saveDeep();
      if (!stage) return;
    }
    if (job.stage === 'special') {
      await checkSpecial(job);
      if (!job.active()) return;
      specialInfo = timed(specialInfo, job);
      const done = { ...state.special, status: 'complete', message: '' };
      state = { ...state, special: done };
      const stage = nextStage();
      if (stage) openStage(job, stage); else release();
      emit({ special: done, ...running(stage) });
      saveSpecial();
      if (!stage) return;
    }
    await checkThreats(job);
  }

  // The deep check, in rounds. deepReview() says what is missing after every finished round. It
  // sees results only, so neither the workers nor an interruption can change what is searched.
  async function checkDeep(job) {
    const { active } = job;
    try {
      await removing;
      if (!active()) return;
      const found = await readDeep().catch(() => null);
      if (!active()) return;
      const quick = scanned(state.results), show = results => { const { done, total } = deepReview(quick, results); emitDeep({ results, done, total }); };
      show(joined(found?.results, state.deep.results));
      for (;;) {
        const { complete, wanted } = deepReview(quick, state.deep.results);
        if (complete) return;
        await job.client.ready;
        await search(job, {
          waiting: wanted.map(({ ply, depth, nodes }) => ({ ...plan[ply], limits: { depth, nodes } })), settings: DEEP_SETTINGS, read: deepResult,
          keep({ ply, limits }, result) { show(joined(state.deep.results, { [ply]: { [limits.depth]: result } })); saveDeep(); },
          crashed() { deepInfo = { ...deepInfo, crashes: deepInfo.crashes + 1 }; },
        });
        if (!active()) return;
      }
    } catch (error) {
      if (!active()) return;
      if (error.name === 'AbortError') halt('paused', 'The engine was stopped.'); else halt('failed', '', error.message || 'The deep check stopped.');
    }
  }
  // The searches for Great and Brilliant. All of them are known at the start, and each decides only
  // its own move, so the order and the workers do not matter.
  async function checkSpecial(job) {
    const { active } = job;
    try {
      await removing;
      if (!active()) return;
      const found = await readSpecial().catch(() => null);
      if (!active()) return;
      const show = results => { const { done, total } = specialState(results); emitSpecial({ results, done, total }); };
      show({ ...found?.results, ...state.special.results });
      const { wanted } = specialState(state.special.results); if (!wanted.length) return;
      await job.client.ready;
      await search(job, {
        waiting: wanted.map(item => ({ ...plan[item.ply], id: searchKey(item), key: searchKey(item), searchMoves: item.searchMoves, limits: { depth: item.depth, nodes: item.nodes } })), settings: SPECIAL_SEARCH,
        keep({ key }, result) { show({ ...state.special.results, [key]: result }); saveSpecial(); },
        crashed() { specialInfo = { ...specialInfo, crashes: specialInfo.crashes + 1 }; },
      });
    } catch (error) {
      if (!active()) return;
      if (error.name === 'AbortError') halt('paused', 'The engine was stopped.'); else halt('failed', '', error.message || 'The search for special moves stopped.');
    }
  }
  async function checkThreats(job) {
    const { active } = job;
    if (!active()) return;
    try {
      threats ??= threatPlan(plan);
      await removing;
      if (!active()) return;
      const found = await readThreats().catch(() => null); // Another tab may have gone further.
      if (!active()) return;
      const results = { ...found?.results, ...state.threats.results };
      for (const { ply, skipped } of threats) if (skipped) results[ply] = null;
      emitThreats({ results, done: count(results), total: threats.length });
      const waiting = threats.filter(({ ply }) => !(ply in results));
      if (waiting.length) await job.client.ready;
      await search(job, {
        waiting, settings: THREAT_SETTINGS,
        keep({ ply }, result) { const results = { ...state.threats.results, [ply]: result }; emitThreats({ results, done: count(results) }); saveThreats(); },
        crashed() { threatInfo = { ...threatInfo, crashes: threatInfo.crashes + 1 }; },
      });
      if (active() && state.threats.done === threats.length) halt('complete');
    } catch (error) {
      if (!active()) return;
      if (error.name === 'AbortError') halt('paused', 'The engine was stopped.'); else halt('failed', '', error.message || 'The threat check stopped.');
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    // `key` is where the game is saved. It arrives after the game does, and stays null for a
    // game that is not saved; such a review lives in memory only.
    // `saved` holds results that are known for the first positions of the game, as { results, deep,
    // special }: a line that starts from a reviewed game is not searched again up to there.
    setGame(next, key = null, saved = null) {
      const sameGame = game?.id === next.id;
      if (!sameGame) {
        halt('paused');
        const total = next.moves.length ? next.moves.length + 1 : 0;
        epoch++; game = next; gameKey = key; signature = null; plan = null; threats = null; threatInfo = null; deepInfo = null; specialInfo = null;
        emit({ ...idle, gameId: next.id, total, threats: noThreats(total), ...(saved && total ? { results: { ...saved.results }, done: count(saved.results), deep: { ...noDeep, results: { ...saved.deep } }, special: { ...noSpecial, results: { ...saved.special } } } : {}) });
      } else if (gameKey === key) return;
      else gameKey = key;
      const unsaved = state.threats.done, unsavedDeep = count(state.deep.results), unsavedSpecial = count(state.special.results); // Checked before the game had a place.
      if (key) load().catch(() => {}).then(() => { if (sameGame && state.done) { save(); if (unsavedDeep) saveDeep(); if (unsavedSpecial) saveSpecial(); if (unsaved) saveThreats(); } });
    },
    start, startChecks,
    // Pauses whichever stage runs.
    pause(message = '') { halt('paused', message); },
    // Discards this unfinished review, or only the unfinished threat searches of a complete one.
    // Whatever is complete, and any other record, is kept. A deep check and the special
    // searches are only stopped: what they have found stays true.
    async cancel() {
      const complete = state.status === 'complete';
      if (run?.stage === 'deep' || run?.stage === 'special') { halt('paused'); return; }
      if (state.status === 'idle' || complete && ['idle', 'complete'].includes(state.threats.status)) return;
      const target = gameKey && signature ? { gameKey, signature } : null, written = (complete ? threatWriter : reviewWriter).stop();
      release(); epoch++;
      if (complete) { threatInfo = null; emit({ threats: noThreats(state.total) }); }
      else emit({ ...idle, gameId: state.gameId, total: state.total, threats: noThreats(state.total) });
      // A new start waits for this, so it cannot pick up what was discarded.
      if (target && store) removing = written.then(() => complete ? store.removeUnfinishedThreats(target) : store.removeUnfinishedReview(target)).catch(() => {});
      await removing;
    },
    // After a failed write, for example when storage was full.
    retrySave() {
      if (reviewWriter.unsaved) { emit({ message: '' }); save(); }
      if (deepWriter.unsaved) { emitDeep({ message: '' }); saveDeep(); }
      if (specialWriter.unsaved) { emitSpecial({ message: '' }); saveSpecial(); }
      if (threatWriter.unsaved) { emitThreats({ message: '' }); saveThreats(); }
    },
    // What grading reads: every position with its result so far, in the saved form.
    positions: (results = state.results) => plan ? plan.map(position => savedPosition(position, results[position.ply])) : [],
    // The same for the threat searches. `skipped` says why a position has none.
    threatPositions: (results = state.threats.results) => threats ? threats.map(position => savedThreat(position, results[position.ply])) : [],
    // The saved form, for the development export.
    exportRecord: () => plan && signature ? record(state.status === 'complete' ? 'complete' : 'unfinished') : null,
    dispose() { halt('paused'); disposed = true; listeners.clear(); },
  };
}
