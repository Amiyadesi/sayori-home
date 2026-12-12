import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { RESUME_LOCALES } from "./resume-content.mjs";
import { renderHomePage } from "./render-home-page.mjs";

const read = path => fs.readFileSync(new URL("../public/" + path, import.meta.url), "utf8");
const home = lang => JSON.parse(read("assets/data/home-" + lang + ".json"));
const terminal = lang => JSON.parse(read("assets/data/lines-" + lang + ".json")).terminal;
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];

test("landing pages show the work, article, source, portfolio and contact before scripts run", () => {
	for (const locale of RESUME_LOCALES) {
		const prefix = locale.base ? locale.base + "/" : "";
		const html = read(prefix + "index.html");
		const data = home(locale.file);
		if (data.surface.feature) {
			assert.equal(html, renderHomePage(locale, data, terminal(locale.file), read("p34-entry.js")));
		}
		const urls = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => new URL(href, "https://sayori.org").href);
		for (const href of [
			"https://amiya-desi.itch.io/watchkeeper", "https://sayori.org/" + prefix + "games/",
			"https://github.com/Amiyadesi/enhance_save_system",
			"https://blog.sayori.org/" + prefix + "posts/osgj-finished/",
			...["resume/", "about/#contact", "services/"].map(path => "https://sayori.org/" + prefix + path),
		]) assert.ok(urls.includes(href), locale.file + ": " + href);
		assert.equal(html.match(/class="service-note service-note-large"/g).length, 8);
		const graph = schema(html);
		assert.ok(graph.find(node => node["@type"] === "Person").sameAs.includes("https://amiya-desi.itch.io/"));
		const page = graph.find(node => node["@type"] === "WebPage");
		assert.equal(page["@id"], "https://sayori.org/" + prefix + "#webpage");
		assert.equal(page.inLanguage, locale.htmlLang);
		const list = graph.find(node => node["@id"] === page.mainEntity["@id"]);
		for (const [index, item] of list.itemListElement.entries()) {
			assert.equal(item.position, index + 1);
			assert.ok(urls.includes(item.url), locale.file + ": " + item.url);
		}
	}
	assert.doesNotMatch(read("script.notebook.js"), /HOME_DATA_URL|renderEntries\(/);
	assert.doesNotMatch(read("index.html"), /watchkeeper-night\.webp/);
});

test("untrusted content stays inside HTML text, JSON and legal navigation targets", () => {
	const locale = RESUME_LOCALES[0];
	const config = home(locale.file);
	const marker = '</script><script>alert("injection")</script>';
	config.meta.siteName ||= "Amiya";
	const keys = "role prompt future present sunsetAlt nightAlt play journal more source portfolio contact notes".split(" ");
	config.surface.feature = { ...Object.fromEntries(keys.map(key => [key, key])), game: marker };
	config.surface.stickyQuotes = [marker];
	const render = () => renderHomePage(locale, config, terminal(locale.file), read("p34-entry.js"));
	const html = render();
	assert.ok(!html.includes(marker));
	assert.equal(schema(html).find(row => row["@type"] === "ItemList").itemListElement[0].name, marker);
	const settings = JSON.parse(html.match(/id="notebook-settings">([\s\S]*?)<\/script>/)[1]);
	assert.deepEqual(settings.stickyQuotes, [marker]);
	config.surface.entries[0].href = "javascript:invalid";
	assert.throws(render, /Invalid home link/);
});
