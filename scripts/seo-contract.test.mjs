import { RESUME_LOCALES as locales } from "./resume-content.mjs";
import { onRequest } from "../functions/_middleware.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const corePages = ["", "about/", "services/", "social/"];
const route = (locale, page) => "/" + (locale.base ? locale.base + "/" : "") + page;
const url = (locale, page) => "https://sayori.org" + route(locale, page);
const expectedAlternates = page => Object.fromEntries([
	...locales.map(locale => [locale.hreflang, url(locale, page)]),
	["x-default", url(locales[0], page)],
]);

test("core pages have one canonical, their own language and complete reciprocal alternates", () => {
	for (const page of corePages) for (const locale of locales) {
		const file = "public" + route(locale, page) + "index.html";
		const html = read(file);
		assert.equal((html.match(/rel="canonical"/g) || []).length, 1, file);
		assert.equal(canonical(html), url(locale, page), file);
		assert.equal(html.match(/<html lang="([^"]+)"/)[1], locale.htmlLang, file);
		assert.ok(html.includes('property="og:locale" content="' + locale.ogLocale + '"'), file);
		assert.equal((html.match(/<link rel="alternate" hreflang=/g) || []).length, 10, file);
		assert.deepEqual(alternates(html), expectedAlternates(page), file);
		if (page === "about/") assert.ok(html.includes('id="letter-resume" href="' + route(locale, "resume/") + '"'), file);
	}
});

test("new editions ship the English shell assets and real localized content before JavaScript", () => {
	const assets = html => [...html.matchAll(/<(?:script[^>]*?src|link rel="stylesheet" href)="([^"]+)"/g)].map(match => match[1]);
	for (const page of corePages) {
		const reference = assets(read("public/en/" + page + "index.html"));
		for (const locale of locales.filter(item => item.translated)) {
			const html = read("public" + route(locale, page) + "index.html");
			assert.deepEqual(assets(html), reference, route(locale, page));
			if (page === "" || page === "about/") {
				const data = JSON.parse(read(`public/assets/data/${page ? "about" : "home"}-${locale.file}.json`));
				assert.ok(html.includes("<title>" + data.meta.title + "</title>"), locale.id);
				if (page) {
					assert.equal(data.letter.backHref, route(locale, ""));
					assert.equal(data.letter.resume.href, route(locale, "resume/"));
					assert.ok(html.includes(data.letter.signature.ps), locale.id);
				} else {
					for (const entry of data.surface.entries) assert.ok(html.includes(entry.title), entry.title);
				}
			}
		}
	}
});

test("home page keeps the compact legacy entry surface", () => {
	const home = read("public/index.html");
	assert.doesNotMatch(home, /class="home-hero"/);
	assert.doesNotMatch(home, /class="project-showcase"/);
	assert.doesNotMatch(home, /homepage-sections\.css/);
	for (const locale of locales) {
		const html = read("public" + route(locale, "index.html"));
		const numbers = [...html.matchAll(/class="entry-num">(\d+)</g)].map(match => match[1]);
		assert.deepEqual(numbers, ["01", "02", "03", "04", "05", "06", "07"], locale.id);
		const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
		const list = schema["@graph"].find(item => item["@type"] === "ItemList").itemListElement;
		assert.equal(list[3].url, "https://game.sayori.org/", locale.id);
		assert.ok(html.includes('href="https://game.sayori.org/" class="entry" target="_blank" rel="noopener"'), locale.id);
	}
});

test("sitemap includes all localized landing, about, and services routes", () => {
	const sitemap = read("public/sitemap.xml");
	const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
	assert.deepEqual(locations, [
		...corePages.flatMap(page => locales.map(locale => url(locale, page))),
		"https://sayori.org/tools/",
		...locales.map(locale => url(locale, "resume/")),
		"https://sayori.org/manifesto/",
		"https://sayori.org/zh-hant/manifesto/",
		"https://sayori.org/en/manifesto/",
	]);
	for (const block of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
		const href = block[1].match(/<loc>([^<]+)/)[1];
		const page = corePages.find(page => locales.some(locale => url(locale, page) === href));
		if (page !== undefined) assert.deepEqual(alternates(block[1]), expectedAlternates(page), href);
	}
});

test("each profile page defines its main person in the same document", () => {
	for (const locale of locales.map(l => l.base ? l.base + "/" : "")) {
		const html = read(`public/${locale}about/index.html`);
		const schema = JSON.parse(html.match(/<script[^>]+id="about-schema"[^>]*>([\s\S]*?)<\/script>/)[1]);
		const profile = schema["@graph"].find((item) => item["@type"] === "ProfilePage");
		assert.equal(profile.mainEntity["@type"], "Person", locale || "zh-Hans");
		assert.ok(profile.mainEntity.name);
		assert.equal(profile.mainEntity["@id"], "https://sayori.org/#person");
	}
});

test("legacy URLs do not redirect live locale pages back to a query-only URL", () => {
	const redirects = read("public/_redirects");
	assert.match(redirects, /\/zh \/\?lang=zh 301/);
	for (const locale of locales.slice(1)) for (const page of corePages) {
		const target = route(locale, page);
		assert.ok(redirects.split(/\r?\n/).includes(target.slice(0, -1) + " " + target + " 301"), target);
	}
	assert.match(redirects, /\/zh-hant \/zh-hant\/ 301/);
	assert.doesNotMatch(redirects, /\/en\/ \/\?lang=en/);
	assert.doesNotMatch(redirects, /\/en\/services\/ \/services\/\?lang=en/);
});

test("legacy Simplified Chinese shells remain noindex while /en/ is a real canonical page", () => {
	for (const relativePath of ["public/zh/index.html", "public/zh/services/index.html"]) {
		const html = read(relativePath);
		assert.match(html, /name="robots" content="noindex,follow"/);
		assert.doesNotMatch(canonical(html), /\/zh\//);
	}
	assert.equal(canonical(read("public/en/index.html")), "https://sayori.org/en/");
	assert.doesNotMatch(read("public/en/index.html"), /name="robots" content="noindex,follow"/);
});

test("tools stays canonical and old Subaru Tap URLs redirect to the games site", () => {
	assert.equal(canonical(read("public/tools/index.html")), "https://sayori.org/tools/");
	const redirects = read("public/_redirects").split(/\r?\n/);
	const { exclude } = JSON.parse(read("public/_routes.json"));
	for (const locale of [...locales, { base: "zh" }]) {
		const from = route(locale, "tools/subarutap");
		assert.ok(exclude.includes(from) && exclude.includes(from + "/*"), from);
		for (const suffix of ["", "/", "/index.html"]) {
			assert.ok(redirects.includes(from + suffix + " https://game.sayori.org/subaru-tap/ 301"), from + suffix);
		}
	}
});

test("Cloudflare Pages keeps the existing security headers", () => {
	const headers = read("public/_headers");
	assert.match(headers, /Strict-Transport-Security:\s*max-age=31536000/i);
	assert.match(headers, /X-Content-Type-Options:\s*nosniff/i);
});

function alternates(html) {
	return Object.fromEntries([...html.matchAll(/<(?:xhtml:)?link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
		.map((match) => [match[1], match[2]]));
}

function canonical(html) {
	return html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1] || "";
}

function read(relativePath) {
	return fs.readFileSync(path.join(root, relativePath), "utf8");
}
test("unknown URLs have a noindex 404 document instead of the Pages SPA fallback", () => {
	assert.match(read("public/404.html"), /name="robots" content="noindex"/);
});

test("direct requests for the error document keep its body and return 404 with or without a locale cookie", async () => {
	const html = read("public/404.html");
	for (const cookie of ["", "sayori_locale=en"]) {
		const response = await onRequest({
			request: new Request("https://sayori.org/404?source=test", { headers: { cookie } }),
			next: () => new Response(html, { headers: { "content-type": "text/html" } }),
		});
		assert.equal(response.status, 404);
		assert.equal(response.headers.get("content-type"), "text/html");
		assert.equal(response.headers.has("set-cookie"), !cookie);
		assert.equal(await response.text(), html);
	}
});

test("error page normalization preserves redirects, upstream errors and unrelated pages", async () => {
	for (const [path, status] of [["/404.html", 308], ["/404/", 308], ["/404", 503], ["/missing", 404], ["/en/?q=404", 200]]) {
		const response = await onRequest({
			request: new Request("https://sayori.org" + path),
			next: () => new Response(null, { status }),
		});
		assert.equal(response.status, status, path);
	}
});
