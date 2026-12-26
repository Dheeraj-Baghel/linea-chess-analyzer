// Read-only compatibility boundary. Never construct an engine or interpret a
// historical score. Downloads include unknown fields and older data versions.
export const PRACTICE_KEY = 'linea-practice-v1';

export function downloadArchive(name, data) {
  const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `linea-${name}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function savedEvidence(library) {
  const [reviews, reports, batches] = await Promise.all(['reviews', 'reports', 'batches'].map(store => library.all(store)));
  return { reviews, reports, batches };
}
