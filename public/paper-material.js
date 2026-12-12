import { mountDesk } from './p34-desk.js?v=20261211-desk2';
let watchingHistory = false;
let generation = 0, mounted;
async function mountHome() {
  const current = ++generation;
  const cleanup = await mountDesk({ site: 'home', isCurrent: () => current === generation && new URLSearchParams(location.search).get('paper') === '0617' });
  if (current === generation) mounted = cleanup;
  else cleanup();
  return cleanup;
}
export async function initPaperMaterial() {
  if (new URLSearchParams(location.search).get('paper') !== '0617') return () => {};
  if (document.querySelector('#notebook-settings, script[src*="script.notebook.js"]') && document.body.dataset.surfaceReady !== 'true') {
    await new Promise(resolve => window.addEventListener('sayori:surface-ready', resolve, { once: true }));
  }
  if (!watchingHistory) {
    watchingHistory = true;
    window.addEventListener('popstate', () => {
      if (new URLSearchParams(location.search).get('paper') === '0617') {
        if (!document.querySelector('#p34-desk')) void mountHome();
      } else {
        generation++;
        if (mounted) mounted();
        mounted = undefined;
      }
    });
  }
  return mountHome();
}
