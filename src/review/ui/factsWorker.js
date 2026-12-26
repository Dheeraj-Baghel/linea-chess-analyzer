import { moveFacts } from '../facts/index.js';

// Facts of one move can take a second on a slow device, so they are never worked out on the page.
self.onmessage = ({ data: { id, input } }) => { let facts = null, error = null; try { facts = moveFacts(input); } catch (reason) { error = String(reason?.message || reason); } self.postMessage({ id, facts, error }); };
