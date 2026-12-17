import { RESUME_LOCALES as locales } from "./resume-content.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicFiles = [
	...locales.flatMap(({ base }) => ["index.html", "services/index.html"].map(file => path.join("public", base, file))),
	"public/services/services-i18n.js",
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
		assert.doesNotMatch(content, /subaru[ -]?tap/i, relativePath);
		for (const host of retiredPublicHosts) {
			assert.ok(!content.includes(host), `${relativePath}: unexpectedly exposes ${host}`);
		}
	}
});

test("localized home data exposes the maintained tools and links", () => {
	assert.ok(read("public/llms.txt").includes("https://game.sayori.org/"));
	const expectedLinks = [
		"https://sayori.org/services/",
		"https://diary.sayori.org/",
		"https://board.sayori.org/",
		"https://geo.sayori.org/",
		"https://blog.sayori.org/guestbook/",
	];

	for (const { file: lang } of locales) {
		const config = JSON.parse(read(`public/assets/data/home-${lang}.json`));
		const navHref = "https://nav.sayori.org/";
		const { entries } = config.surface;
		assert.deepEqual(entries.map(entry => entry.num), ["01", "02", "03", "04", "05", "06", "07"], lang);
		assert.equal(entries[3].href, "https://game.sayori.org/", lang);
		assert.equal(entries[3].external, true, lang);
		assert.equal(entries[4].action, "services", lang);
		assert.match(config.services.kicker, /^05 /, lang);
		assert.doesNotMatch(JSON.stringify(config.services), /subaru[ -]?tap/i, lang);
		const serviceLinks = config.services.items.map((item) => item.href);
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

test("public business identity is consistent and does not claim active checkout", () => {
	const businessFiles = [
		"public/index.html",
		"public/services/index.html",
		"public/services/services-i18n.js",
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
	assert.match(content, /没有付费|暂未提供付费|no paid|does not currently offer a paid/i);
	assert.doesNotMatch(content, /非商业|non-commercial|不提供商业服务|commercial service site/i);
});

test("the public GeoScore API is discoverable without exposing Search Gateway", () => {
	for (const relativePath of [
		"public/services/index.html",
		"public/services/services-i18n.js",
		"public/llms.txt",
	]) {
		const content = read(relativePath);
		assert.ok(content.includes("https://geo-api.sayori.org"), `${relativePath}: GeoScore API`);
	}
	for (const relativePath of ["public/services/index.html", "public/services/services-i18n.js", "public/llms.txt"]) {
		const content = read(relativePath);
		assert.ok(content.includes("https://geo-api.sayori.org/openapi.json"), `${relativePath}: OpenAPI`);
		assert.ok(!content.includes("https://search.sayori.org"), `${relativePath}: hosted Search Gateway`);
	}
});

function read(relativePath) {
	return fs.readFileSync(path.join(root, relativePath), "utf8");
}
