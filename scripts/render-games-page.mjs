import { RESUME_LOCALES as locales } from "./resume-content.mjs";

const origin = "https://sayori.org";
const itch = "https://amiya-desi.itch.io/";
const prefix = locale => locale.base ? `/${locale.base}/` : "/";
const canonical = locale => origin + prefix(locale) + "games/";
const external = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 13 13 3M4 3h9v9"/></svg>';
const filters = ["all", "puzzle", "chase", "story", "source"];
const covers = {
	retrace: "/assets/resume/works/retrace.webp",
	thatgamejam: "/assets/resume/works/mios-window-wanderer.webp",
};

function escape(text) {
	if (typeof text !== "string" || !text.trim()) throw new Error("Missing game text");
	return text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function prepare(games, copy, locale) {
	const seen = new Set();
	return games.map(game => {
		const { id, genre, repo, post, role, name, zh } = game;
		if (typeof id !== "string" || !/^[a-z0-9-]+$/.test(id) || seen.has(id) ||
			!["puzzle", "chase", "story"].includes(genre) ||
			[repo, post].some(value => value !== undefined && (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value))) ||
			(role && !["code", "lead"].includes(role))) throw new Error("Invalid game entry: " + id);
		seen.add(id);
		const title = locale.file.startsWith("zh") && zh ? zh + " · " + name : name;
		const description = copy.games[id];
		const image = covers[id] || "/assets/works/" + id + ".webp";
		const url = itch + id;
		return { ...game, title, description, image, url };
	});
}

function entry(game, index, copy, feature, locale) {
	const { id, title, description, image, url, genre, role, touch, windowsOnly, post, repo } = game;
	const detail = [copy[genre], touch && copy.touch, role && copy[role]].filter(Boolean).map(escape).join(" · ");
	const action = escape(windowsOnly ? copy.windows : feature.play);
	const link = (href, label) => `<a href="${href}" aria-label="${label} · ${escape(title)}">${label}</a>`;
	return `<article id="${id}" data-genre="${genre}" aria-labelledby="title-${id}">
			<div class="game">
				<img width="800" height="450" src="${image}" alt=""${index === 0 ? ' fetchpriority="high"' : index > 1 ? ' loading="lazy"' : ""} />
				<div class="byline"><span aria-hidden="true">${String(index + 1).padStart(2, "0")}</span> ${detail}</div>
				<h2 id="title-${id}">${escape(title)}</h2>
				<p id="desc-${id}">${escape(description)}</p>
			</div>
			<div class="links">
				<a class="play" href="${url}" aria-label="${action} · ${escape(title)}" aria-describedby="desc-${id}">${action} ${external}</a>
				${post ? link("https://blog.sayori.org" + prefix(locale) + "posts/" + post + "/", escape(feature.journal)) : ""}
				${repo ? link("https://github.com/Amiyadesi/" + repo, escape(copy.source)) : ""}
			</div>
		</article>`.replace(/^\t+\n/gm, "");
}

export function renderGamesPage(locale, catalog, feature, toTraditional) {
	const convert = input => JSON.parse(toTraditional(JSON.stringify(input)));
	const copy = catalog.locales[locale.file] ?? (locale.derived && convert(catalog.locales.zh));
	const games = prepare(catalog.games, copy, locale);
	const home = prefix(locale);
	const url = canonical(locale);
	const title = escape(copy.title) + " · Amiya_desi";
	const schema = {
		"@context": "https://schema.org", "@type": "CollectionPage", url, name: copy.title,
		inLanguage: locale.htmlLang, description: copy.intro, isPartOf: { "@id": origin + "/#website" },
		author: { "@type": "Person", "@id": origin + "/#person", name: "Amiya_desi", url: origin + "/" },
		mainEntity: { "@type": "ItemList", itemListElement: games.map((g, index) => ({
			"@type": "ListItem", position: index + 1,
			item: { "@type": "VideoGame", name: g.title, url: g.url, image: origin + g.image, description: g.description },
		})) },
	};
	const alternate = (lang, href) => `<link rel="alternate" hreflang="${lang}" href="${href}" />`;
	return `<!doctype html>
<html lang="${locale.htmlLang}" data-sayori-analytics-site="home">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
	<title>${title}</title>
	<meta name="description" content="${escape(copy.intro)}" />
	<meta name="theme-color" content="#fdfcf7" />
	<meta name="robots" content="index, follow, max-image-preview:large" />
	<link rel="icon" href="/favicon.png" />
	<link rel="canonical" href="${url}" />
	${locales.map(l => alternate(l.hreflang, canonical(l))).join("\n\t")}
	${alternate("x-default", canonical(locales[0]))}
	<meta property="og:title" content="${title}" />
	<meta property="og:description" content="${escape(copy.intro)}" />
	<meta property="og:locale" content="${locale.ogLocale}" />
	<meta property="og:url" content="${url}" />
	<meta property="og:type" content="website" />
	<meta property="og:image" content="${origin + games[0].image}" />
	<meta property="og:image:alt" content="${escape(games[0].title)}" />
	<meta name="twitter:card" content="summary_large_image" />
	<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>
	<script src="/i18n-bootstrap.js?v=20261212-games"></script>
	<link rel="stylesheet" href="/games/games.css?v=20261212-games" />
	<script defer src="/i18n-router.js?v=20261212-games"></script>
	<script defer src="/games/games.js?v=20261212-games"></script>
	<script defer src="/analytics.notebook.js?v=20261121-first-party"></script>
</head>
<body>
	<header>
		<a href="${home}"><span aria-hidden="true">←</span> Amiya_desi</a>
		<details data-sayori-language>
			<summary>${locale.label}</summary>
			<nav>${locales.map(l => `<a lang="${l.htmlLang}" hreflang="${l.hreflang}" href="${prefix(l)}games/">${l.label}</a>`).join(" ")}</nav>
		</details>
	</header>
	<main id="main-content">
		<div class="opening">
			<h1>${escape(copy.title)}</h1>
			<p class="intro">${escape(copy.intro)}</p>
		</div>
		<div class="filters" role="group" aria-label="${escape(copy.title)}" hidden>
			${filters.map(kind => `<button type="button" data-filter="${kind}" aria-pressed="${kind === "all"}">${escape(copy[kind])}</button>`).join("\n\t\t\t")}
			<output aria-live="polite"></output>
		</div>
		<div class="shelf">
		${games.map((game, i) => entry(game, i, copy, feature, locale)).join("\n\t\t")}
		</div>
	</main>
	<footer>
		<a href="${itch}">itch.io ${external}</a>
		<a href="${home}resume/">${escape(feature.portfolio)}</a>
		<a href="${home}about/#contact">${escape(feature.contact)}</a>
	</footer>
</body>
</html>
`;
}
