(() => {
  function echo() {
  if (new URLSearchParams(location.search).get('paper') === '0617') return;
  const rows = document.cookie.split(';').map(s => s.trim());
  const row = rows.find(s => s.startsWith('p34_desk_v2=')) || rows.find(s => s.startsWith('p34_desk_v1='));
  if (!row) return;
  try {
    const value = decodeURIComponent(row.slice(row.indexOf('=') + 1));
    const match = row.startsWith('p34_desk_v2=') ? /^v2\.(\d+)\.(\d+)\.([a-z]*)\.(\d+)\.(\d+)\.([01])$/.exec(value) : /^v1\.(\d+)\.(\d+)\.([a-z]*)\.(\d+)$/.exec(value);
    const names = ['tourist', 'stubborn', 'retort', 'seen', 'sealed', 'forgiven', 'lamp', 'glass', 'underside', 'enough'];
    const index = match ? names.indexOf(match[3]) : -1;
    const legacy = row.startsWith('p34_desk_v1=');
    const numbers = match ? [match[1], match[2], match[4], ...(legacy ? [] : [match[5], match[6]])].map(Number) : [];
    if (index < 0 || !numbers.every(Number.isSafeInteger) || Number(match[2]) > (legacy ? 15 : 1023) ||
        Number(match[4]) > (legacy ? 255 : 4095) || (!legacy && Number(match[5]) > 2 ** 30 - 1) ||
        !(Number(match[2]) & (2 ** index)) || (legacy && index > 3)) return;
    const paper = document.querySelector('.desk-odd-object');
    const title = { tourist: '下次也可以多待一会儿', stubborn: '第 18 版还在改', retort: '别再进来了', seen: '她在等第 18 版', sealed: '那一版还封在琥珀里', forgiven: '铜圈又缠了一圈胶带', lamp: '那盏灯还开着', glass: '门锁上了', underside: '还湿着', enough: '别再进来了' }[match[3]];
    if (paper && title) paper.title = title;
  } catch {}
  }
  window.addEventListener('p34:normal-return', echo);
  window.addEventListener('pageshow', echo);
  echo();
})();
