(() => {
  function echo() {
  if (new URLSearchParams(location.search).get('paper') === '0617') return;
  const row = document.cookie.split(';').map(s => s.trim()).find(s => s.startsWith('p34_desk_v1='));
  if (!row) return;
  import('./p34-desk-memory.js?v=20261210-desk').then(({ readMemory }) => {
    const loaded = readMemory(row);
    if (loaded.error) return;
    const paper = document.querySelector('.desk-odd-object');
    if (!paper) return;
    const title = { tourist: '下次也可以多待一会儿', stubborn: '第 18 版还在改', retort: '别再进来了', seen: '她在等第 18 版' }[loaded.memory.last];
    if (title) paper.title = title;
  }).catch(error => console.warn('Paper echo unavailable', error));
  }
  window.addEventListener('p34:normal-return', echo);
  window.addEventListener('pageshow', echo);
  echo();
})();
