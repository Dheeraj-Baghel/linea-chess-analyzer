// Development deliberately has no service worker. Production prepares only the
// Linea-owned asset manifest; failed caching does not prevent legal board use.
export async function registerOfflineReview() {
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
    await navigator.serviceWorker.ready;
    window.dispatchEvent(new CustomEvent('linea-offline-status', { detail: 'Saved reviews are ready to reopen offline in this browser.' }));
  } catch {
    window.dispatchEvent(new CustomEvent('linea-offline-status', { detail: 'Offline assets could not be prepared. Local saves remain available while the app is open.' }));
  }
}
