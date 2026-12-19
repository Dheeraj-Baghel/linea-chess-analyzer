const delays = [600, 1500];
const jobRetryLimit = 8;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export const archiveCooldownKey = 'linea-insights-retry-at';
export const activeArchiveCooldown = value => Number.isSafeInteger(value) && value <= 8640000000000000 && value > Date.now() ? value : 0;

export function readArchiveCooldown() {
  try { return activeArchiveCooldown(Number(localStorage.getItem(archiveCooldownKey))); }
  catch { return 0; }
}

export function rememberArchiveCooldown(value) {
  const until = Math.max(activeArchiveCooldown(value), readArchiveCooldown());
  if (until) {
    try { localStorage.setItem(archiveCooldownKey, String(until)); } catch { /* Session only. */ }
  }
  return until;
}

const temporary = error => error && !error.retryAt && (error.code === 'timeout' || error.code === 'network' ||
  error.status === 408 || (error.status >= 500 && error.status < 600));

// Each resource gets at most two extra tries, and an outage can't multiply
// every request in a years-long archive. Killing the worker cancels its wait.
export function createArchiveRetry(onRetry, { wait = sleep, random = Math.random } = {}) {
  let remaining = jobRetryLimit;
  return async (label, load) => {
    for (let attempt = 0; ; attempt++) {
      try { return await load(); }
      catch (error) {
        if (attempt >= delays.length || !remaining || !temporary(error)) throw error;
        remaining--;
        onRetry?.({ label, attempt: attempt + 1 });
        await wait(Math.round(delays[attempt] * (.8 + .4 * random())));
      }
    }
  };
}