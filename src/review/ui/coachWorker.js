import { lesson } from '../coach/lesson.js';

// One computation for both views. Only the checked, plain card is rendered
// by default. Explain can display the unmodified technical note on demand.
self.onmessage = ({ data: { id, input } }) => {
  let comment = null;
  try { comment = lesson(input); }
  catch { /* An invalid position must not show the previous move's lesson. */ }
  self.postMessage({ id, comment });
};
