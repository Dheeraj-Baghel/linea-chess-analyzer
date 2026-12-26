// Development deliberately has no service worker. Production prepares only the
// Linea-owned asset manifest; failed caching does not prevent legal board use.
// The latest status is kept as well as announced: the board shell loads as its own
// chunk, so it may start listening after the status was first reported.
let latest = null;
export const offlineStatus = () => latest;
function report(detail) { latest = detail; window.dispatchEvent(new CustomEvent('linea-offline-status', { detail })); }
export async function registerOfflineAssets() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.register('/linea-sw.js', { updateViaCache: 'none' });
    // Check long-lived tabs on return without interrupting analysis.
    let lastCheck = Date.now();
    const check = () => {
      if (document.hidden || Date.now() - lastCheck < 60000) return;
      lastCheck = Date.now();
      registration.update().catch(() => { /* Retry on a later visit. */ });
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    // `ready` alone can resolve to the previous build while its replacement
    // is still downloading. Confirm that the active cache has this entry file.
    await navigator.serviceWorker.ready;
    const pending = registration.installing || registration.waiting || registration.active;
    if (pending && pending.state !== 'activated') {
      await new Promise((resolve, reject) => {
        const changed = () => {
          if (!['activated', 'redundant'].includes(pending.state)) return;
          pending.removeEventListener('statechange', changed);
          if (pending.state === 'activated') resolve(); else reject(new Error('Offline install failed'));
        };
        pending.addEventListener('statechange', changed);
        changed();
      });
    }
    const entry = document.querySelector('script[type="module"][src]')?.src;
    const versions = (await caches.keys()).filter(key => key.startsWith('linea-offline-'));
    if (!entry || versions.length !== 1 || !(await caches.match(entry, { cacheName: versions[0] }))) {
      report('Offline update pending. Stay online until the current version is saved.');
      return;
    }
    report('Saved games are ready to reopen offline in this browser.');
  } catch {
    report('Offline assets could not be prepared. Local saves remain available while the app is open.');
  }
}
