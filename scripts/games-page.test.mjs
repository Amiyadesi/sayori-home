import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { RESUME_LOCALES as locales } from "./resume-content.mjs";
import { renderGamesPage } from "./render-games-page.mjs";

const read = file => fs.readFileSync(new URL("../public/" + file, import.meta.url), "utf8");
const root = "https://sayori.org";
const itch = "https://amiya-desi.itch.io/";
const repos = ["godot-hub-jam", "ThatGameJam", "gmtk-jam", "Wake_up_at_the_border", "time-runner"];
const slugs = ["retrace", "delaytrace", "watchkeeper", "thatgamejam", "last-minute-echo", "wake-up-at-the-border", "time-rewind-linker"];
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.+)<\/script>/)[1]);

test("every game is reachable without script, with localized return paths and only public repositories", () => {
	for (const locale of locales) {
		const base = locale.base ? locale.base + "/" : "";
		const html = read(base + "games/index.html");
		const urls = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href);
		assert.deepEqual(urls.filter(h => h.startsWith(itch)), [...slugs.map(s => itch + s), itch]);
		assert.deepEqual(urls.filter(h => h.startsWith("https://github.com/")), repos.map(name => "https://github.com/Amiyadesi/" + name));
		for (const target of ["", "about/#contact", "resume/"]) assert.ok(urls.includes("/" + base + target));
		for (const post of ["osgj-finished", "after-gmtk"]) {
			assert.ok(urls.includes("https://blog.sayori.org/" + base + "posts/" + post + "/"));
		}
		assert.equal(html.match(/<a class="play" /g).length, slugs.length);
		assert.match(html, /href="https:\/\/amiya-desi\.itch\.io\/time-rewind-linker" aria-label="[^"]*Windows/);
		assert.equal(html.match(/loading="lazy"/g).length, slugs.length - 2);
		assert.match(html, /<div class="filters" [^>]+ hidden>/);
		assert.equal(html.match(/<a lang="/g).length, locales.length);
	}
});

test("game metadata matches the rendered order, cover files and readable text", () => {
	for (const { base } of locales) {
		const html = read((base ? base + "/" : "") + "games/index.html");
		const page = schema(html);
		assert.equal(page["@type"], "CollectionPage");
		assert.equal(page.mainEntity.itemListElement.length, slugs.length);
		for (const [i, { item, position }] of page.mainEntity.itemListElement.entries()) {
			assert.equal(item.url, itch + slugs[i]);
			assert.equal(position, i + 1);
			assert.equal(item["@type"], "VideoGame");
			assert.ok(html.includes(">" + item.name + "</h2>"));
			assert.ok(html.includes(">" + item.description + "</p>"));
			const image = new URL(item.image);
			assert.equal(image.origin, root);
			assert.ok(html.includes('src="' + image.pathname + '"'));
			assert.ok(fs.statSync(new URL("../public" + image.pathname, import.meta.url)).size < 100_000);
		}
	}
});

test("untrusted catalog text cannot close script tags or supply arbitrary URL paths", () => {
	const x = "</script><script>alert(1)</script>";
	const labels = Object.fromEntries(["title", "intro", "all", "puzzle", "chase", "story", "source", "play", "portfolio", "contact"].map(key => [key, x]));
	const locales = { zh: { ...labels, games: { retrace: x } } };
	const game = { id: "retrace", genre: "puzzle", name: x };
	const render = (...games) => renderGamesPage({ file: "zh", htmlLang: "zh-CN", ogLocale: "zh_CN" }, { locales, games }, labels);
	assert.equal(schema(render(game)).name, x);
	assert.ok(!render(game).includes(x));
	for (const bad of [{ id: "../../" }, { repo: '#"onclick="' }, { post: "../other" }, { genre: "all" }]) {
		assert.throws(() => render({ ...game, ...bad }), /Invalid game/);
	}
	assert.throws(() => render(game, game), /Invalid game/);
	assert.throws(() => render({ ...game, id: "missing" }), /Missing game text/);
});
