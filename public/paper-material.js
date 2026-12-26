import { mountDesk } from './p34-desk.js?v=20261227-letter';
let watchingHistory = false;
let generation = 0, mounted;

// The shared shell reads its own textContent on refresh. Keep that text intact.
function illustrateFace(face) {
  const moods = {
    '(・_・)': document.documentElement.dataset.tod === 'late' ? 'sleepy' : 'calm',
    '(≧▽≦)': 'smile',
    '(；´д｀)': 'worried',
    '(｀へ´)': 'surprised',
  };
  const image = new Image(32, 32);
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.onload = () => { image.classList.add('loaded'); };
  image.onerror = () => { image.classList.remove('loaded'); };
  function render() {
    if (image.parentNode === face) return;
    const value = face.textContent;
    face.setAttribute('role', 'img');
    face.title = value;
    face.setAttribute('aria-label', value);
    if (!moods[value]) return;
    image.src = '/assets/generated/amiya-face-' + moods[value] + '-128.webp';
    face.append(image);
  }
  new MutationObserver(render).observe(face, { childList: true });
  render();
}

async function mountHome() {
  const current = ++generation;
  const cleanup = await mountDesk({ site: 'home', isCurrent: () => current === generation && new URLSearchParams(location.search).get('paper') === '0617' });
  if (current === generation) {
    mounted = cleanup;
    const face = document.querySelector('#p34-desk .p34-face');
    if (face) illustrateFace(face);
  } else cleanup();
  return cleanup;
}
export async function initPaperMaterial() {
  if (new URLSearchParams(location.search).get('paper') !== '0617') return () => {};
  if (document.querySelector('script[src*="script.notebook.js"]') && document.body.dataset.surfaceReady !== 'true') {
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
