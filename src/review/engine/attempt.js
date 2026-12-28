import { DEEP_SETTINGS } from '../deep/rules.js';
import { engineResult } from './positions.js';
import { validResult } from './record.js';
import { REVIEW_SETTINGS } from './settings.js';

// Same coordinator, node caps and depth as the comparison in the game. Only
// acquire a worker if there is a position that needs one. Do not save trials as
// game evidence. Cancelling an exercise releases the lease even while waiting.
export async function evaluate(coordinator, signal, plan, level) {
  signal.throwIfAborted();
  const limits = level ? DEEP_SETTINGS.levels[level - 1] : REVIEW_SETTINGS;
  if (!limits) throw new Error('This analysis setting is no longer available.');
  let client;
  const close = () => client?.dispose();
  signal.addEventListener('abort', close, { once: true });
  try {
    for (const position of plan) {
      if (position.finished) { position.result = position.finished; continue; }
      client ??= coordinator.createClient('review');
      const answer = await client.analyze({ fen: position.fen, position: position.command,
        depth: limits.depth, nodes: limits.nodes, multiPv: 1, fresh: true, signal });
      signal.throwIfAborted();
      position.result = engineResult(answer, limits);
      if (!validResult(position.result, position)) throw new Error('The engine could not check this position.');
    }
    return plan;
  } finally {
    signal.removeEventListener('abort', close);
    if (!signal.aborted) close();
  }
}
