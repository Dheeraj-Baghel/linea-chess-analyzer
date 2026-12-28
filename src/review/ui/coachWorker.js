import { coach } from '../coach/comment.js';

// A comment takes up to a few seconds, so it is never worked out on the page.
self.onmessage = ({ data: { id, input } }) => {
  let comment = null; try { const { sentences, squares, level } = coach(input); if (sentences.length) comment = { sentences, squares, level }; } catch { /* No comment is better than a wrong one; the label stands. */ }
  self.postMessage({ id, comment });
};
