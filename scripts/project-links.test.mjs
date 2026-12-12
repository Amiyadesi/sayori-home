import { RESUME_LOCALES as locales } from "./resume-content.mjs";
import { renderServicesPage } from "./render-services-page.mjs";
import OpenCC from "opencc-js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicFiles = [
	...locales.flatMap(({ base }) => ["index.html", "services/index.html"].map(file => path.join("public", base, file))),
	"scripts/services-content.mjs",
	"public/llms.txt",
];

const maintainedPublicHosts = ["board.sayori.org"];
const retiredPublicHosts = ["ldc.sayori.org", "media.sayori.org"];

test("public surfaces expose the maintained services and self-hostable projects", () => {
	for (const relativePath of publicFiles) {
		const content = read(relativePath);
		assert.ok(content.includes("https://geo.sayori.org/"), `${relativePath}: GeoScore`);
		assert.ok(content.includes("https://blog.sayori.org/"), `${relativePath}: blog`);
		for (const host of maintainedPublicHosts) {
			assert.ok(content.includes(host), `${relativePath}: maintained ${host}`);
		}
		assert.ok(
			content.includes("https://github.com/Amiyadesi/search-gateway"),
			`${relativePath}: Search Gateway source`,
		);
	}
});

test("retired and private services are not advertised on public surfaces", () => {
	for (const relativePath of publicFiles) {
		const content = read(relativePath);
		for (const host of retiredPublicHosts) {
			assert.ok(!content.includes(host), `${relativePath}: unexpectedly exposes ${host}`);
		}
	}
});

test("localized home data exposes the maintained tools and links", () => {
	const expectedLinks = [
		"/tools/subarutap/",
		"https://sayori.org/services/",
		"https://diary.sayori.org/",
		"https://board.sayori.org/",
		"https://geo.sayori.org/",
		"https://blog.sayori.org/guestbook/",
	];

	for (const { file: lang } of locales) {
		const config = JSON.parse(read(`public/assets/data/home-${lang}.json`));
		const navHref = "https://nav.sayori.org/";
		const serviceEntry = config.surface.entries.find((entry) => entry.action === "services");
		assert.ok(serviceEntry, `home-${lang}.json: services panel entry`);
		const serviceLinks = config.services.items.map((item) => item.href);
		// Older content checkouts leave the checked-in landing page intact.
		if (config.surface.feature) {
			assert.ok(serviceLinks.includes("/tools/"), `home-${lang}.json: game art tools`);
			assert.ok(serviceLinks.includes("https://github.com/Amiyadesi/search-gateway"), `home-${lang}.json: Search Gateway`);
		}
		for (const link of expectedLinks) {
			assert.ok(serviceLinks.includes(link), `home-${lang}.json: ${link}`);
		}
		assert.ok(
			config.surface.entries.some((entry) => entry.href === navHref),
			`home-${lang}.json: resource links entry`,
		);
		const serialized = JSON.stringify(config);
		assert.ok(!serialized.includes("https://blog.sayori.org/posts/resource-index/"), `home-${lang}.json: retired resource article`);
		assert.ok(!config.surface.entries.some((entry) => entry.action === "intro"), `home-${lang}.json: intro entry removed`);
		for (const host of maintainedPublicHosts) {
			assert.ok(serialized.includes(host), `home-${lang}.json: maintained ${host}`);
		}
		for (const host of retiredPublicHosts) {
			assert.ok(!serialized.includes(host), `home-${lang}.json: unexpectedly exposes ${host}`);
		}
	}
});

test("the canonical public services page documents status and operating boundaries", () => {
	const content = read("public/services/index.html");
	assert.match(content, /id="service-status"/);
	assert.match(content, /id="operating-boundaries"/);
	assert.match(content, /id="planned-services"/);
});

test("the services directory and its structured data agree without client rendering", () => {
	const convert = OpenCC.Converter({ from: "cn", to: "t" });
	for (const locale of locales) {
		const base = locale.base ? "/" + locale.base + "/" : "/";
		const html = read(`public${base}services/index.html`);
		assert.equal(html, renderServicesPage(locale, convert), locale.id);
		const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
		assert.equal(schema["@id"], `https://sayori.org${base}services/#webpage`);
		assert.equal(schema.inLanguage, locale.htmlLang);
		const items = schema.mainEntity.itemListElement;
		const cards = [...html.matchAll(/<article class="service-card">([\s\S]*?)<\/article>/g)];
		assert.ok(items.length >= 8, locale.id);
		assert.equal(items.length, cards.length);
		for (const [index, item] of items.entries()) {
			assert.equal(item.position, index + 1);
			assert.ok(cards[index][1].includes(`href="${item.url}"`), item.url);
		}
		assert.ok(html.includes(`class="brand" href="${base}"`));
		assert.ok(html.includes(`href="${base}resume/"`));
		assert.ok(html.includes(`href="https://blog.sayori.org${base}rss.xml"`));
		assert.doesNotMatch(html, /document\.write/);
		assert.match(html, /Site Pass/);
		assert.match(html, /https:\/\/geo-api\.sayori\.org\/openapi\.json/);
		assert.doesNotMatch(html, /https:\/\/search\.sayori\.org/);
	}
	assert.match(read("public/en/services/index.html"), /<h1[^>]*>Software and services by Amiya_desi<\/h1>/);
	assert.match(read("public/zh-hant/services/index.html"), /<h1[^>]*>Amiya_desi 的軟體與服務<\/h1>/);
});

test("public business identity distinguishes the free audit from optional paid reports", () => {
	const businessFiles = [
		"public/index.html",
		"public/services/index.html",
		"scripts/services-content.mjs",
		"public/llms.txt",
		"public/assets/data/home-zh.json",
		"public/assets/data/home-en.json",
		"public/assets/data/about-zh.json",
		"public/assets/data/about-en.json",
	];
	const content = businessFiles.map(read).join("\n");

	assert.match(content, /Amiya_desi/);
	assert.match(content, /GeoScore/);
	assert.match(content, /me@sayori\.org/);
	assert.match(content, /独立软件开发者|independent software developer/i);
	assert.match(content, /基础检查免费/);
	assert.match(content, /optional Site Pass/);
	for (const { base } of locales) {
		for (const page of ["index.html", "services/index.html"]) {
			const file = path.join("public", base, page);
			assert.doesNotMatch(read(file), /没有付费订阅|没有站内结账|no paid subscription|no.{0,10}checkout|buy\.stripe\.com|HK\$\d/i, file);
		}
	}
	assert.doesNotMatch(content, /非商业|non-commercial|不提供商业服务|commercial service site/i);
});

test("the public GeoScore API is discoverable without exposing Search Gateway", () => {
	for (const relativePath of [
		"public/services/index.html",
		"scripts/services-content.mjs",
		"public/llms.txt",
	]) {
		const content = read(relativePath);
		assert.ok(content.includes("https://geo-api.sayori.org"), `${relativePath}: GeoScore API`);
	}
	for (const relativePath of ["public/services/index.html", "scripts/services-content.mjs", "public/llms.txt"]) {
		const content = read(relativePath);
		assert.ok(content.includes("https://geo-api.sayori.org/openapi.json"), `${relativePath}: OpenAPI`);
		assert.ok(!content.includes("https://search.sayori.org"), `${relativePath}: hosted Search Gateway`);
	}
});

function read(relativePath) {
	return fs.readFileSync(path.join(root, relativePath), "utf8");
}
