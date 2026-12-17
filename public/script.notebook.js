const body = document.body;
const root = document.documentElement;

const PATH_LANG = window.SayoriI18n?.language || document.documentElement.dataset.sayoriCurrentLanguage || 'en';
const DATA_LANG = PATH_LANG === 'zh-Hans' ? 'zh' : PATH_LANG.toLowerCase();
const NOTEBOOK_UI = {
	"zh-Hans": { note: "留言纸条", tear: "撕下", tearLabel: "撕下这张留言纸条", go: "你想要去那里吗？那我帮你跳转吧", opening: "正在打开", track: "曲目来源", audioError: "音频加载失败。关闭后可重试。", paper: "纸张背面有一份未署名的副本。输入 open 0617 查看。" },
	"zh-Hant": { note: "留言紙條", tear: "撕下", tearLabel: "撕下這張留言紙條", go: "你想去那裡嗎？我帶你過去吧", opening: "正在開啟", track: "曲目來源", audioError: "音訊載入失敗。關閉後可重試。", paper: "紙張背面有一份未署名的副本。輸入 open 0617 查看。" },
	"en": { note: "Guestbook note", tear: "Tear", tearLabel: "Tear away this note", go: "Do you want to go there? I can take you.", opening: "Opening", track: "Track source", audioError: "Audio could not load. Close and try again.", paper: "An unsigned copy is on the back. Type open 0617 to read it." },
	"ja": { note: "ゲストブックのメモ", tear: "はがす", tearLabel: "このメモをはがす", go: "そこに行きたいの？ 案内するよ。", opening: "開いています：", track: "曲の出典", audioError: "音声を読み込めませんでした。閉じて再度お試しください。", paper: "裏に署名のない写しがある。open 0617 で読める。" },
	"fr": { note: "Mot du livre d’or", tear: "Détacher", tearLabel: "Détacher ce mot", go: "Tu veux y aller ? Je peux t’y emmener.", opening: "Ouverture de", track: "Source du morceau", audioError: "Échec du chargement audio. Fermez puis réessayez.", paper: "Une copie non signée est au dos. Tape open 0617 pour la lire." },
	"ko": { note: "방명록 메모", tear: "떼기", tearLabel: "이 메모 떼기", go: "거기 가고 싶어? 데려다줄게.", opening: "여는 중:", track: "곡 출처", audioError: "오디오를 불러오지 못했습니다. 닫고 다시 시도하세요.", paper: "뒷면에 서명 없는 사본이 있어. open 0617로 열어 봐." },
	"es": { note: "Nota del libro de visitas", tear: "Arrancar", tearLabel: "Arrancar esta nota", go: "¿Quieres ir? Te llevo.", opening: "Abriendo", track: "Fuente de la pista", audioError: "No se pudo cargar el audio. Cierra y vuelve a intentarlo.", paper: "Hay una copia sin firmar al dorso. Escribe open 0617 para verla." },
	"de": { note: "Gästebuchnotiz", tear: "Abreißen", tearLabel: "Diese Notiz abreißen", go: "Willst du dahin? Ich bringe dich hin.", opening: "Öffne", track: "Musikquelle", audioError: "Audio konnte nicht geladen werden. Schließe den Player und versuche es erneut.", paper: "Auf der Rückseite liegt eine unsignierte Kopie. Mit open 0617 kannst du sie lesen." },
	"pt-BR": { note: "Recado do livro de visitas", tear: "Destacar", tearLabel: "Destacar este recado", go: "Quer ir até lá? Eu te levo.", opening: "Abrindo", track: "Fonte da faixa", audioError: "O áudio não carregou. Feche e tente novamente.", paper: "Há uma cópia sem assinatura no verso. Digite open 0617 para ler." },
}[PATH_LANG];
const HOME_DATA_URL = `/assets/data/home-${DATA_LANG}.json?v=20261217-games`;
const TRUTH_DATA_URL = `/assets/data/lines-${DATA_LANG}.json?v=20261217-amiya`;

const urlParams = new URLSearchParams(window.location.search);
const musicProviderOverride = urlParams.get('music');

// Region detection: CN users get NetEase, overseas get YouTube
const IS_CN = (() => {
	if (musicProviderOverride === 'netease') return true;
	if (musicProviderOverride === 'youtube') return false;
	try {
		const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
		return tz.startsWith('Asia/Shanghai') || tz.startsWith('Asia/Chongqing') ||
			tz.startsWith('Asia/Harbin') || tz.startsWith('Asia/Urumqi') ||
			tz === 'PRC' || tz === 'Asia/Taipei' || tz === 'Asia/Hong_Kong' || tz === 'Asia/Macau';
	} catch { return PATH_LANG.startsWith('zh'); }
})();

// Music sources — official OST by Dan Salvato / Team Salvato
let MUSIC = {
	ohayouSayori: {
		youtube: 'BUWuDdfe7v4',
		netease: '523658869',
	},
	yourReality: {
		youtube: 'CAL4WMpBNs0',
		netease: '523658880',
	},
	sayoNara: {
		youtube: 'mLLlpSMnGiI',
		netease: '523658877',
	},
};

const musicBtn = document.querySelector('.music-btn');
const musicPlayer = document.getElementById('music-player');
const musicFrame = document.getElementById('music-frame');
const pianoBtn = document.getElementById('piano-btn');
const pianoPlayer = document.getElementById('piano-player');
const pianoFrame = document.getElementById('piano-frame');
const truthPlayer = document.getElementById('truth-player');
const truthFrame = document.getElementById('truth-frame');
let introOpen = document.getElementById('intro-open');
const introClose = document.getElementById('intro-close');
const introNote = document.getElementById('intro-note');
const introFrame = document.getElementById('intro-video-frame');
let introVideoLink = document.getElementById('intro-video-link');
let servicesOpen = document.getElementById('services-open');
const servicesClose = document.getElementById('services-close');
const servicesNote = document.getElementById('services-note');
let pianoNotesTimer = 0;
const cornerFold = document.querySelector('.corner-fold');
const truthLayer = document.querySelector('.truth-layer');
const terminalInput = document.getElementById('terminal-input');
const terminalOutput = document.getElementById('terminal-output');
const terminalBody = document.getElementById('terminal-body');
const dateDisplay = document.getElementById('date-display');
const weatherDisplay = document.getElementById('weather-display');
const sayoriImg = document.getElementById('sayori-img');
const sayoriDragZone = document.getElementById('sayori-drag-zone');
const glitchField = document.querySelector('.glitch-field');
const restoreField = document.querySelector('.restore-field');
const truthGlitchSlices = document.getElementById('truth-glitch-slices');
const truthCameo = document.getElementById('truth-cameo');
const pencilCanvas = document.getElementById('pencil-canvas');
const stickyNote = document.getElementById('sticky-note');
const stickyText = document.getElementById('sticky-text');
const stickerHeart = document.getElementById('sticker-heart');
const heartBurst = document.getElementById('heart-burst');
const dataStream = document.getElementById('data-stream');
const matrixCanvas = document.getElementById('matrix-canvas');
const terminalWindow = document.getElementById('terminal-window');
const terminalTitle = document.getElementById('terminal-title');
const sideNotesLayer = document.getElementById('side-notes-layer');

const reduceMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const coarsePointerQuery = window.matchMedia?.('(pointer: coarse)');

const GENERATED_BASE = '/assets/generated/';
const SAYORI_TERMINAL_IMAGES = [
	GENERATED_BASE + 'terminal-sayori-v2.webp',
	GENERATED_BASE + 'terminal-sayori-full.webp',
	GENERATED_BASE + 'terminal-sayori-wave.webp',
];

function randomFrom(list) {
	return list[Math.floor(Math.random() * list.length)];
}

let ROLE_CAMEOS = {
	sayori: {
		image: SAYORI_TERMINAL_IMAGES,
		label: 'sayori.chr',
		lines: {
			name: ["Hm? You called? I'm right here, you know.", '嗯？叫我了？我就在这里啊。'],
			chr: ["Don't read me as a file... it tickles.", '不要把我当文件来读啦...怪痒的。'],
			delete: ["...please don't. Amiya already locked this one for me.", '...请不要。Amiya 已经帮我把这个锁住了。'],
			just: ['Just Sayori. ...just me is fine, right?', 'Just Sayori。...只有我，也可以的吧？'],
			justDelete: ["No no no, please don't say that again.", '不不不，请不要再说那句话了。'],
			file: ["Reading my file? You won't find much. Just a heartbeat.", '想读我的文件？里面没什么的，只有一点心跳声。'],
		},
	},
	monika: {
		image: GENERATED_BASE + 'terminal-monika.webp',
		label: 'monika.chr',
		lines: {
			name: ["Don't call her. ...she answered from outside the page.", '不要叫她...她从纸的外面回应了。'],
			chr: ["Her file is readable, but it doesn't sit still.", '她的文件能读，但是它不肯安静下来。'],
			delete: ["Someone already tried. It came back rewritten.", '有人已经试过了。回来的时候被改写过了。'],
			just: ['Not here. This desk doesn\'t have that menu.', '这里没有的。这张书桌上没有那个选项。'],
			justDelete: ["...please don't try that again. The page goes weird.", '...请不要再试那个了。纸会变得奇怪。'],
			file: ['Opening her file leaks something into the cursor. Be careful.', '打开她的文件，光标里会漏出一些东西。要小心。'],
		},
	},
	natsuki: {
		image: GENERATED_BASE + 'terminal-natsuki.webp',
		label: 'natsuki.chr',
		lines: {
			name: ["Aw, she snapped shut before I could say hi.", '诶，她在我打招呼之前就啪地合上了。'],
			chr: ['Her file is tiny but really stuffed. ...like a cupcake?', '她的文件小小的，但是塞得满满的。...像纸杯蛋糕？'],
			delete: ['She closed before you could even press it. Phew.', '她在你按下去之前就合上了。还好。'],
			just: ['She glared at me through the screen. I think she\'s mad.', '她隔着屏幕瞪我。我觉得她生气了。'],
			justDelete: ["She bit the lock before it ran. ...don't tease her.", '她把锁咬住了，根本运行不起来。...不要逗她啦。'],
			file: ['Open it carefully. The wrapper crinkles like a manga page.', '小心地打开。包装纸像漫画书一样沙沙响。'],
		},
	},
	yuri: {
		image: GENERATED_BASE + 'terminal-yuri.webp',
		label: 'yuri.chr',
		lines: {
			name: ['She\'s quiet... but the ink isn\'t.', '她很安静...但是墨迹不是。'],
			chr: ['Her file is dense. I had to stop reading partway.', '她的文件好密。我读到一半就停下来了。'],
			delete: ['The page got staticky, but she stayed. Good.', '纸页起了静电，但是她留下来了。太好了。'],
			just: ['When you say that, the cursor starts breathing slower.', '你那样说的时候，光标就开始呼吸变慢了。'],
			justDelete: ["Her ink overflowed and stopped it. ...maybe don't.", '她的墨水溢出来挡住了。...还是不要吧。'],
			file: ['Her file smells like old paper. It\'s actually nice.', '她的文件闻起来像旧纸。其实挺好闻的。'],
		},
	},
};

let GLOBAL_CAMEOS = {
	'act 2': {
		image: GENERATED_BASE + 'terminal-monika.webp',
		label: 'act2.flag',
		tone: 'strong',
		lines: ["...you weren't supposed to bring up that word.", '...你不应该说出那个词的。'],
	},
	chr: {
		image: SAYORI_TERMINAL_IMAGES,
		label: '*.chr',
		tone: 'strong',
		lines: ["Those aren't normal save files. They're us.", '那些不是普通的存档...那些是我们。'],
	},
	file: {
		image: GENERATED_BASE + 'terminal-yuri.webp',
		label: 'file table',
		tone: 'strong',
		lines: ["The file table is messy, but you can still read the four names.", '文件表乱糟糟的，但是那四个名字还能看清。'],
	},
	void: {
		image: GENERATED_BASE + 'terminal-monika.webp',
		label: 'void',
		tone: 'strong',
		lines: ['There\'s text behind the text. ...don\'t read too far.', '文字背后还有文字。...不要看得太深。'],
	},
};

const TRANSITION = {
	collapseMs: 4200,
	restoreMs: 5200,
};
let BILIBILI_URL = 'https://space.bilibili.com/3546919890585725';
let GUESTBOOK_ENDPOINT = 'https://comments.sayori.org/';
let GUESTBOOK_PATH = '/guestbook/';
const SIDE_NOTE_MAX = 4;
const SIDE_NOTE_MOBILE_MAX = 1;
const SIDE_NOTE_MOBILE_QUERY = '(max-width: 1200px)';
const SIDE_NOTE_CACHE_KEY = `sayori-side-notes-${PATH_LANG}`;

const STICKY_QUOTES_ZH = [
	'今天也要加油哦。',
	'记得喝水。',
	'你来了呀~',
	'这里是安全的地方。',
	'偶尔休息一下也没关系。',
	'有人在看着这张纸呢。',
	'天气好的话出去走走吧。',
	'不要忘记吃早饭。',
];

const STICKY_QUOTES_EN = [
	'Cheer up today!',
	'Remember to drink water.',
	"You're here~",
	'This is a safe place.',
	"It's okay to rest sometimes.",
	'Someone is reading this paper.',
	'Go for a walk if the weather is nice.',
	"Don't forget breakfast.",
];

let STICKY_QUOTES = PATH_LANG.startsWith('zh') ? STICKY_QUOTES_ZH : STICKY_QUOTES_EN;

let currentLayer = 'dream';
let locked = false;
let homeData = null;
let cmdData = null;
let cmdDataPromise = null;
let matrixActive = false;
let matrixRaf = 0;
let sideNotePool = [];
const tornSideNoteKeys = new Set();
const surfaceHideJobs = new WeakMap();

const periods = ['morning', 'day', 'dusk', 'night', 'late'];
const periodKey = 'amiya-tod';
const amiyaCameo = { image: GENERATED_BASE + 'terminal-amiya.webp', label: 'amiya.chr' };
let paperWindow, mirror, badge, lastCommand, finishUndo, finishMeet, meetTimer;

let period;
try {
	if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') period = sessionStorage.getItem(periodKey);
} catch { /* Storage is optional. */ }
setPeriod(periods.includes(period) ? period : 'auto');
initDate();
runWhenIdle(initWeather, 1800);
loadHomeData().finally(() => {
	// Project 34 assigns its six lines by the original entry order.
	const games = document.querySelector('.entries a[href="https://game.sayori.org/"]');
	if (games && urlParams.get('paper') === '0617') {
		const showGames = show => {
			if (show) servicesOpen.before(games);
			else games.remove();
			document.querySelectorAll('.entries .entry-num').forEach((num, i) => {
				num.textContent = String(i + 1).padStart(2, '0');
			});
		};
		showGames(false);
		window.addEventListener('p34:normal-return', () => showGames(true));
		window.addEventListener('p34:entry-error', () => showGames(true));
		window.addEventListener('popstate', () => showGames(new URLSearchParams(location.search).get('paper') !== '0617'));
	}
	window.SayoriI18n?.ready?.();
	initDreamInteractions();
	initSideNotes();
	document.body.dataset.surfaceReady = "true";
	window.dispatchEvent(new Event("sayori:surface-ready"));
});

musicBtn?.addEventListener('click', () => toggleMusicPlayer(musicPlayer, musicFrame, MUSIC.ohayouSayori, musicBtn, {
	hidden: true,
	revealOnRepeat: true,
}));
pianoBtn?.addEventListener('click', () => toggleMusicPlayer(pianoPlayer, pianoFrame, MUSIC.yourReality, pianoBtn, {
	hidden: true,
	revealOnRepeat: true,
	notes: true,
}));
bindSurfaceHandlers();
introClose?.addEventListener('click', () => closeIntroNote());
servicesClose?.addEventListener('click', () => closeServicesNote());
document.addEventListener('pointerdown', (e) => {
	const activeNote = getActiveSurfaceNote();
	if (!activeNote) return;
	if (activeNote.note.contains(e.target)) return;
	if (activeNote.openButton?.contains?.(e.target)) return;
	activeNote.close({ restoreFocus: false });
});

// Amiya sticker: only the visible drawing area should start a drag.
(() => {
	if (!sayoriImg || !sayoriDragZone) return;
	let dragging = false;
	let startX = 0, startY = 0, origLeft = 0, origTop = 0;

	const startDrag = (e) => {
		if (currentLayer !== 'dream') return;
		dragging = true;
		sayoriImg.classList.add('is-dragging');
		try {
			sayoriDragZone.setPointerCapture?.(e.pointerId);
		} catch {
			// Some synthetic or older pointer paths cannot be captured; document listeners still finish the drag.
		}
		const rect = sayoriImg.getBoundingClientRect();
		const parentRect = sayoriImg.offsetParent.getBoundingClientRect();
		origLeft = rect.left - parentRect.left;
		origTop = rect.top - parentRect.top;
		startX = e.clientX;
		startY = e.clientY;
		e.preventDefault();
	};

	const moveDrag = (e) => {
		if (!dragging) return;
		const dx = e.clientX - startX;
		const dy = e.clientY - startY;
		sayoriImg.style.left = `${origLeft + dx}px`;
		sayoriImg.style.top = `${origTop + dy}px`;
		sayoriImg.style.right = 'auto';
		sayoriImg.style.bottom = 'auto';
	};

	const stopDrag = () => {
		if (!dragging) return;
		dragging = false;
		sayoriImg.classList.remove('is-dragging');
	};

	sayoriDragZone.addEventListener('pointerdown', startDrag);
	sayoriDragZone.addEventListener('pointercancel', stopDrag);
	document.addEventListener('pointermove', moveDrag);
	document.addEventListener('pointerup', stopDrag);
	document.addEventListener('pointercancel', stopDrag);
})();

cornerFold?.addEventListener('click', () => {
	if (new URLSearchParams(location.search).get('paper') === '0617') { window.dispatchEvent(new Event('p34:fold')); return; }
	if (locked || currentLayer !== 'dream') return;
	collapseToTruth();
});

terminalInput?.addEventListener('keydown', (e) => {
	if (e.key !== 'Enter') return;
	const raw = terminalInput.value.trim();
	terminalInput.value = '';
	if (!raw) return;
	handleCommand(raw);
});

document.addEventListener('keydown', (e) => {
	if (currentLayer !== 'truth') return;
	if (e.key === 'Escape' && !badge?.matches(':popover-open')) closeMirror();
	if (document.activeElement !== terminalInput && terminalInput && !locked) {
		if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
			terminalInput.focus();
		}
	}
});

truthLayer?.addEventListener('click', (e) => {
	if (currentLayer !== 'truth') return;
	const tag = (e.target?.tagName || '').toLowerCase();
	if (tag === 'button' || tag === 'a' || tag === 'input' || tag === 'iframe') return;
	if (e.target?.closest?.('.music-panel')) return;
	terminalInput?.focus();
});

terminalWindow?.querySelector('.dot-close')?.addEventListener('click', () => {
	if (locked || currentLayer !== 'truth') return;
	appendOutput(cmdData?.terminal?.closeMessage || (PATH_LANG.startsWith('zh') ? '正在关闭终端...' : 'Closing terminal...'), 'muted');
	setTimeout(restoreDream, 600);
});

terminalWindow?.querySelector('.dot-minimize')?.addEventListener('click', () => {
	if (locked || currentLayer !== 'truth') return;
	terminalWindow.classList.add('is-minimized');
	setTimeout(() => {
		terminalWindow.classList.remove('is-minimized');
		restoreDream();
	}, 700);
});

initTerminalDrag();
initializeSurfaceNoteState();

// ========== AUDIO CONTEXT (for Web Audio transition SFX) ==========

let audioCtx = null;
function getAudioCtx() {
	if (!audioCtx) {
		try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
	}
	if (audioCtx?.state === 'suspended') audioCtx.resume();
	return audioCtx;
}

function playGlitchSfx(durationMs) {
	const ctx = getAudioCtx();
	if (!ctx) return;
	const duration = Math.min(durationMs / 1000, 5);
	const now = ctx.currentTime;

	const bufferSize = Math.floor(ctx.sampleRate * duration);
	const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
	const data = noiseBuffer.getChannelData(0);
	for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
	const noise = ctx.createBufferSource();
	noise.buffer = noiseBuffer;

	const filter = ctx.createBiquadFilter();
	filter.type = 'bandpass';
	filter.frequency.setValueAtTime(2200, now);
	filter.frequency.exponentialRampToValueAtTime(140, now + duration);
	filter.Q.value = 4;

	const gain = ctx.createGain();
	gain.gain.setValueAtTime(0, now);
	gain.gain.linearRampToValueAtTime(0.18, now + 0.05);
	gain.gain.linearRampToValueAtTime(0.12, now + duration * 0.5);
	gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

	noise.connect(filter);
	filter.connect(gain);
	gain.connect(ctx.destination);
	noise.start(now);
	noise.stop(now + duration);

	const rumble = ctx.createOscillator();
	rumble.type = 'sawtooth';
	rumble.frequency.setValueAtTime(70, now);
	rumble.frequency.linearRampToValueAtTime(38, now + duration);
	const rumbleGain = ctx.createGain();
	rumbleGain.gain.setValueAtTime(0.07, now);
	rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
	rumble.connect(rumbleGain);
	rumbleGain.connect(ctx.destination);
	rumble.start(now);
	rumble.stop(now + duration);
}

function playRestoreSfx(durationMs) {
	const ctx = getAudioCtx();
	if (!ctx) return;
	const duration = Math.min(durationMs / 1000, 6);
	const now = ctx.currentTime;
	[330, 440, 660].forEach((freq, i) => {
		const osc = ctx.createOscillator();
		osc.type = 'sine';
		osc.frequency.setValueAtTime(freq, now);
		const gain = ctx.createGain();
		gain.gain.setValueAtTime(0, now + i * 0.18);
		gain.gain.linearRampToValueAtTime(0.07, now + i * 0.18 + 0.25);
		gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now + i * 0.18);
		osc.stop(now + duration);
	});
}

// ========== MUSIC PLAYER (region-aware) ==========

function buildPlayerSrc(track) {
	if (IS_CN && track.netease) {
		return `https://music.163.com/outchain/player?type=2&id=${track.netease}&auto=1&height=66`;
	}
	if (track.youtube) {
		const origin = encodeURIComponent(location.origin);
		return `https://www.youtube-nocookie.com/embed/${track.youtube}?autoplay=1&playsinline=1&enablejsapi=1&origin=${origin}&rel=0&modestbranding=1`;
	}
	return '';
}

function isPlayerHidden(playerEl) {
	return playerEl?.classList.contains('is-hidden-player');
}

function toggleMusicPlayer(playerEl, frameEl, track, btn, opts = {}) {
	if (!playerEl || !frameEl || !track) return;
	const isOpen = playerEl.classList.contains('is-open');
	if (isOpen) {
		if (opts.revealOnRepeat && isPlayerHidden(playerEl)) {
			revealMusicPlayer(playerEl, btn);
			return;
		}
		closeMusicPlayer(playerEl, frameEl, btn);
		return;
	}
	if (!opts.keepOthers) closeOtherPlayers(playerEl);
	const src = track.audio || buildPlayerSrc(track);
	if (!src) return;
	playerEl.classList.toggle('is-netease', IS_CN && Boolean(track.netease));
	playerEl.classList.toggle('is-hidden-player', opts.hidden === true);
	playerEl.dataset.provider = IS_CN && track.netease ? 'netease' : 'youtube';
	frameEl.allow = 'autoplay; encrypted-media';
	if (track.audio) {
		frameEl.hidden = true;
		let audio = playerEl.querySelector('audio');
		if (!audio) {
			audio = document.createElement('audio'); audio.controls = true; audio.loop = true; audio.preload = 'none'; audio.volume = .22;
			const credit = document.createElement('p'); credit.className = 'trace-music-credit';
			credit.append(`${track.title} — Kevin MacLeod · `);
			const license = document.createElement('a'); license.href = 'https://creativecommons.org/licenses/by/4.0/'; license.target = '_blank'; license.rel = 'noopener'; license.textContent = 'CC BY 4.0';
			const source = document.createElement('a'); source.href = `https://incompetech.com/music/royalty-free/index.html?isrc=${track.isrc}`; source.target = '_blank'; source.rel = 'noopener'; source.textContent = NOTEBOOK_UI.track;
			credit.append(license,' · ',source); playerEl.append(audio,credit);
			audio.addEventListener('error',() => { credit.textContent = NOTEBOOK_UI.audioError; revealMusicPlayer(playerEl,btn); });
		}
		audio.src = src;
		playerEl.classList.add('trace-audio');
		audio.play().catch(() => { revealMusicPlayer(playerEl,btn); audio.focus(); });
	} else frameEl.src = src;
	playerEl.hidden = false;
	if (opts.hidden) {
		playerEl.setAttribute('inert', '');
	} else {
		playerEl.removeAttribute('inert');
	}
	playerEl.classList.add('is-open');
	btn?.classList.add('is-playing');
	if (opts.notes) startPianoNotes();
	if (opts.hidden) announceHiddenPlayer(btn);
	if (opts.autoRevealDelayMs) {
		window.setTimeout(() => {
			if (playerEl.classList.contains('is-open') && isPlayerHidden(playerEl)) revealMusicPlayer(playerEl, btn);
		}, opts.autoRevealDelayMs);
	}
}

function revealMusicPlayer(playerEl, btn) {
	playerEl.classList.remove('is-hidden-player');
	playerEl.removeAttribute('inert');
	btn?.classList.add('is-player-visible');
	if (btn === pianoBtn) stopPianoNotes();
}

function closeMusicPlayer(playerEl, frameEl, btn) {
	if (!playerEl || !frameEl) return;
	if (playerEl.classList.contains('is-open')) {
		const audio = playerEl.querySelector('audio');
		if (audio) { audio.pause(); audio.currentTime = 0; }
		playerEl.classList.remove('is-open');
		frameEl.src = 'about:blank';
		playerEl.hidden = true;
		playerEl.setAttribute('inert', '');
		btn?.classList.remove('is-playing');
		btn?.classList.remove('is-player-visible');
		playerEl.classList.remove('is-hidden-player');
		if (btn === pianoBtn) stopPianoNotes();
	}
}

function closeOtherPlayers(except) {
	if (musicPlayer && musicPlayer !== except) closeMusicPlayer(musicPlayer, musicFrame, musicBtn);
	if (pianoPlayer && pianoPlayer !== except) closeMusicPlayer(pianoPlayer, pianoFrame, pianoBtn);
}

function closeAllMusic() {
	closeMusicPlayer(musicPlayer, musicFrame, musicBtn);
	closeMusicPlayer(pianoPlayer, pianoFrame, pianoBtn);
	closeMusicPlayer(truthPlayer, truthFrame);
}

function startTruthMusic() {
	if (new URLSearchParams(location.search).get('paper') === '0617') return;
	toggleMusicPlayer(truthPlayer, truthFrame, MUSIC.sayoNara, null, { hidden: true, keepOthers: true });
}

function stopTruthMusic() {
	closeMusicPlayer(truthPlayer, truthFrame);
}

function announceHiddenPlayer(btn) {
	if (!btn) return;
	btn.classList.add('is-hidden-audio');
	window.setTimeout(() => btn.classList.remove('is-hidden-audio'), 1500);
}

function startPianoNotes() {
	if (!pianoBtn || prefersReducedMotion()) return;
	spawnPianoNote();
	window.clearInterval(pianoNotesTimer);
	pianoNotesTimer = window.setInterval(spawnPianoNote, 520);
}

function stopPianoNotes() {
	window.clearInterval(pianoNotesTimer);
	pianoNotesTimer = 0;
}

function spawnPianoNote() {
	if (!pianoBtn || !pianoBtn.classList.contains('is-playing')) return;
	const note = document.createElement('span');
	const symbols = ['♪', '♫', '♬', '♩'];
	note.className = 'floating-note';
	note.textContent = symbols[Math.floor(Math.random() * symbols.length)];
	note.style.setProperty('--note-x', `${((Math.random() - 0.5) * 56).toFixed(1)}px`);
	note.style.setProperty('--note-y', `${(-58 - Math.random() * 58).toFixed(1)}px`);
	note.style.setProperty('--note-r', `${((Math.random() - 0.5) * 38).toFixed(0)}deg`);
	note.style.setProperty('--note-s', `${(0.85 + Math.random() * 0.45).toFixed(2)}`);
	note.style.setProperty('--note-delay', `${(Math.random() * 0.1).toFixed(2)}s`);
	pianoBtn.append(note);
	setTimeout(() => note.remove(), 1500);
}

// ========== OBSIDIAN-MANAGED SURFACE ==========

async function loadHomeData() {
	try {
		const res = await fetch(HOME_DATA_URL, { cache: 'default' });
		if (!res.ok) return;
		homeData = await res.json();
		applyHomeData(homeData);
	} catch (error) {
		console.info('[home-config] skipped');
	}
}

function applyHomeData(config) {
	if (!config || typeof config !== 'object') return;
	applyMetaConfig(config.meta);
	applyMusicConfig(config.music);
	applyLinkConfig(config.links);
	applySurfaceConfig(config.surface);
	applyIntroConfig(config.intro);
	applyServicesConfig(config.services);
	bindSurfaceHandlers();
}

function applyMetaConfig(meta) {
	if (!meta || typeof meta !== 'object') return;
	if (typeof meta.title === 'string' && meta.title.trim()) document.title = meta.title;
	setMeta('description', meta.description);
	setMeta('theme-color', meta.themeColor, 'name');
}

function setMeta(key, value, attr = 'name') {
	if (typeof value !== 'string' || !value.trim()) return;
	let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
	if (!tag) {
		tag = document.createElement('meta');
		tag.setAttribute(attr, key);
		document.head.append(tag);
	}
	tag.setAttribute('content', value);
}

function applyMusicConfig(music) {
	if (!music || typeof music !== 'object') return;
	if (isPlainObject(music.tracks)) {
		MUSIC = mergePlain(MUSIC, music.tracks);
	}
	setText(document.querySelector('.music-label'), music.buttonLabel);
	setAttr(musicBtn, 'aria-label', music.ariaLabel);
	setAttr(pianoBtn, 'aria-label', music.pianoAriaLabel);
}

function applyLinkConfig(links) {
	if (!links || typeof links !== 'object') return;
	if (typeof links.bilibili === 'string' && links.bilibili.trim()) BILIBILI_URL = links.bilibili;
	if (typeof links.guestbookEndpoint === 'string' && links.guestbookEndpoint.trim()) GUESTBOOK_ENDPOINT = links.guestbookEndpoint;
	if (typeof links.guestbookPath === 'string' && links.guestbookPath.trim()) GUESTBOOK_PATH = links.guestbookPath;
}

function applySurfaceConfig(surface) {
	if (!surface || typeof surface !== 'object') return;
	setText(document.querySelector('.title-text'), surface.title);
	setText(document.querySelector('.margin-text'), surface.marginNote);
	setText(document.querySelector('.fan-notice'), surface.footerNotice);
	setText(document.querySelector('.fold-hint'), surface.foldHint);
	setAttr(cornerFold, 'aria-label', surface.foldAriaLabel);
	setAttr(stickerHeart, 'aria-label', surface.heartAriaLabel);
	if (Array.isArray(surface.stickyQuotes) && surface.stickyQuotes.length) {
		STICKY_QUOTES = surface.stickyQuotes.filter((item) => typeof item === 'string' && item.trim());
	}
	renderEntries(surface.entries, surface.entryAriaLabel);
	renderPageVersion(surface.languageLink, surface.version);
}

function renderEntries(entries, ariaLabel) {
	const nav = document.querySelector('.entries');
	if (!nav || !Array.isArray(entries) || !entries.length) return;
	nav.replaceChildren();
	if (typeof ariaLabel === 'string' && ariaLabel.trim()) nav.setAttribute('aria-label', ariaLabel);
	for (const entry of entries) {
		const node = createEntryNode(entry);
		if (node) nav.append(node);
	}
	servicesOpen = document.getElementById('services-open');
	introOpen = document.getElementById('intro-open');
	bindSurfaceHandlers();
}

function createEntryNode(entry) {
	if (!entry || typeof entry !== 'object') return null;
	const isButton = entry.action === 'intro' || entry.action === 'services';
	const node = isButton ? document.createElement('button') : document.createElement('a');
	node.className = 'entry';
	if (isButton) {
		node.type = 'button';
		const actionMap = {
			intro: ['intro-entry', 'intro-open', 'intro-note'],
			services: ['services-entry', 'services-open', 'services-note'],
		};
		const [className, id, controls] = actionMap[entry.action] || actionMap.services;
		node.classList.add('entry-button', className);
		node.id = id;
		node.setAttribute('aria-controls', controls);
		node.setAttribute('aria-expanded', 'false');
	} else {
		node.href = localizedHref(entry.href);
		if (entry.external) {
			node.target = '_blank';
			node.rel = 'noopener';
		}
	}

	const num = document.createElement('span');
	num.className = 'entry-num';
	num.textContent = entry.num || '';
	const bodyEl = document.createElement('span');
	bodyEl.className = 'entry-body';
	const title = document.createElement('span');
	title.className = 'entry-title';
	title.textContent = entry.title || '';
	const desc = document.createElement('span');
	desc.className = 'entry-desc';
	desc.textContent = entry.desc || '';
	bodyEl.append(title, desc);
	const arrow = document.createElement('span');
	arrow.className = 'entry-arrow';
	arrow.setAttribute('aria-hidden', 'true');
	arrow.textContent = isButton ? '↓' : '→';
	const underline = document.createElement('span');
	underline.className = 'entry-underline';
	underline.setAttribute('aria-hidden', 'true');
	node.append(num, bodyEl, arrow, underline);
	return node;
}

function renderPageVersion(languageLink, version) {
	const wrap = document.querySelector('.page-ver');
	if (!wrap) return;
	wrap.replaceChildren();
	const select = window.SayoriI18n?.createSelect?.();
	if (select) wrap.append(select);
	if (version) {
		if (wrap.childNodes.length) wrap.append(' · ');
		wrap.append(version);
	}
}

function applyIntroConfig(intro) {
	if (!intro || typeof intro !== 'object' || !introNote) return;
	setAttr(introNote, 'aria-label', intro.ariaLabel);
	setText(introNote.querySelector('.profile-back'), intro.backLabel);
	setAttr(introNote.querySelector('.profile-back'), 'aria-label', intro.backAriaLabel);
	setText(introNote.querySelector('.intro-head .profile-kicker'), intro.kicker);
	setText(introNote.querySelector('.intro-head h2'), intro.title);
	setText(introNote.querySelector('.intro-head p:not(.profile-kicker)'), intro.intro);
	setAttr(introFrame, 'title', intro.videoTitle);
	setAttr(introFrame, 'data-src', intro.embedUrl);
	introVideoLink = document.getElementById('intro-video-link');
	if (introVideoLink) {
		introVideoLink.href = safeHref(intro.videoUrl);
		setText(introVideoLink, intro.openLabel);
	}
}

function applyServicesConfig(services) {
	if (!services || typeof services !== 'object' || !servicesNote) return;
	setAttr(servicesNote, 'aria-label', services.ariaLabel);
	setText(servicesNote.querySelector('.profile-back'), services.backLabel);
	setAttr(servicesNote.querySelector('.profile-back'), 'aria-label', services.backAriaLabel);
	setText(servicesNote.querySelector('.services-head .profile-kicker'), services.kicker);
	setText(servicesNote.querySelector('.services-head h2'), services.title);
	setText(servicesNote.querySelector('.services-head p:not(.profile-kicker)'), services.intro);
	renderServicesBoard(services.items);
	setText(servicesNote.querySelector('.services-footnote'), services.footnote);
}

function renderServicesBoard(items) {
	const wrap = servicesNote?.querySelector('.services-board');
	if (!wrap || !Array.isArray(items) || !items.length) return;
	wrap.replaceChildren();
	for (const item of items) {
		if (!item?.href) continue;
		const link = document.createElement('a');
		link.className = 'service-note service-note-large';
		link.href = localizedHref(item.href);
		if (item.external !== false) {
			link.target = '_blank';
			link.rel = 'noopener';
		}
		const index = document.createElement('span');
		index.className = 'service-index';
		index.textContent = item.index || '';
		const title = document.createElement('strong');
		title.textContent = item.title || '';
		const desc = document.createElement('em');
		desc.textContent = item.desc || '';
		link.append(index, title, desc);
		wrap.append(link);
	}
}

function bindSurfaceHandlers() {
	introOpen = document.getElementById('intro-open');
	servicesOpen = document.getElementById('services-open');
	if (introOpen) introOpen.onclick = () => openIntroNote();
	if (servicesOpen) servicesOpen.onclick = () => openServicesNote();
}

function setText(node, value) {
	if (!node || typeof value !== 'string') return;
	node.textContent = value;
}

function setAttr(node, attr, value) {
	if (!node || typeof value !== 'string' || !value.trim()) return;
	node.setAttribute(attr, value);
}

function localizedHref(value) {
	const safe = safeHref(value);
	if (!safe) return '#';
	try {
		const target = new URL(safe, window.location.href);
		const blog = target.hostname === 'blog.sayori.org';
		if (!blog && target.hostname !== 'sayori.org' && target.origin !== location.origin) return safe;
		if (blog && target.pathname !== '/') return safe;
		target.pathname = window.SayoriI18n.localizedPath(target.pathname, PATH_LANG);
		return target.href;
	} catch { return safe; }
}

function safeHref(value) {
	if (typeof value !== 'string' || !value.trim()) return '#';
	const trimmed = value.trim();
	if (/^(https?:|mailto:|\/|\.\/|\.\.\/|#)/i.test(trimmed)) return trimmed;
	return '#';
}

function parseTerminalUrl(value) {
	if (typeof value !== 'string') return null;
	const trimmed = value.trim();
	if (!trimmed || trimmed.startsWith('/') || /\s/.test(trimmed)) return null;

	let candidate = trimmed;
	const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(candidate);
	if (hasScheme && !/^https?:\/\//i.test(candidate)) return null;
	if (!hasScheme) {
		if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d{2,5})?(?:[/?#].*)?$/i.test(candidate)) return null;
		candidate = `https://${candidate}`;
	}

	try {
		const parsed = new URL(candidate);
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
		if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
		return parsed.href;
	} catch {
		return null;
	}
}

function isPlainObject(value) {
	return value && typeof value === 'object' && !Array.isArray(value);
}

function mergePlain(base, override) {
	const result = { ...base };
	for (const [key, value] of Object.entries(override)) {
		if (isPlainObject(value) && isPlainObject(base[key])) {
			result[key] = { ...base[key], ...value };
		} else {
			result[key] = value;
		}
	}
	return result;
}

function openIntroNote() {
	if (!introNote || currentLayer !== 'dream') return;
	closeServicesNote({ restoreFocus: false });
	showSurfaceNote(introNote, 'intro-open');
	introOpen?.setAttribute('aria-expanded', 'true');
	if (introFrame && (!introFrame.src || introFrame.src === 'about:blank')) introFrame.src = introFrame.dataset.src || '';
	window.setTimeout(() => introNote.querySelector('.profile-back')?.focus({ preventScroll: true }), 380);
}

function closeIntroNote(opts = {}) {
	if (!introNote) return;
	hideSurfaceNote(introNote, 'intro-open');
	introOpen?.setAttribute('aria-expanded', 'false');
	if (introFrame) introFrame.src = 'about:blank';
	if (opts.restoreFocus !== false) introOpen?.focus({ preventScroll: true });
}

function openServicesNote() {
	if (!servicesNote || currentLayer !== 'dream') return;
	closeIntroNote({ restoreFocus: false });
	showSurfaceNote(servicesNote, 'services-open');
	servicesOpen?.setAttribute('aria-expanded', 'true');
	window.setTimeout(() => servicesNote.querySelector('.profile-back')?.focus({ preventScroll: true }), 380);
}

function closeServicesNote(opts = {}) {
	if (!servicesNote) return;
	hideSurfaceNote(servicesNote, 'services-open');
	servicesOpen?.setAttribute('aria-expanded', 'false');
	if (opts.restoreFocus !== false) servicesOpen?.focus({ preventScroll: true });
}

function initializeSurfaceNoteState() {
	[introNote, servicesNote].forEach((note) => setSurfaceNoteVisible(note, false));
}

function setSurfaceNoteVisible(note, visible) {
	if (!note) return;
	note.hidden = !visible;
	if (visible) {
		note.removeAttribute('inert');
	} else {
		note.setAttribute('inert', '');
	}
}

function showSurfaceNote(note, openClass) {
	if (!note) return;
	const pending = surfaceHideJobs.get(note);
	if (pending) {
		window.clearTimeout(pending.timer);
		surfaceHideJobs.delete(note);
	}
	note.hidden = false;
	note.removeAttribute('inert');
	// Let the closed transform/opacity apply before adding the open class.
	note.getBoundingClientRect();
	body.classList.add(openClass);
	note.onscroll = () => {
		const range = note.scrollHeight - note.clientHeight;
		if (range > 0) note.style.setProperty('--pull-y', (note.scrollTop + 16 + (note.clientHeight - 52) * note.scrollTop / range) + 'px');
	};
	note.onscroll();
}

function hideSurfaceNote(note, openClass) {
	if (!note) return;
	body.classList.remove(openClass);
	note.setAttribute('inert', '');
	if (note.hidden) return;
	const token = Symbol(openClass);
	const finish = () => {
		if (surfaceHideJobs.get(note)?.token !== token) return;
		note.hidden = true;
		surfaceHideJobs.delete(note);
	};
	const timer = window.setTimeout(finish, 720);
	surfaceHideJobs.set(note, { timer, token });
	note.addEventListener('transitionend', (event) => {
		if (event.target !== note || event.propertyName !== 'transform') return;
		window.clearTimeout(timer);
		finish();
	}, { once: true });
}

function getActiveSurfaceNote() {
	if (body.classList.contains('intro-open') && introNote) {
		return { note: introNote, openButton: introOpen, close: closeIntroNote };
	}
	if (body.classList.contains('services-open') && servicesNote) {
		return { note: servicesNote, openButton: servicesOpen, close: closeServicesNote };
	}
	return null;
}


// ========== COLLAPSE / RESTORE ==========

async function collapseToTruth() {
	locked = true;
	currentLayer = 'transition';
	closeIntroNote({ restoreFocus: false });
	closeServicesNote({ restoreFocus: false });
	closeAllMusic();
	startTruthMusic();

	if (paperWindow && !paperWindow.hidden) paperWindow.querySelector('button').click();
	document.querySelector('.desk-surface').inert = true;
	const durMs = prefersReducedMotion() ? 0 : TRANSITION.collapseMs;
	setCssTimeMs('--collapse-ms', durMs);
	setCssTimeMs('--glitch-ms', Math.round(durMs * 0.6));
	if (durMs) {
		playGlitchSfx(durMs);
		body.classList.add('is-collapsing', 'is-shaking');
		spawnGlitchBits(180, durMs);
		setTimeout(() => body.classList.remove('is-shaking'), 420);
		setTimeout(spawnSecondShake, Math.round(durMs * 0.45));
		setTimeout(spawnSecondShake, Math.round(durMs * 0.75));
	}

	setTimeout(() => {
		truthLayer?.removeAttribute('hidden');
		requestAnimationFrame(() => {
			body.classList.add('is-truth');
			body.classList.remove('is-collapsing');
			currentLayer = 'truth';
			locked = false;
			glitchField?.replaceChildren();
			loadCmdData().finally(() => initTerminal());
			spawnTruthSlices();
			spawnDataStream();
		});
	}, durMs);
}

async function restoreDream() {
	if (locked || currentLayer !== 'truth') return;
	locked = true;
	currentLayer = 'transition';
	stopMatrix();
	stopTruthMusic();

	closeMirror();
	badge?.hidePopover();
	clearTimeout(meetTimer);
	finishMeet = null;
	finishUndo?.();
	truthLayer.inert = true;
	const durMs = prefersReducedMotion() ? 0 : TRANSITION.restoreMs;
	setCssTimeMs('--restore-ms', durMs);
	if (durMs) {
		playRestoreSfx(durMs);
		body.classList.add('is-restoring');
		spawnPaperShards(90, durMs);
	}
	body.classList.remove('is-truth');
	body.className = body.className.replace(/theme-\w+/g, '').trim();

	setTimeout(() => {
		body.classList.remove('is-restoring');
		truthLayer?.setAttribute('hidden', '');
		truthLayer.inert = false;
		restoreField?.querySelectorAll('.paper-shard').forEach((n) => n.remove());
		dataStream?.replaceChildren();
		resetTerminalPosition();
		document.querySelector('.desk-surface').inert = false;
		cornerFold.focus({ preventScroll: true });
		currentLayer = 'dream';
		locked = false;
	}, durMs);
}

function spawnSecondShake() {
	body.classList.add('is-shaking');
	setTimeout(() => body.classList.remove('is-shaking'), 360);
}

function spawnGlitchBits(count, totalMs) {
	if (!glitchField) return;
	glitchField.replaceChildren();
	const colors = ['#ffffff', '#ff4f86', '#75e7ff', '#9dffbd', '#ffd278', '#11161c'];
	const frag = document.createDocumentFragment();
	for (let i = 0; i < count; i += 1) {
		const bit = document.createElement('i');
		bit.className = 'glitch-bit';
		bit.style.setProperty('--x', `${Math.random() * 100}%`);
		bit.style.setProperty('--y', `${Math.random() * 100}%`);
		bit.style.setProperty('--dx', `${(Math.random() - 0.5) * 60}rem`);
		bit.style.setProperty('--dy', `${(Math.random() - 0.5) * 40}rem`);
		bit.style.setProperty('--s', `${Math.random() * 0.9 + 0.22}rem`);
		bit.style.setProperty('--d', `${Math.random() * (totalMs * 0.4) / 1000}s`);
		bit.style.setProperty('--c', colors[i % colors.length]);
		frag.append(bit);
	}
	glitchField.append(frag);
	setTimeout(() => glitchField.replaceChildren(), totalMs + 400);
}

function spawnPaperShards(count, totalMs) {
	if (!restoreField) return;
	restoreField.querySelectorAll('.paper-shard').forEach((n) => n.remove());
	const frag = document.createDocumentFragment();
	for (let i = 0; i < count; i += 1) {
		const shard = document.createElement('i');
		shard.className = 'paper-shard';
		const angle = Math.random() * Math.PI * 2;
		const dist = 40 + Math.random() * 50;
		const sx = Math.cos(angle) * dist;
		const sy = Math.sin(angle) * dist;
		const w = 0.6 + Math.random() * 2.4;
		const h = 0.2 + Math.random() * 0.7;
		const rot = (Math.random() - 0.5) * 240;
		shard.style.setProperty('--sx', `${sx.toFixed(2)}vmax`);
		shard.style.setProperty('--sy', `${sy.toFixed(2)}vmax`);
		shard.style.setProperty('--sr', `${rot.toFixed(0)}deg`);
		shard.style.setProperty('--sx-soft', `${(sx * 0.15).toFixed(2)}vmax`);
		shard.style.setProperty('--sy-soft', `${(sy * 0.15).toFixed(2)}vmax`);
		shard.style.setProperty('--sr-soft', `${(rot * 0.2).toFixed(0)}deg`);
		shard.style.setProperty('--ss', `${(0.7 + Math.random() * 0.6).toFixed(2)}`);
		shard.style.setProperty('--d', `${(Math.random() * 0.4).toFixed(2)}s`);
		shard.style.width = `${w.toFixed(2)}rem`;
		shard.style.height = `${h.toFixed(2)}rem`;
		shard.style.marginLeft = `${-w / 2}rem`;
		shard.style.marginTop = `${-h / 2}rem`;
		frag.append(shard);
	}
	restoreField.append(frag);
}

// ========== MOTION / PARTICLES ==========

function prefersReducedMotion() {
	return reduceMotionQuery?.matches === true;
}

function spawnTruthSlices() {
	if (!truthGlitchSlices || prefersReducedMotion()) return;
	const count = coarsePointerQuery?.matches ? 5 : 9;
	const colors = ['rgba(117,231,255,0.35)', 'rgba(255,79,134,0.32)', 'rgba(154,255,187,0.2)'];
	const frag = document.createDocumentFragment();
	for (let i = 0; i < count; i += 1) {
		const slice = document.createElement('i');
		slice.className = 'truth-slice';
		slice.style.setProperty('--y', `${(Math.random() * 100).toFixed(2)}%`);
		slice.style.setProperty('--h', `${(0.18 + Math.random() * 0.55).toFixed(2)}rem`);
		slice.style.setProperty('--x', `${((Math.random() - 0.5) * 3).toFixed(2)}rem`);
		slice.style.setProperty('--x-soft-a', `${((Math.random() - 0.5) * 1.1).toFixed(2)}rem`);
		slice.style.setProperty('--x-soft-b', `${((Math.random() - 0.5) * 1.8).toFixed(2)}rem`);
		slice.style.setProperty('--c', colors[i % colors.length]);
		slice.style.setProperty('--dur', `${(5.5 + Math.random() * 6).toFixed(2)}s`);
		slice.style.setProperty('--delay', `${(-Math.random() * 8).toFixed(2)}s`);
		frag.append(slice);
	}
	truthGlitchSlices.replaceChildren(frag);
}

function spawnDataStream() {
	if (!dataStream || prefersReducedMotion()) return;
	dataStream.replaceChildren();
	const chars = '01アイウエオカキクケコ♦♠♣♥';
	const count = coarsePointerQuery?.matches ? 18 : 35;
	const colors = ['rgba(117,231,255,0.7)', 'rgba(154,255,187,0.6)', 'rgba(255,79,134,0.5)', 'rgba(255,210,120,0.5)'];
	const frag = document.createDocumentFragment();
	for (let i = 0; i < count; i += 1) {
		const bit = document.createElement('span');
		bit.className = 'data-bit';
		bit.textContent = chars[Math.floor(Math.random() * chars.length)];
		bit.style.setProperty('--x', `${(Math.random() * 100).toFixed(2)}%`);
		bit.style.setProperty('--size', `${(0.6 + Math.random() * 0.5).toFixed(2)}rem`);
		bit.style.setProperty('--c', colors[Math.floor(Math.random() * colors.length)]);
		bit.style.setProperty('--o', `${(0.2 + Math.random() * 0.4).toFixed(2)}`);
		bit.style.setProperty('--dur', `${(8 + Math.random() * 12).toFixed(2)}s`);
		bit.style.setProperty('--delay', `${(-Math.random() * 14).toFixed(2)}s`);
		frag.append(bit);
	}
	dataStream.append(frag);
}

// ========== AMIYA'S NOTEBOOK ==========

function localPeriod() {
	const hour = new Date().getHours();
	return hour < 5 ? 'late' : hour < 10 ? 'morning' : hour < 16 ? 'day' : hour < 19 ? 'dusk' : 'night';
}

function setPeriod(period) {
	root.dataset.tod = period === 'auto' ? localPeriod() : period;
	try {
		if (period === 'auto') sessionStorage.removeItem(periodKey);
		else sessionStorage.setItem(periodKey, period);
	} catch { /* The dial still works when storage is disabled. */ }
}

function nextPeriod() {
	return periods[(periods.indexOf(root.dataset.tod) + 1) % periods.length];
}

function drawing(file) {
	const img = new Image();
	img.loading = 'lazy';
	img.decoding = 'async';
	img.alt = '';
	img.src = GENERATED_BASE + file + '.webp';
	return img;
}

function flashDrawing(parent, name, duration) {
	parent.querySelector('.pose-' + name)?.remove();
	const img = drawing(name + '-256');
	img.className = 'pose pose-' + name;
	parent.append(img);
	setTimeout(() => img.remove(), duration);
}

// The paper and the read-only terminal share the same movable frame.
function floatingWindow(label, closeLabel, onClose, onEdge) {
	const panel = document.createElement('section');
	panel.className = 'small-window';
	panel.setAttribute('aria-label', label);
	const handle = document.createElement('header');
	handle.tabIndex = 0;
	handle.textContent = label;
	const close = document.createElement('button');
	close.type = 'button';
	close.textContent = '×';
	close.setAttribute('aria-label', closeLabel);
	handle.append(close);
	panel.append(handle);
	document.body.append(panel);
	let drag;
	function place(x, y) {
		const right = innerWidth - panel.offsetWidth;
		const bottom = innerHeight - panel.offsetHeight;
		panel.style.left = Math.max(0, Math.min(x, right)) + 'px';
		panel.style.top = Math.max(0, Math.min(y, bottom)) + 'px';
		if (Math.min(x, y, right - x, bottom - y) <= 2 && onEdge) {
			onEdge(panel);
			onEdge = null;
		}
	}
	handle.onpointerdown = e => {
		if (e.target === close || e.button !== 0) return;
		drag = [e.clientX - panel.offsetLeft, e.clientY - panel.offsetTop];
		handle.setPointerCapture(e.pointerId);
	};
	handle.onpointermove = e => {
		if (drag) place(e.clientX - drag[0], e.clientY - drag[1]);
	};
	handle.onlostpointercapture = () => { drag = null; };
	handle.onkeydown = e => {
		const step = { ArrowUp: [0,-24], ArrowDown: [0,24], ArrowLeft: [-24,0], ArrowRight: [24,0] }[e.key];
		if (!step) return;
		e.preventDefault();
		place(panel.offsetLeft + step[0], panel.offsetTop + step[1]);
	};
	close.onclick = onClose;
	return panel;
}

window.addEventListener('resize', () => {
	for (const panel of document.querySelectorAll('.small-window')) {
		panel.style.left = '';
		panel.style.top = '';
	}
});

function initAmiya(copy) {
	const page = document.querySelector('.notebook-page');
	const original = stickyText.textContent;
	const revision = copy.revisions.find(([word]) => original.includes(word));
	const clip = document.createElement('button');
	clip.className = 'hairclip';
	clip.setAttribute('aria-label', copy.clip);
	clip.setAttribute('aria-expanded', 'false');
	const tape = document.createElement('button');
	tape.className = 'tape-1';
	tape.setAttribute('aria-label', copy.tape);
	const note = document.createElement('aside');
	note.className = 'pencil-aside';
	note.setAttribute('role', 'status');
	page.append(clip, tape);
	const margin = page.querySelector('.margin-note');
	margin.removeAttribute('aria-hidden');
	margin.append(note);

	let lines = 0, fadeTimer, rewind;
	let mask = 0;
	try { mask = Number(localStorage.getItem('amiya-stars')) & 7; } catch { /* Private browsing. */ }
	function narrate(line) {
		// Save the last line for the constellation.
		if (lines >= (mask === 7 ? 3 : 2)) return;
		lines++;
		note.textContent = line;
		note.classList.add('written');
		clearTimeout(fadeTimer);
		fadeTimer = setTimeout(() => note.classList.remove('written'), 3400);
	}
	for (let i = 0; i < 3; i++) {
		const star = document.createElement('button');
		const bit = 1 << i;
		star.className = 'pencil-star star-' + i;
		star.setAttribute('aria-label', copy.star + ' ' + (i + 1));
		star.setAttribute('aria-pressed', String(!!(mask & bit)));
		star.onclick = () => {
			if (mask & bit) return;
			mask |= bit;
			star.setAttribute('aria-pressed', 'true');
			try { localStorage.setItem('amiya-stars', mask); } catch { /* Keep this page lit. */ }
			if (mask === 7) narrate(copy.stars);
		};
		page.append(star);
	}

	dateDisplay.onclick = () => {
		setPeriod(nextPeriod());
		flashDrawing(dateDisplay.parentElement, 'watch', 1600);
		narrate(copy.watch);
	};

	let taps = 0, lastTap = 0, dropTimer;
	function putBack() {
		clearTimeout(dropTimer);
		page.classList.remove('dropped');
		page.parentNode.querySelector('.pose-lift')?.remove();
	}
	tape.onclick = () => {
		const now = performance.now();
		taps = now - lastTap < 600 ? taps + 1 : 1;
		lastTap = now;
		if (taps < 3) return;
		taps = 0;
		flashDrawing(page.parentNode, 'lift', 1120);
		const repaired = tape.classList.contains('repaired');
		page.classList.add('dropped');
		tape.classList.add('repaired');
		dropTimer = setTimeout(putBack, 1120);
		rewind = () => {
			putBack();
			tape.classList.toggle('repaired', repaired);
			return page;
		};
		narrate(copy.drop);
	};

	function openPaper() {
		if (paperWindow) {
			paperWindow.hidden = false;
		} else {
			paperWindow = floatingWindow(copy.clip, copy.close, closePaper, panel => {
				flashDrawing(panel, 'hang', 1950);
				narrate(copy.window);
			});
			paperWindow.classList.add('other-paper');
		}
		const other = nextPeriod();
		paperWindow.dataset.tod = other;
		paperWindow.querySelector('article')?.remove();
		paperWindow.querySelector('header').firstChild.data = copy.times[other];
		const sheet = document.createElement('article');
		const heading = document.createElement('strong');
		heading.textContent = document.querySelector('.title-text').textContent;
		const when = document.createElement('small');
		when.textContent = dateDisplay.textContent;
		const quote = document.createElement('p');
		quote.textContent = stickyText.querySelector('del') ? original.replace(...revision) : original;
		sheet.append(when, heading, quote, drawing('amiya-peek-512'));
		paperWindow.append(sheet);
		clip.setAttribute('aria-expanded', 'true');
		paperWindow.querySelector('header').focus({ preventScroll: true });
	}
	function closePaper() {
		paperWindow.hidden = true;
		clip.setAttribute('aria-expanded', 'false');
		clip.focus({ preventScroll: true });
		rewind = () => {
			paperWindow.hidden = false;
			clip.setAttribute('aria-expanded', 'true');
			paperWindow.querySelector('header').focus({ preventScroll: true });
			return paperWindow;
		};
	}
	clip.onclick = () => {
		if (paperWindow && !paperWindow.hidden) closePaper();
		else {
			rewind = null;
			openPaper();
		}
	};
	document.addEventListener('keydown', e => {
		if (currentLayer !== 'dream' || root.dataset.p34 || getActiveSurfaceNote()) return;
		if (e.key === 'Escape' && paperWindow && !paperWindow.hidden) closePaper();
		if (rewind && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.matches('input,textarea,select,[contenteditable]')) {
			e.preventDefault();
			const target = rewind();
			rewind = null;
			if (!prefersReducedMotion()) target.animate({ translate: ['0 0', '-6px 4px', '5px 0', '-4px 2px', '0 0'] }, 185);
		}
	});

	if (revision) {
		const [word, replacement] = revision;
		const [before, after] = original.split(word);
		function revise() {
			if (stickyText.querySelector('del')) {
				stickyText.textContent = original;
				return;
			}
			flashDrawing(stickyNote, 'pen', 1650);
			const old = document.createElement('del');
			old.textContent = word;
			const ink = document.createElement('ins');
			ink.textContent = replacement;
			stickyText.replaceChildren(before, old, ink, after);
			narrate(copy.pen);
		}
		stickyText.ondblclick = revise;
		stickyText.onclick = e => { if (e.detail === 0) revise(); };
		let hold, startX, startY;
		stickyText.onpointerdown = e => {
			if (e.pointerType === 'mouse') return;
			startX = e.clientX;
			startY = e.clientY;
			hold = setTimeout(revise, 550);
			stickyText.setPointerCapture(e.pointerId);
		};
		stickyText.onlostpointercapture = () => clearTimeout(hold);
		stickyText.oncontextmenu = e => e.preventDefault();
		stickyText.onpointermove = e => {
			if (Math.hypot(e.clientX - startX, e.clientY - startY) > 3) clearTimeout(hold);
		};
	}
}

// ========== DREAM INTERACTIONS ==========

function initDreamInteractions() {
	initStickyNote();
	if (homeData?.amiya) initAmiya(homeData.amiya);
	initPencilDraw();
	initHeartBurst();
}

function initSideNotes() {
	if (!sideNotesLayer) return;
	const cachedNotes = readCachedSideNotes();
	if (cachedNotes.length) {
		sideNotePool = shuffle(cachedNotes);
		renderSideNotes();
	}
	runWhenIdle(loadGuestbookNotes, 3000);
	window.matchMedia?.(SIDE_NOTE_MOBILE_QUERY)?.addEventListener?.('change', () => {
		sideNotePool = shuffle(readCachedSideNotes());
		renderSideNotes();
	});
}

function runWhenIdle(callback, timeout = 2000) {
	let called = false;
	const run = () => {
		if (called) return;
		called = true;
		callback();
	};
	const start = () => {
		if (typeof window.requestIdleCallback === 'function') {
			window.requestIdleCallback(run, { timeout });
		} else {
			run();
		}
	};
	window.setTimeout(start, Math.min(timeout, 1000));
}

function renderSideNotes() {
	if (!sideNotesLayer) return;
	sideNotesLayer.replaceChildren();
	fillSideNoteSlots();
}

function fillSideNoteSlots() {
	if (!sideNotesLayer) return;
	sideNotePool = sideNotePool.filter((noteData) => !tornSideNoteKeys.has(sideNoteKey(noteData)));
	if (!sideNotePool.length) return;
	const limit = getSideNoteLimit();
	const visibleNotes = Array.from(sideNotesLayer.querySelectorAll('.side-note:not(.is-tearing)'));
	const usedSlots = new Set(visibleNotes.map((note) => Number(note.dataset.noteSlot)).filter(Number.isInteger));
	for (let i = 0; i < limit && sideNotePool.length; i += 1) {
		if (usedSlots.has(i)) continue;
		const note = createSideNote(i);
		if (note) sideNotesLayer.append(note);
	}
}

function createSideNote(index) {
	const note = document.createElement('article');
	note.className = 'side-note';
	note.setAttribute('aria-label', NOTEBOOK_UI.note);
	note.dataset.noteSlot = String(index);
	const content = document.createElement('span');
	content.className = 'side-note-content';
	const tear = document.createElement('button');
	tear.type = 'button';
	tear.className = 'side-note-tear';
	tear.textContent = NOTEBOOK_UI.tear;
	tear.setAttribute('aria-label', NOTEBOOK_UI.tearLabel);
	tear.addEventListener('click', (event) => {
		event.stopPropagation();
		tearSideNote(note);
	});
	note.append(tear, content);
	placeSideNote(note, index);
	if (!assignSideNoteText(note)) return null;
	return note;
}

function placeSideNote(note, index) {
	if (isSideNoteMobile()) {
		const tilt = (index % 2 === 0 ? -1 : 1) * (2.5 + Math.random() * 2.5);
		note.dataset.side = 'mobile';
		note.style.setProperty('--note-top', 'auto');
		note.style.setProperty('--note-mobile-x', '-0.55rem');
		note.style.setProperty('--note-mobile-bottom', 'clamp(2.2rem, 6vh, 4rem)');
		note.style.setProperty('--note-tilt', `${tilt}deg`);
		return;
	}
	const leftSide = index % 2 === 0;
	const slot = Math.floor(index / 2);
	const top = 14 + ((slot * 24 + Math.random() * 9) % 68);
	const outer = 3.2 + Math.random() * 5.8;
	const tilt = (leftSide ? -1 : 1) * (3 + Math.random() * 5);
	note.dataset.side = leftSide ? 'left' : 'right';
	note.style.setProperty('--note-top', `${top}%`);
	note.style.setProperty('--note-outer', `${outer}vw`);
	note.style.setProperty('--note-tilt', `${tilt}deg`);
}

function getSideNoteLimit() {
	return isSideNoteMobile() ? SIDE_NOTE_MOBILE_MAX : SIDE_NOTE_MAX;
}

function isSideNoteMobile() {
	return window.matchMedia(SIDE_NOTE_MOBILE_QUERY).matches;
}

function tearSideNote(note) {
	if (!note || note.classList.contains('is-tearing')) return;
	const noteKey = note.dataset.noteKey || '';
	if (noteKey) tornSideNoteKeys.add(noteKey);
	note.classList.add('is-tearing');
	window.setTimeout(() => {
		note.remove();
		fillSideNoteSlots();
	}, 360);
}

function assignSideNoteText(note) {
	if (!sideNotePool.length) return false;
	const availableIndexes = sideNotePool
		.map((noteData, index) => ({ index, key: sideNoteKey(noteData) }))
		.filter(({ key }) => !tornSideNoteKeys.has(key))
		.map(({ index }) => index);
	if (!availableIndexes.length) return false;
	const textIndex = availableIndexes[Math.floor(Math.random() * availableIndexes.length)];
	const noteData = sideNotePool.splice(textIndex, 1)[0];
	const noteKey = sideNoteKey(noteData);
	const content = note.querySelector('.side-note-content') || note;
	renderMarkdownInto(content, formatSideNoteMarkdown(noteData));
	note.dataset.noteKey = noteKey;
	note.dataset.noteIndex = String(textIndex);
	return true;
}

async function loadGuestbookNotes() {
	try {
		const response = await fetch(GUESTBOOK_ENDPOINT, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				event: 'COMMENT_GET',
				url: GUESTBOOK_PATH,
				sort: 'newest',
			}),
		});
		if (!response.ok) return;
		const payload = await response.json();
		const notes = normalizeGuestbookNotes(payload?.data);
		if (!notes.length) return;
		const cachedNotes = readCachedSideNotes();
		writeCachedSideNotes(notes);
		if (sideNotesLayer.children.length && sameStringList(cachedNotes, notes)) return;
		sideNotePool = shuffle(notes);
		renderSideNotes();
	} catch (error) {
		console.info('[desk-notes] guestbook notes skipped');
	}
}

function sameStringList(first, second) {
	if (first.length !== second.length) return false;
	return first.every((value, index) => sideNoteKey(value) === sideNoteKey(second[index]));
}

function sideNoteKey(note) {
	return formatSideNoteMarkdown(note).replace(/\s+/g, ' ').trim();
}

function readCachedSideNotes() {
	try {
		const parsed = JSON.parse(localStorage.getItem(SIDE_NOTE_CACHE_KEY) || '[]');
		return Array.isArray(parsed) ? parsed.map(normalizeCachedSideNote).filter(Boolean).slice(0, 18) : [];
	} catch {
		return [];
	}
}

function normalizeCachedSideNote(note) {
	if (typeof note === 'string') return note.trim() ? note : null;
	if (!note || typeof note !== 'object') return null;
	const comment = typeof note.comment === 'string' ? note.comment.trim() : '';
	if (!comment) return null;
	return {
		nick: typeof note.nick === 'string' ? note.nick.trim() : '',
		comment,
	};
}

function writeCachedSideNotes(notes) {
	try {
		localStorage.setItem(SIDE_NOTE_CACHE_KEY, JSON.stringify(notes.slice(0, 18)));
	} catch {
		// localStorage may be disabled; stickers can still render after fetch.
	}
}

function normalizeGuestbookNotes(items) {
	if (!Array.isArray(items)) return [];
	const seen = new Set();
	return items
		.map((item) => {
			if (item?.isSpam) return '';
			const commentHtml = String(item?.comment || '');
			const commentText = stripHtml(item?.commentText || commentHtml);
			const nick = stripHtml(item?.nick || '');
			if (!commentText) return '';
			const key = `${nick}:${commentText}`;
			if (seen.has(key)) return '';
			seen.add(key);
			return {
				nick,
				comment: htmlToBasicMarkdown(commentHtml || commentText),
			};
		})
		.filter(Boolean)
		.slice(0, 18);
}

function formatSideNoteMarkdown(note) {
	if (typeof note === 'string') return note;
	if (!note || typeof note !== 'object') return '';
	return note.nick ? `**${note.nick}：**\n${note.comment}` : note.comment;
}

function htmlToBasicMarkdown(value) {
	const temp = document.createElement('div');
	temp.innerHTML = String(value);
	for (const br of temp.querySelectorAll('br')) br.replaceWith('\n');
	for (const p of temp.querySelectorAll('p')) p.append('\n');
	for (const strong of temp.querySelectorAll('strong, b')) strong.replaceWith(`**${strong.textContent || ''}**`);
	for (const em of temp.querySelectorAll('em, i')) em.replaceWith(`*${em.textContent || ''}*`);
	for (const del of temp.querySelectorAll('del, s')) del.replaceWith(`~~${del.textContent || ''}~~`);
	for (const code of temp.querySelectorAll('code')) code.replaceWith(`\`${code.textContent || ''}\``);
	for (const a of temp.querySelectorAll('a')) {
		const href = safeHref(a.getAttribute('href') || '');
		a.replaceWith(href ? `[${a.textContent || href}](${href})` : (a.textContent || ''));
	}
	return (temp.textContent || temp.innerText || '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

function renderMarkdownInto(target, markdown) {
	if (!target) return;
	target.replaceChildren(...markdownToSafeNodes(markdown));
}

function markdownToSafeNodes(markdown) {
	const text = String(markdown || '').replace(/\r\n?/g, '\n').trim();
	if (!text) return [document.createTextNode('')];
	const fragment = document.createDocumentFragment();
	const blocks = text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
	for (const block of blocks) {
		if (/^[-*]\s+/m.test(block)) {
			const ul = document.createElement('ul');
			for (const line of block.split('\n')) {
				const item = line.replace(/^[-*]\s+/, '').trim();
				if (!item) continue;
				const li = document.createElement('li');
				appendInlineMarkdown(li, item);
				ul.append(li);
			}
			fragment.append(ul);
			continue;
		}
		const p = document.createElement('p');
		const lines = block.split('\n');
		lines.forEach((line, index) => {
			if (index) p.append(document.createElement('br'));
			appendInlineMarkdown(p, line);
		});
		fragment.append(p);
	}
	return Array.from(fragment.childNodes);
}

function appendInlineMarkdown(parent, text) {
	const pattern = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g;
	let lastIndex = 0;
	for (const match of text.matchAll(pattern)) {
		if (match.index > lastIndex) parent.append(document.createTextNode(text.slice(lastIndex, match.index)));
		const token = match[0];
		if (token.startsWith('**')) {
			const strong = document.createElement('strong');
			strong.textContent = token.slice(2, -2);
			parent.append(strong);
		} else if (token.startsWith('~~')) {
			const del = document.createElement('del');
			del.textContent = token.slice(2, -2);
			parent.append(del);
		} else if (token.startsWith('`')) {
			const code = document.createElement('code');
			code.textContent = token.slice(1, -1);
			parent.append(code);
		} else if (token.startsWith('[')) {
			const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
			const href = safeHref(linkMatch?.[2] || '');
			if (href) {
				const a = document.createElement('a');
				a.textContent = linkMatch[1];
				a.href = href;
				a.target = '_blank';
				a.rel = 'noopener noreferrer';
				parent.append(a);
			} else {
				parent.append(document.createTextNode(linkMatch?.[1] || token));
			}
		} else if (token.startsWith('*')) {
			const em = document.createElement('em');
			em.textContent = token.slice(1, -1);
			parent.append(em);
		}
		lastIndex = match.index + token.length;
	}
	if (lastIndex < text.length) parent.append(document.createTextNode(text.slice(lastIndex)));
}

function stripHtml(value) {
	const temp = document.createElement('div');
	temp.innerHTML = String(value);
	return (temp.textContent || temp.innerText || '')
		.replace(/\s+/g, ' ')
		.trim();
}

function shuffle(items) {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i -= 1) {
		const j = Math.floor(Math.random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

function initStickyNote() {
	if (!stickyNote || !stickyText) return;
	stickyText.textContent = randomFrom(STICKY_QUOTES);

	let dragging = false;
	let startX = 0, startY = 0, origLeft = 0, origTop = 0;

	const onDown = (e) => {
		if (currentLayer !== 'dream') return;
		dragging = true;
		stickyNote.classList.add('is-dragging');
		const rect = stickyNote.getBoundingClientRect();
		const parentRect = stickyNote.offsetParent.getBoundingClientRect();
		origLeft = rect.left - parentRect.left;
		origTop = rect.top - parentRect.top;
		const pt = e.touches ? e.touches[0] : e;
		startX = pt.clientX;
		startY = pt.clientY;
		e.preventDefault();
	};

	const onMove = (e) => {
		if (!dragging) return;
		const pt = e.touches ? e.touches[0] : e;
		const dx = pt.clientX - startX;
		const dy = pt.clientY - startY;
		if (Math.hypot(dx, dy) < 4) return;
		stickyNote.style.left = `${origLeft + dx}px`;
		stickyNote.style.top = `${origTop + dy}px`;
		stickyNote.style.bottom = 'auto';
	};

	const onUp = () => {
		if (!dragging) return;
		dragging = false;
		stickyNote.classList.remove('is-dragging');
	};

	stickyNote.addEventListener('pointerdown', onDown);
	document.addEventListener('pointercancel', onUp);
	document.addEventListener('pointermove', onMove, { passive: true });
	document.addEventListener('pointerup', onUp);
}

function initPencilDraw() {
	if (!pencilCanvas || coarsePointerQuery?.matches) return;
	const ctx = pencilCanvas.getContext('2d');
	const resize = () => {
		const parent = pencilCanvas.parentElement;
		if (!parent) return;
		pencilCanvas.width = parent.clientWidth;
		pencilCanvas.height = parent.clientHeight;
	};
	resize();
	window.addEventListener('resize', resize);

	let drawing = false;
	const notebookExtras = pencilCanvas.closest('.notebook-extras');

	notebookExtras?.addEventListener('pointerenter', () => { if (currentLayer === 'dream') pencilCanvas.style.pointerEvents = 'auto'; });
	notebookExtras?.addEventListener('pointerleave', () => { pencilCanvas.style.pointerEvents = 'none'; drawing = false; });

	pencilCanvas.addEventListener('pointerdown', (e) => {
		if (currentLayer !== 'dream') return;
		drawing = true;
		ctx.beginPath();
		const rect = pencilCanvas.getBoundingClientRect();
		ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
	});

	pencilCanvas.addEventListener('pointermove', (e) => {
		if (!drawing) return;
		const rect = pencilCanvas.getBoundingClientRect();
		ctx.strokeStyle = 'rgba(125, 125, 125, 0.4)';
		ctx.lineWidth = 1.5;
		ctx.lineCap = 'round';
		ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
		ctx.stroke();
	});

	let fade;
	pencilCanvas.addEventListener('pointerup', () => {
		drawing = false;
		clearInterval(fade);
		if (prefersReducedMotion()) return;
		let remaining = 48;
		fade = setInterval(() => {
			ctx.globalCompositeOperation = 'destination-out';
			ctx.fillStyle = 'rgba(0,0,0,0.09)';
			ctx.fillRect(0, 0, pencilCanvas.width, pencilCanvas.height);
			ctx.globalCompositeOperation = 'source-over';
			if (!--remaining) clearInterval(fade);
		}, 120);
	});
}

function initHeartBurst() {
	if (!stickerHeart || !heartBurst) return;
	stickerHeart.addEventListener('click', () => {
		if (currentLayer !== 'dream') return;
		heartBurst.replaceChildren();
		const count = 8 + Math.floor(Math.random() * 5);
		const frag = document.createDocumentFragment();
		for (let i = 0; i < count; i += 1) {
			const h = document.createElement('span');
			h.className = 'mini-heart';
			h.textContent = '♡';
			const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
			const dist = 30 + Math.random() * 50;
			h.style.setProperty('--tx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
			h.style.setProperty('--ty', `${(Math.sin(angle) * dist).toFixed(1)}px`);
			h.style.setProperty('--rot', `${((Math.random() - 0.5) * 60).toFixed(0)}deg`);
			h.style.setProperty('--size', `${(0.7 + Math.random() * 0.8).toFixed(2)}rem`);
			h.style.setProperty('--delay', `${(Math.random() * 0.15).toFixed(2)}s`);
			frag.append(h);
		}
		heartBurst.append(frag);
		setTimeout(() => heartBurst.replaceChildren(), 1400);
	});
}

// ========== TERMINAL DRAG ==========

function initTerminalDrag() {
	if (!terminalTitle || !terminalWindow) return;
	let dragging = false;
	let offsetX = 0, offsetY = 0;
	let posX = 0, posY = 0;

	terminalTitle.addEventListener('pointerdown', (e) => {
		if (e.target.closest('.title-dot')) return;
		if (currentLayer !== 'truth') return;
		dragging = true;
		terminalTitle.classList.add('is-dragging');
		terminalTitle.setPointerCapture(e.pointerId);
		offsetX = e.clientX - posX;
		offsetY = e.clientY - posY;
	});

	terminalTitle.addEventListener('pointermove', (e) => {
		if (!dragging) return;
		posX = e.clientX - offsetX;
		posY = e.clientY - offsetY;
		terminalWindow.style.transform = `translate(${posX}px, ${posY}px)`;
	});

	terminalTitle.addEventListener('pointerup', () => {
		dragging = false;
		terminalTitle.classList.remove('is-dragging');
	});
}

function resetTerminalPosition() {
	if (!terminalWindow) return;
	terminalWindow.style.transform = '';
}

// ========== MATRIX RAIN ==========

function startMatrix() {
	if (!matrixCanvas) return;
	if (matrixActive) { stopMatrix(); return; }
	matrixActive = true;
	matrixCanvas.classList.add('is-active');
	const ctx = matrixCanvas.getContext('2d');
	matrixCanvas.width = window.innerWidth;
	matrixCanvas.height = window.innerHeight;

	const fontSize = 14;
	const cols = Math.floor(matrixCanvas.width / fontSize);
	const drops = Array(cols).fill(1);
	const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZアイウエオカキクケコサシスセソ0123456789';

	const draw = () => {
		if (!matrixActive) return;
		ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
		ctx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
		ctx.fillStyle = '#0f0';
		ctx.font = `${fontSize}px monospace`;

		for (let i = 0; i < drops.length; i += 1) {
			const char = chars[Math.floor(Math.random() * chars.length)];
			ctx.fillStyle = Math.random() > 0.96 ? '#fff' : `hsl(${120 + Math.random() * 40}, 100%, ${50 + Math.random() * 20}%)`;
			ctx.fillText(char, i * fontSize, drops[i] * fontSize);
			if (drops[i] * fontSize > matrixCanvas.height && Math.random() > 0.975) drops[i] = 0;
			drops[i] += 1;
		}
		if (!prefersReducedMotion()) matrixRaf = requestAnimationFrame(draw);
	};
	draw();
}

function stopMatrix() {
	if (!matrixActive) return;
	matrixActive = false;
	cancelAnimationFrame(matrixRaf);
	matrixCanvas?.classList.remove('is-active');
	const ctx = matrixCanvas?.getContext('2d');
	if (ctx) ctx.clearRect(0, 0, matrixCanvas.width, matrixCanvas.height);
}

// ========== TRUTH POPUP / CAMEO ==========

function getLocalizedLine(lines) {
	if (!lines) return '';
	if (Array.isArray(lines)) return lines[PATH_LANG.startsWith('zh') ? 1 : 0] || lines[0] || '';
	if (typeof lines === 'string') return lines;
	return '';
}

function applyTruthData(config) {
	if (!config || typeof config !== 'object') return;
	applyTerminalConfig(config.terminal);
	if (isPlainObject(config.cameos?.roles)) {
		ROLE_CAMEOS = mergePlain(ROLE_CAMEOS, config.cameos.roles);
	}
	if (isPlainObject(config.cameos?.global)) {
		GLOBAL_CAMEOS = mergePlain(GLOBAL_CAMEOS, config.cameos.global);
	}
}

function applyTerminalConfig(terminal) {
	if (!terminal || typeof terminal !== 'object') return;
	setAttr(truthLayer, 'aria-label', terminal.layerAriaLabel);
	setText(terminalTitle?.querySelector('p'), terminal.title);
	setAttr(terminalInput, 'placeholder', terminal.placeholder);
	setAttr(terminalInput, 'aria-label', terminal.ariaLabel);
	setAttr(terminalWindow?.querySelector('.dot-close'), 'aria-label', terminal.closeAriaLabel);
	setAttr(terminalWindow?.querySelector('.dot-minimize'), 'aria-label', terminal.minimizeAriaLabel);
}

function normalizeCameoCommand(cmd) {
	return cmd
		.toLowerCase()
		.replace(/\\/g, '/')
		.replace(/[“”]/g, '"')
		.replace(/[‘’]/g, "'")
		.replace(/[。]/g, '.')
		.replace(/[；]/g, ';')
		.replace(/\s+/g, ' ')
		.trim();
}

function parseCameoCommand(cmd) {
	const normalized = normalizeCameoCommand(cmd);
	if (!normalized) return null;
	// Keep the bare name in the original egg table, not the generic role matcher.
	if (cmdData?.amiya) {
		if (['amiya.chr', 'cat amiya.chr', 'cat .amiya.chr', 'open amiya.chr'].includes(normalized))
			return { ...amiyaCameo, line: cmdData.amiya.chr };
		if (['delete amiya', 'rm amiya.chr', 'rm .amiya.chr'].includes(normalized))
			return { ...amiyaCameo, line: cmdData.amiya.delete, tone: 'strong' };
	}
	if (Object.prototype.hasOwnProperty.call(GLOBAL_CAMEOS, normalized)) return { ...GLOBAL_CAMEOS[normalized] };

	const roles = Object.keys(ROLE_CAMEOS);
	const quotedChr = normalized.match(/^["']?([a-z]+)\.chr["']?$/);
	if (quotedChr && roles.includes(quotedChr[1])) return buildRoleCameo(quotedChr[1], 'chr');

	const justDelete = normalized.match(/^just\s+(?:delete|del|remove|rm)\s+([a-z]+)(?:\.chr)?$/);
	if (justDelete && roles.includes(justDelete[1])) return buildRoleCameo(justDelete[1], 'justDelete', 'strong');

	const justRole = normalized.match(/^just\s+([a-z]+)(?:\.chr)?$/);
	if (justRole && roles.includes(justRole[1])) return buildRoleCameo(justRole[1], 'just', 'strong');

	const deleteRole = normalized.match(/^(?:delete|del|remove|rm)\s+([a-z]+)(?:\.chr)?$/);
	if (deleteRole && roles.includes(deleteRole[1])) return buildRoleCameo(deleteRole[1], 'delete', 'strong');

	const fileRole = normalized.match(/^(?:cat|open|read|file|type|less|more)\s+([a-z]+)(?:\.chr|\.txt)?$/);
	if (fileRole && roles.includes(fileRole[1])) return buildRoleCameo(fileRole[1], fileRole[0].includes('.chr') ? 'chr' : 'file');

	const fileChrRole = normalized.match(/^(?:cat|open|read|file|type|less|more)\s+([a-z]+\.chr)$/);
	if (fileChrRole) {
		const role = fileChrRole[1].replace('.chr', '');
		if (roles.includes(role)) return buildRoleCameo(role, 'chr');
	}

	for (const role of roles) {
		const roleData = ROLE_CAMEOS[role];
		if (normalized === role) return buildRoleCameo(role, 'name');
		if (normalized === `${role}.chr`) return buildRoleCameo(role, 'chr');
		if (normalized === `/${role}.chr`) return buildRoleCameo(role, 'chr');
		if (normalized === `delete ${role}.chr`) return buildRoleCameo(role, 'delete', 'strong');
		if (normalized === `just delete ${role}.chr`) return buildRoleCameo(role, 'justDelete', 'strong');
		if (normalized === roleData.label) return buildRoleCameo(role, 'chr');
	}

	return null;
}

function buildRoleCameo(role, lineKey, tone) {
	const data = ROLE_CAMEOS[role];
	if (!data) return null;
	const strong = tone || (lineKey === 'delete' || lineKey === 'just' || lineKey === 'justDelete' ? 'strong' : 'soft');
	return {
		image: data.image,
		label: data.label,
		tone: strong,
		line: getLocalizedLine(data.lines?.[lineKey] || data.lines?.name),
		role,
		lineKey,
	};
}

function tryCameoCommand(cmd) {
	if (currentLayer !== 'truth') return false;
	const event = parseCameoCommand(cmd);
	if (!event) return false;
	showTruthCameo(event);
	const line = event.line || getLocalizedLine(event.lines);
	if (line) appendOutput(line, event.tone === 'strong' ? 'system' : 'sayori-text');
	if (event.tone === 'strong') {
		body.classList.add('is-manual-glitch');
		spawnGlitchBits(prefersReducedMotion() ? 0 : 52, 700);
		playGlitchSfx(520);
		setTimeout(() => body.classList.remove('is-manual-glitch'), 620);
	}
	return true;
}

function showTruthCameo(event) {
	if (!truthCameo) return;
	const image = truthCameo.querySelector('img');
	const label = truthCameo.querySelector('.truth-cameo-label');
	if (!image || !label) return;
	truthCameo.classList.remove('is-visible', 'is-strong');
	void truthCameo.offsetWidth;
	image.src = Array.isArray(event.image) ? randomFrom(event.image) : event.image;
	label.textContent = event.label || '';
	truthCameo.classList.toggle('is-strong', event.tone === 'strong');
	truthCameo.classList.add('is-visible');
	const ttl = event.tone === 'strong' ? 1900 : 1450;
	window.clearTimeout(showTruthCameo.hideTimer);
	showTruthCameo.hideTimer = window.setTimeout(() => {
		truthCameo.classList.remove('is-visible', 'is-strong');
	}, ttl);
}

function setCssTimeMs(name, ms) {
	root.style.setProperty(name, `${Math.round(ms)}ms`);
}

// ========== MARGINALIA IN THE TERMINAL ==========

function openMirror(copy) {
	if (mirror) return;
	const panel = floatingWindow(copy.mirror, cmdData.terminal.closeAriaLabel, closeMirror);
	panel.classList.add('terminal-mirror');
	const output = document.createElement('div');
	output.className = 'terminal-output';
	panel.append(output);
	// Only copy the lines that changed, including during reverse typing.
	const copies = new WeakMap();
	function append(line) {
		const twin = line.cloneNode(true);
		copies.set(line, twin);
		output.append(twin);
	}
	for (const line of terminalOutput.children) append(line);
	output.scrollTop = output.scrollHeight;
	const observer = new MutationObserver(changes => {
		for (const { target, removedNodes, addedNodes } of changes) {
			if (target === terminalOutput) {
				for (const line of removedNodes) copies.get(line).remove();
				for (const line of addedNodes) append(line);
			} else {
				copies.get(target).replaceChildren(...target.cloneNode(true).childNodes);
			}
		}
		output.scrollTop = output.scrollHeight;
	});
	observer.observe(terminalOutput, { childList: true, subtree: true });
	mirror = { panel, observer };
}

function closeMirror() {
	if (!mirror) return;
	mirror.observer.disconnect();
	mirror.panel.remove();
	mirror = null;
	terminalInput.focus();
}

function showBadge(copy) {
	if (!badge) {
		badge = document.createElement('figure');
		badge.className = 'amiya-id';
		badge.popover = 'auto';
		const image = drawing('id-cut-384');
		image.alt = copy.photo;
		const name = document.createElement('figcaption');
		name.textContent = 'Amiya · V3.4';
		badge.append(image, name);
		truthLayer.append(badge);
	}
	badge.showPopover();
}

function undoOutput(copy, echo) {
	const prev = lastCommand;
	lastCommand = null;
	if (!prev?.isConnected) {
		appendOutput(copy.empty, 'muted');
		return;
	}
	const lines = [];
	for (let p = echo.previousElementSibling; p !== prev; p = p.previousElementSibling) lines.push(p);
	const text = lines.map(p => Array.from(p.textContent));
	const size = text.reduce((sum, chars) => sum + chars.length, 0);
	const start = performance.now();
	let frame;
	finishUndo = () => {
		cancelAnimationFrame(frame);
		for (const line of lines) line.remove();
		prev.remove();
		if (prev.editedLine) prev.editedLine.textContent = prev.editedLine.querySelector('del').textContent;
		appendOutput(copy.undo, 'muted');
		finishUndo = null;
	};
	function erase(now) {
		if (prefersReducedMotion() || !size || now - start >= 460) return finishUndo();
		let left = Math.floor(size * (now - start) / 460);
		for (let i = 0; i < lines.length; i++) {
			const chars = text[i];
			const remaining = chars.slice(0, Math.max(0, chars.length - left)).join('');
			if (lines[i].textContent !== remaining) lines[i].textContent = remaining;
			left -= chars.length;
			if (left <= 0) break;
		}
		frame = requestAnimationFrame(erase);
	}
	erase(start);
}

function tryAmiyaCommand(cmd, raw, echo) {
	const copy = cmdData?.amiya;
	if (!copy) return false;
	if (['whois amiya', 'whois amiya_desi'].includes(cmd)) printLines(copy.profile);
	else if (['cat id.png', 'whois amiya --photo'].includes(cmd)) showBadge(copy);
	else if (['v3.4', 'version amiya'].includes(cmd)) printLines(copy.version);
	else if (['sudo edit', 'sudo amiya'].includes(cmd)) appendOutput(copy.sudo, 'sayori-text');
	else if (['hairclip', 'clip', 'window'].includes(cmd)) openMirror(copy);
	else if (['meet', 'sayori amiya', 'amiya sayori'].includes(cmd)) {
		showTruthCameo(ROLE_CAMEOS.sayori);
		appendOutput(copy.meet[0], 'sayori-text');
		finishMeet = () => {
			clearTimeout(meetTimer);
			finishMeet = null;
			showTruthCameo(amiyaCameo);
			appendOutput(copy.meet[1], 'info');
		};
		meetTimer = setTimeout(finishMeet, 1450);
	} else if (/^(?:edit(?:\s+.*)?|vim|nano)$/.test(cmd)) {
		let line = echo.previousElementSibling;
		while (line && (line.classList.contains('cmd-echo') || !line.textContent)) line = line.previousElementSibling;
		if (line) {
			const old = document.createElement('del');
			old.textContent = line.textContent;
			const ink = document.createElement('ins');
			ink.textContent = raw.replace(/^\/?\S+\s*/, '') || randomFrom(copy.edits);
			line.replaceChildren(old, ' ', ink);
			echo.editedLine = line;
		}
		appendOutput(copy.reaction, 'sayori-text');
	} else if (cmd === 'watch' || cmd === 'time' || /^time (morning|day|dusk|night|late|auto)$/.test(cmd)) {
		if (cmd.startsWith('time ')) setPeriod(cmd.slice(5));
		const period = root.dataset.tod;
		appendOutput(copy.times[period] + ' · ' + period, 'info');
	} else return false;
	return true;
}


// ========== COMMAND HANDLER ==========

function handleCommand(raw) {
	if (!window.dispatchEvent(new CustomEvent("sayori:command", {detail:raw,cancelable:true}))) return;
	finishMeet?.();
	finishUndo?.();
	const echo = appendOutput('> ' + raw, 'cmd-echo');
	const trimmed = raw.trim();
	const lowered = trimmed.toLowerCase();
	const cmd = lowered.replace(/^\//, '');
	// A bare character filename also parses as a URL.
	const terminalUrl = cmd === 'amiya.chr' ? null : parseTerminalUrl(trimmed);

	if (cmdData?.amiya && ['undo', 'ctrl+z', 'rewind'].includes(cmd)) {
		undoOutput(cmdData.amiya, echo);
		return;
	}
	lastCommand = echo;
	if (terminalUrl) {
		appendOutput(NOTEBOOK_UI.go, 'sayori-text');
		setTimeout(() => { window.open(terminalUrl, '_blank', 'noopener'); }, 650);
	} else if (cmd === 'open 0617' || cmd === '0617' || cmd === 'paper 0617') {
		window.location.assign('/?paper=0617');
	} else if (cmd === 'ls' || cmd === 'ls -a') {
		printLines(cmdData?.responses?.ls || ['sayori.txt']);
		appendOutput('.0617', 'muted');
		if (cmd === 'ls -a') appendOutput('.amiya.chr', 'muted');
	} else if (cmd === 'cat 0617' || cmd === 'cat .0617') {
		appendOutput(`06 / 17 · ${NOTEBOOK_UI.paper}`, 'muted');
	} else if (cmd === 'help') {
		printLines(cmdData?.responses?.help || ['no help available.']);
	} else if (cmd === 'blog') {
		appendOutput(`${NOTEBOOK_UI.opening} blog.sayori.org …`, 'muted');
		setTimeout(() => { window.open(localizedHref('https://blog.sayori.org/'), '_blank'); }, 600);
	} else if (cmd === 'bilibili' || cmd === 'bili' || cmd === 'videos' || cmd === 'video') {
		appendOutput(`${NOTEBOOK_UI.opening} Bilibili …`, 'muted');
		setTimeout(() => { window.open(BILIBILI_URL, '_blank'); }, 600);
	} else if (cmd === 'about') {
		printLines(cmdData?.responses?.about || ['sayori.org']);
	} else if (cmd === 'restore' || cmd === 'exit' || cmd === 'quit' || cmd === 'y') {
		appendOutput(cmdData?.responses?.restore || 'restoring...', 'sayori-text');
		setTimeout(restoreDream, 800);
	} else if (cmd === 'clear' || cmd === 'cls') {
		terminalOutput.innerHTML = '';
	} else if (cmd === 'glitch') {
		handleGlitch();
	} else if (cmd === 'matrix') {
		handleMatrix();
	} else if (cmd === 'cat sayori.txt' || cmd === 'cat sayori') {
		printLines(cmdData?.responses?.diary_text || ['file not found.']);
	} else if (cmd.startsWith('color')) {
		handleColor(cmd);
	} else if (tryAmiyaCommand(cmd, trimmed, echo) || tryCameoCommand(cmd)) {
		// handled
	} else if (tryHiddenCommand(cmd)) {
		// handled
	} else if (tryEgg(lowered) || tryEgg(cmd)) {
		// handled
	} else {
		const fallbacks = cmdData?.fallback || ['?'];
		const line = fallbacks[Math.floor(Math.random() * fallbacks.length)];
		appendOutput(`sayori.exe: ${line}`, 'sayori-text');
	}
	scrollTerminal();
}

function handleGlitch() {
	printLines(cmdData?.responses?.glitch_msg || ['glitch.']);
	body.classList.add('is-manual-glitch');
	setTimeout(() => body.classList.remove('is-manual-glitch'), 700);
	spawnGlitchBits(60, 600);
	playGlitchSfx(700);
}

function handleMatrix() {
	printLines(cmdData?.responses?.matrix_msg || ['matrix.']);
	setTimeout(startMatrix, 400);
}

function handleColor(cmd) {
	const parts = cmd.split(/\s+/);
	const color = parts[1];
	const valid = ['cyan', 'pink', 'green', 'amber', 'reset'];
	if (!color || !valid.includes(color)) {
		printLines(cmdData?.responses?.color_help || ['usage: /color <name>']);
		return;
	}
	body.className = body.className.replace(/theme-\w+/g, '').trim();
	if (color !== 'reset') body.classList.add(`theme-${color}`);
	printLines(cmdData?.responses?.color_changed || ['color changed.']);
}

function tryHiddenCommand(cmd) {
	const responses = cmdData?.responses || {};
	if (Object.prototype.hasOwnProperty.call(responses, cmd) && cmd !== 'restore') {
		const val = responses[cmd];
		if (Array.isArray(val)) printLines(val);
		else if (typeof val === 'string') appendOutput(val, 'info');
		return true;
	}
	return false;
}

function tryEgg(key) {
	const eggs = cmdData?.eggs || {};
	if (!Object.prototype.hasOwnProperty.call(eggs, key)) return false;
	const val = eggs[key];
	const lines = Array.isArray(val) ? val : [val];
	for (const line of lines) appendOutput(line, 'sayori-text');
	return true;
}

function printLines(lines) {
	for (const line of lines) appendOutput(line, 'info');
}

function appendOutput(text, cls) {
	const p = document.createElement('p');
	p.className = cls || '';
	p.textContent = text;
	terminalOutput?.append(p);
	scrollTerminal();
	return p;
}

function scrollTerminal() {
	if (terminalBody) terminalBody.scrollTop = terminalBody.scrollHeight;
}

function initTerminal() {
	if (!terminalOutput) return;
	lastCommand = null;
	terminalOutput.innerHTML = '';
	const greeting = cmdData?.greeting || (PATH_LANG.startsWith('zh') ? 'sayori.exe 已启动。输入 /help 查看可用指令。' : 'sayori.exe started. Type /help.');
	appendOutput(greeting, 'sayori-text');
	window.dispatchEvent(new Event('sayori:terminal-ready'));
	setTimeout(() => terminalInput?.focus(), 100);
}

function loadCmdData() {
	if (cmdData) return Promise.resolve(cmdData);
	if (cmdDataPromise) return cmdDataPromise;
	cmdDataPromise = (async () => {
		try {
			const res = await fetch(TRUTH_DATA_URL, { cache: 'default' });
			if (!res.ok) return null;
			cmdData = await res.json();
			applyTruthData(cmdData);
			return cmdData;
		} catch {
			return null;
		}
	})();
	return cmdDataPromise;
}

function initDate() {
	if (!dateDisplay) return;
	const now = new Date();
	const m = now.getMonth() + 1;
	const d = now.getDate();
	if (!PATH_LANG.startsWith('zh')) {
		dateDisplay.textContent = `${m} / ${d} · ${now.toLocaleDateString(PATH_LANG, { weekday: 'short' })}`;
	} else {
		const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
		dateDisplay.textContent = `${m} / ${d} · 星期${weekdays[now.getDay()]}`;
	}
}

async function initWeather() {
	if (!weatherDisplay || urlParams.get('paper') === '0617') return;
	try {
		const lang = PATH_LANG.split('-')[0];
		const res = await fetch(`https://wttr.in/?format=%c%t&lang=${lang}&A&m`, {
			headers: { 'Accept': 'text/plain' },
			signal: AbortSignal.timeout(4000),
		});
		if (!res.ok) throw 0;
		const text = (await res.text()).trim();
		if (text && text.length < 30) weatherDisplay.textContent = text;
	} catch {}
}

window.addEventListener('paper:return', () => restoreDream());
window.addEventListener('paper:response', event => appendOutput(event.detail, 'muted'));
