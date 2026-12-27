import test from 'node:test';
import assert from 'node:assert/strict';
import { createShell } from '../public/p34-desk-tty.js';
import { createFiles, deskFiles } from '../public/p34-desk-files.js';
import { FILES, SAY, SYSTEM } from '../public/p34-desk-script.js';

function desk(files = deskFiles()) {
  let here = files.root, date = '2026-12-27';
  const events = [], blocks = [], locked = new Map([['do_not_open', 'permission denied']]);
  const live = [
    { id: 'letter', name: 'unsent.txt', names: ['信'], kind: 'window', pid: 1722, node: files.get('unsent.txt') },
    { id: 'date', name: 'date', names: ['日历'], kind: 'page' },
    { id: 'page', name: 'page.render', names: ['page'], pid: 17, kind: 'page' },
    { id: 'her', name: 'her.chat', names: ['her', '聊天'], pid: 1, kind: 'window' },
    { id: 'pencil', name: '铅笔', names: ['pencil'], kind: 'keepsake' },
  ];
  files.watch((verb, node) => {
    const i = live.findIndex(t => t.node === node);
    if (verb === 'remove' && i !== -1) live.splice(i, 1);
  });
  const world = {
    files, cwd: { get: () => here, set(node) { here = node; } },
    things: {
      all: () => live,
      find: q => live.find(t => [t.name, ...t.names, String(t.pid)].includes(q)),
      describe: t => [t.name + ' {', t.css || 'color: pink;', '}'],
      style(t, prop, value) {
        if (prop === 'bad') return 'unknown property';
        t.css = prop + ': ' + value + ';'; return '';
      },
    },
    day: {
      now: () => new Date(date + 'T12:00:00'), text: () => date,
      set(text) {
        if (!['0617', '06/17', '6-17', '2026-06-17'].includes(text)) return false;
        date = '2026-06-17'; return true;
      },
      reset() { date = '2026-12-27'; },
    },
    act(verb, t, extra) {
      events.push([verb, t, extra]);
      if (verb === 'close' && t === live.find(x => x.id === 'letter')) live.splice(live.indexOf(t), 1);
      if (verb === 'flip' && t.id === 'date') return 'pinned';
      return '';
    },
    locked: node => locked.get(node.id) || '',
    print: lines => blocks.push(lines), say: lines => events.push(['say', lines]),
    discover: (id, lines) => events.push(['discover', id, lines]),
    still: () => events.push(['still']), chimes: () => events.push(['chimes']), owned: () => ['pencil'],
  };
  const shell = createShell({ world });
  function out(line) {
    const result = shell.run(line);
    assert.ok(result.lines.every(row => row.kind === 'out'), line + ': ' + JSON.stringify(result.lines));
    return result.lines.map(row => row.text);
  }
  function err(line, re) {
    const { lines } = shell.run(line);
    assert.equal(lines[0]?.kind, 'err', line); assert.match(lines[0].text, re, line);
  }
  return { ...shell, files, live, events, blocks, locked, out, err };
}

test('the three commands at the desk, even after the letter window has gone', () => {
  const { out, events, live, prompt } = desk(), letter = live[0];
  assert.equal(prompt(), 'guest@sayori:~$');
  out('kill unsent.txt');
  assert.deepEqual(events, [['close', letter, undefined]]);
  assert.ok(!live.includes(letter));
  assert.deepEqual(out('unlock unsent.txt'), ['unsent.txt is not locked']);
  out('cd .drafts');
  assert.equal(prompt(), 'guest@sayori:~/.drafts$');
  assert.deepEqual(out('pwd; cd .. && pwd; cd'), ['~/.drafts', '~']);
});

test('only visible blocks reach the desk; fold counts characters and preserves the letter', () => {
  const { blocks, out, files } = desk();
  const text = FILES.letter;
  assert.deepEqual(out('cat unsent.txt'), [text]);
  const rows = out('fold -w 9 .drafts/unsent.txt');
  assert.equal(rows.map(row => row[0]).join(''), FILES.letterFor);
  assert.equal(rows.join(''), text);
  assert.deepEqual(out('cat unsent.txt｜fold　-w 9'), rows);
  out('cat unsent.txt | fold -w 9 > puzzle');
  assert.deepEqual(blocks, [[text], rows, rows]);
  assert.deepEqual(files.find('puzzle').lines, rows);
  assert.deepEqual(out('echo "甲💌乙" | fold -w 2'), ['甲💌', '乙']);
  assert.deepEqual(out('echo "甲💌乙" | rev'), ['乙💌甲']);
});

test('lexing, short circuiting, globbing after cd, redirection and pipes', () => {
  const { out, err, run, files, blocks } = desk();
  out('md "in box" && cd in\\ box；echo　"one; | ＞"＞a.txt；echo two＞＞a.txt');
  out("echo 'a  b' > b.txt; echo a\\ b\\;c >> b.txt");
  assert.deepEqual(out('cat ?.txt'), ['one; | ＞', 'two', 'a  b', 'a b;c']);
  assert.deepEqual(out('cat *.txt | grep -n -v two | head -n 2 | tail -1'), ['3:a  b']);
  assert.deepEqual(out('cat a.txt b.txt | sort | head -n 2'), ['a  b', 'a b;c']);
  assert.deepEqual(out('wc -l *.txt; grep two a.txt | wc -w'), ['4', '1']);
  assert.deepEqual(out('cd .. && cat "in box"/*a*.t?t'), ['one; | ＞', 'two']);
  assert.deepEqual(out('echo "*" \\? "" "*"'), ['* ?  *']);
  assert.deepEqual(out('echo abc | grep z | wc -l'), ['0']);
  const result = run('cat nowhere && touch bad && echo oops; echo ok');
  assert.deepEqual(result.lines.map(r => r.kind), ['err', 'out']);
  assert.deepEqual(blocks.slice(-2), result.lines.map(r => [r.text]));
  assert.equal(files.find('bad'), null);
  for (const line of ['echo "x', "echo 'x", 'echo \\', ';', '| sort', 'echo a || rev', 'echo a &&',
    'echo a |', 'echo a | rm x', 'echo a >', 'echo a > b > c', 'echo a > b c', 'a & b', 'a < b']) {
    err(line, /syntax|cannot pipe/);
  }
  err('touch danger; echo "oops', /quote/);
  assert.equal(files.find('danger'), null);
  err('echo hi > "in box"/*.txt', /ambiguous/);
  err('rm "in box/a.txt" > .drafts/brick.exe', /program/);
  assert.ok(files.find('in box/a.txt'));
  out('grep missing "in box/a.txt" > empty && touch bad');
  assert.deepEqual(files.find('empty').lines, []);
  assert.equal(files.find('bad'), null);
  for (const width of ['0', '-1', '1.5', 'NaN', '1e9']) err('echo hi | fold -w ' + width, /usage/);
});

test('filters read files, do not sort in place, or explain non-file arguments', () => {
  const { out, err, files } = desk();
  out('echo z > a; echo a >> a');
  for (const [cmd, lines] of [['cat', ['z', 'a']], ['head -n 1', ['z']], ['tail', ['z', 'a']],
    ['grep -n a', ['2:a']], ['fold -w 1', ['z', 'a']], ['wc', ['2 2 4']], ['sort', ['a', 'z']], ['rev', ['z', 'a']]]) {
    assert.deepEqual(out(cmd + ' a'), lines);
    err(cmd + ' date', /page, not a file/);
  }
  assert.deepEqual(files.find('a').lines, ['z', 'a']);
  err('grep not-in-file a', /no matches/);
});

test('file first for data and open, thing first for actions; no hardcoded targets', () => {
  const { out, err, events, live, files } = desk();
  const title = { name: 'title', names: ['标题'], kind: 'message', pid: 201, id: 'msg' };
  live.push(title);
  out('echo hi > title; open title');
  assert.equal(events.at(-1)[1], files.find('title'));
  assert.deepEqual(out('cat title'), ['hi']);
  out('cp title note; mv note old; rm title; open title');
  assert.equal(events.at(-1)[1], title);
  out('open date');
  assert.equal(events.at(-1)[1], live[1]);
  for (const cmd of ['cat', 'ls', 'rm', 'chmod +x']) err(cmd + ' title', /message/);
  for (const cmd of ['cp', 'mv']) err(cmd + ' title new', /message/);
  out('style 标题 font-family "My Font"');
  assert.deepEqual(out('inspect 201'), ['title {', 'font-family: My Font;', '}']);
  out('shake title; flip 标题; use 铅笔 title; pkill 201');
  assert.deepEqual(events.slice(-4), [['shake', title, undefined], ['flip', title, undefined],
    ['use', title, 'pencil'], ['close', title, undefined]]);
  err('use eraser title', /eraser/); err('style title bad red', /unknown property/); err('flip date', /pinned/);
  assert.deepEqual(out('find 标题'), ['title']);
  assert.deepEqual(out('unlock date'), ['date is not locked']);
  assert.deepEqual(out('ps'), ['PID  PROCESS', '1    her.chat', '17   page.render', '201  title', '1722 unsent.txt']);
  out('shake'); assert.equal(events.at(-1)[1].id, 'page');
});

test('things backed by files resolve by name, path or pid', () => {
  const { out, err, live, events, files } = desk(), letter = live[0];
  out('style .drafts/unsent.txt opacity 0');
  assert.equal(out('inspect 信')[1], 'opacity: 0;');
  out('shake .drafts/unsent.txt; flip 1722; use pencil .drafts/unsent.txt');
  assert.ok(events.every(([, t]) => t === letter));
  out('open 信');
  assert.equal(events.at(-1)[1], letter);
  out('cp 1722 a; rm unsent.txt');
  assert.deepEqual(out('cat a'), [FILES.letter]);
  assert.equal(files.get('unsent.txt'), undefined);
  assert.ok(!live.includes(letter));
  out('cd .drafts');
  for (const cmd of ['kill', 'inspect', 'shake', 'flip', 'use pencil']) err(cmd + ' views_1.log', /views_1.log is a file, and it is not open/);
  err('style views_1.log color red', /not open/);
});

test('aliases, help, history, clear, exit and all the old jokes use the same world', () => {
  const { out, err, run, events, files } = desk();
  assert.match(out('help').join(' '), /inspect/);
  assert.deepEqual(out('man dir'), out('help ls'));
  assert.deepEqual(out('whoami'), [SYSTEM.tty.whoami]);
  out('touch a; copy a b; ren b c; md d; move c d; del d/c; rm -r d');
  for (const cmd of ['start', 'run', 'vim', 'nano', 'edit', 'open']) {
    out(cmd + ' a'); assert.equal(events.at(-1)[1], files.find('a'));
  }
  out('./a'); assert.equal(events.at(-1)[1], files.find('a'));
  for (const cmd of ['type', 'less', 'more']) assert.deepEqual(out(cmd + ' readme.txt'), SYSTEM.tty.readme);
  for (const cmd of ['kill 17', 'taskkill page.render', 'close page']) {
    out(cmd); assert.equal(events.at(-2)[0], 'close'); assert.deepEqual(events.at(-1), ['say', SAY.tty.killPage]);
  }
  for (const [cmd, id] of [['kill 1', 'killHer'], ['kill her', 'killHer'], ['kill 聊天', 'killHer'],
    ['sudo rm -rf /', 'sudo'], ['flip', 'flip'], ['rm -rf a', 'rmrf']]) {
    const result = run(cmd);
    assert.deepEqual(events.at(-1), ['discover', id, SAY.tty[id]]);
    if (id === 'flip') assert.equal(events.at(-2)[0], 'flip');
    if (id === 'rmrf') assert.equal(result.retype, SYSTEM.tty.rmrfRetype);
  }
  assert.ok(files.find('a'));
  assert.deepEqual(out('cat .chimes.key'), [SAY.talk.chimes]);
  out('unlock 0617-still');
  assert.deepEqual(events.slice(-2), [['chimes'], ['still']]);
  err('unlock wrong', /wrong code/);
  assert.ok(out('history').some(s => s.endsWith('rm -rf a')));
  assert.deepEqual(run('echo old; cls; echo new'), { clear: true, lines: [{ kind: 'out', text: 'new' }] });
  assert.deepEqual(run('quit; touch nope'), { exit: true, lines: [] });
  assert.equal(files.find('nope'), null);
});

test('date, permissions, long listings and dot files', () => {
  const { out, err, files } = desk();
  assert.deepEqual(out('dir'), ['readme.txt']);
  assert.match(out('ls -a')[0], /\.drafts\/.*\.chimes\.key/);
  for (const text of ['0617', '06/17', '6-17', '2026-06-17', '-s 0617']) {
    out('date ' + text); assert.deepEqual(out('date'), ['2026-06-17']);
    out('date reset');
  }
  for (const word of ['now', 'today']) assert.deepEqual(out('date 0617; date ' + word + '; date'), ['2026-12-27']);
  err('date 13/40', /invalid date/);
  out('date 0617; touch today; chmod +x readme.txt');
  assert.equal(files.find('readme.txt').run, true);
  assert.match(out('ls -la').join('\n'), /readme.txt\*[\s\S]*today.*2026-06-17/);
  assert.match(out('ls -l .drafts').join('\n'), /brick\.exe\*/);
  err('echo hi > readme.txt', /program/);
  out('chmod -x readme.txt'); assert.equal(files.find('readme.txt').run, false);
  err('echo hi > .drafts', /folder/); err('echo hi >> .drafts/brick.exe', /program/);
});

test('moves check both names before notifying the desk; no cycles or orphan cwd', () => {
  const { files, out, err, prompt } = desk();
  out('mkdir a; mkdir b; echo hi > a/f; mv a/f b/g; mv b/g a; cd a; mv ../a ../c');
  assert.equal(prompt(), 'guest@sayori:~/c$');
  assert.deepEqual(out('cat g'), ['hi']);
  out('touch ../b/g; mv g ../b/y');
  assert.deepEqual(out('cat ../b/y'), ['hi']);
  err('mv ../b/y ../b/g', /exists/);
  err('mv ../b ../b/inside', /itself/);
  err('rm -r ~', /in use/); err('rm -r .', /in use/); err('rm ../b', /folder/);
  err('touch ../b/y/z', /not a directory/);
  assert.ok(files.find('b/y'));
  out('cd ..; rm -r b');
  assert.equal(files.find('b'), null);
});

test('locked ancestors, held descendants, globbing and completion cannot bypass a lock', () => {
  const { out, err, events, files, locked, complete } = desk();
  out('cd .drafts');
  for (const cmd of ['cd do_not_open', 'open do_not_open', 'ls do_not_open', 'cat do_not_open/v01.txt',
    'cat do_not_open/*', 'cp do_not_open/v02.txt a', 'echo x > do_not_open/new']) err(cmd, /permission denied/);
  assert.deepEqual(complete('cat do_not_open/v').options, []);
  assert.match(out('unlock do_not_open')[0], /is locked: permission denied/);
  err('find v01.txt', /No such/);
  locked.delete('do_not_open');
  assert.deepEqual(out('cat do_not_open/*'), SAY.oldVersions);
  assert.deepEqual(out('find v0?.txt').length, 9);
  locked.set('unsent.txt', 'not yet');
  err('cat unsent.txt', /not yet/); err('open unsent.txt', /not yet/);
  err('open 信', /not yet/);
  err('mv views_1.log nope', /^mv: cannot move 'views_1.log': 她按住了$/);
  assert.deepEqual(events.at(-1), ['say', SAY.tty.rename]);
  for (const cmd of ['rm views_1.log', 'echo hi > views_1.log', 'echo hi >> views_1.log']) err(cmd, /她按住了/);
  out('cd ~'); err('rm -r .drafts', /她按住了/);
  assert.equal(files.get('views_1.log').name, 'views_1.log');
  locked.delete('unsent.txt'); locked.set('.drafts', 'folder locked');
  for (const line of ['cat 信', 'open 1722', 'mv 信 abc', 'echo hi > unsent.txt']) err(line, /folder locked/);
  assert.deepEqual(out('unlock 信'), ['信 is locked: folder locked']);
  assert.equal(files.find('unsent.txt'), null);
});

test('limits apply before writing, including appends and copies', () => {
  const { out, err, files } = desk(createFiles([]));
  out('echo ' + '💌'.repeat(200) + ' > a');
  err('echo ' + '💌'.repeat(201) + ' > a', /200/);
  assert.deepEqual(files.find('a').lines, ['💌'.repeat(200)]);
  for (let i = 1; i < 40; i++) out('echo hi >> a');
  err('echo hi >> a', /40 lines/);
  assert.equal(files.find('a').lines.length, 40);
  for (let i = 1; i < 40; i++) out('touch f' + i);
  for (const cmd of ['touch new', 'mkdir new', 'cp a new', 'echo hi > new']) err(cmd, /40 files/);
  assert.equal(files.find('new'), null);
  out('rm f1; echo ok > new');
});

test('misses give one useful suggestion, not a process dump; Tab follows context', () => {
  const { err, out, complete } = desk();
  err('kill unsnt.txt', /no process found.*did you mean unsent.txt\?/);
  err('kill nsen', /did you mean unsent.txt\?/);
  err('kill nowhere', /no process found$/);
  err('echp x', /did you mean echo\?/);
  err('cat readm.txt', /did you mean readme.txt\?/);
  err('cd .draft', /did you mean .drafts\?/);
  err('cd date', /page/);
  err('你还在吗', new RegExp(SYSTEM.tty.notChat));
  assert.equal(complete('ech').line, 'echo');
  assert.equal(complete('cd .dr').line, 'cd .drafts/');
  assert.equal(complete('kill uns').line, 'kill unsent.txt');
  assert.equal(complete('cat .drafts/un').line, 'cat .drafts/unsent.txt');
  assert.equal(complete('cat a ｜ fo').line, 'cat a ｜ fold');
  assert.equal(complete('cat a > rea').line, 'cat a > readme.txt');
  assert.equal(complete('use pen').line, 'use pencil');
  assert.equal(complete('echo ok && style 日').line, 'echo ok && style 日历');
  assert.ok(complete('c').options.includes('chmod'));
  out('echo ok > "a b"');
  assert.deepEqual(out(complete('cat "a').line), ['ok']);
});

test('6000 seeded token sequences always return a visible answer or a shell effect', () => {
  const tokens = ('echo cat date history ls grep -n -v -w -l -a * ?.txt 9 touch mkdir cd cp mv rm -r chmod +x help whoami sudo clear exit shake flip use ' +
    'open style inspect kill ps find unlock readme.txt .drafts ~ / .. a bad her 聊天 17 0617 0 __proto__ constructor toString ; && | & > >> ｜ ； ＞').split(' ')
    .concat(['"', "'", '\\', "''", '"a b"', '　', 'a/b', '.*', 'a\\ b', 'cat a | sort', 'wc', 'rev', 'head', 'tail', 'fold']);
  let seed = 17;
  const rand = n => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n);
  for (let i = 0; i < 60; i++) {
    const { run, complete, prompt } = desk();
    for (let j = 0; j < 100; j++) {
      const line = Array.from({ length: 1 + rand(10) }, () => tokens[rand(tokens.length)]).join(' ');
      const result = run(line);
      assert.ok(result.lines.every(r => typeof r.text === 'string' && ['out', 'err'].includes(r.kind)), line);
      assert.ok(!line.trim() || result.lines.length || result.clear || result.exit || result.retype ||
        /^\s*(cd|cp|mv|touch|mkdir|rm|chmod|open|date)\b|[>＞]/.test(line), line);
      complete(line); prompt();
    }
  }
});
