// Chromium regression suite for built public files. No traffic reaches real services.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { RESUME_LOCALES } from "./resume-content.mjs";

const root = fileURLToPath(new URL("../public/", import.meta.url));
const out = fileURLToPath(new URL("../output/creator/", import.meta.url));
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const origin = "https://sayori.org";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const viewports = [[320, 568], [390, 844], [844, 390], [1440, 900]];
fs.mkdirSync(out, { recursive: true });

async function open(width, height, options = {}) {
	const page = await browser.newPage({ viewport: { width, height }, ...options });
	page.setDefaultTimeout(8000);
	const errors = [], requests = [];
	page.on("pageerror", error => errors.push(error.message));
	await page.route("**/*", async route => {
		const url = new URL(route.request().url());
		if (url.origin !== origin || url.pathname.startsWith("/api/")) return route.abort();
		const name = path.join(root, url.pathname, url.pathname.endsWith("/") ? "index.html" : "");
		if (!name.startsWith(root) || !fs.existsSync(name)) {
			errors.push("Missing " + url.pathname);
			return route.fulfill({ status: 404, body: "" });
		}
		requests.push(url.pathname);
		return route.fulfill({ path: name });
	});
	return { page, errors, requests };
}

async function checkLayout(page, name) {
	const issues = await page.evaluate(() => {
		const failures = [];
		if (document.scrollingElement.scrollWidth > innerWidth) failures.push("horizontal overflow");
		for (const el of document.querySelectorAll(".game-links a, .creator-links a, .entries a, .corner-fold, .page-language select")) {
			if (!el.getClientRects().length) continue;
			el.scrollIntoView({ block: "center", behavior: "instant" });
			const r = el.getBoundingClientRect();
			const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
			if (!el.contains(hit) || r.height < 24 || r.right > innerWidth + 1 || r.left < -1) failures.push(el.outerHTML.slice(0, 90));
		}
		if (document.querySelector(".desk-surface").scrollTop) failures.push("nested scroll moved the paper");
		window.scrollTo({ top: 0, behavior: "instant" });
		return failures;
	});
	assert.deepEqual(issues, [], name + " " + JSON.stringify(issues));
}

async function audit(page, name) {
	await page.addScriptTag({ path: axe });
	const findings = await page.evaluate(async () => {
		const runOnly = { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] };
		const { violations } = await window.axe.run(document, { runOnly });
		return violations.map(v => [v.id, v.nodes.map(n => n.target)]);
	});
	assert.deepEqual(findings, [], name + " " + JSON.stringify(findings));
}

async function checkLocale(locale, enabled) {
	const prefix = locale.base ? "/" + locale.base + "/" : "/";
	const { page, errors, requests } = await open(390, 844, { javaScriptEnabled: enabled, locale: locale.htmlLang });
	try {
		await page.goto(origin + prefix);
		assert.equal(await page.locator(".entries a").count(), 6);
		assert.equal(await page.locator(".game-links .play").getAttribute("href"), "https://amiya-desi.itch.io/watchkeeper");
		assert.equal(await page.locator("#services-open").getAttribute("href"), prefix + "services/");
		assert.equal(await page.locator(".game-links a").nth(1).getAttribute("href"), "https://blog.sayori.org" + prefix + "posts/osgj-finished/");
		if (enabled) {
			await page.waitForSelector("body[data-surface-ready]");
			assert.equal(await page.locator(".page-language select").inputValue(), locale.id);
			assert.ok(!requests.some(url => url.includes("watchkeeper-night") || url.startsWith("/assets/data/")));
		}
		for (const [width, height] of viewports) {
			await page.setViewportSize({ width, height });
			await checkLayout(page, locale.file + " " + width);
			if (enabled && ["zh", "en", "de"].includes(locale.file)) {
				await page.waitForFunction(() => document.querySelector(".page-header").getBoundingClientRect().top >= 0);
				await page.screenshot({ path: path.join(out, locale.file + "-" + width + ".png"), animations: "disabled" });
			}
		}
		await page.setViewportSize({ width: 390, height: 844 });
		if (enabled) {
			const photo = page.locator(".game-photo button");
			const first = await page.locator(".game-photo img").getAttribute("alt");
			await photo.press("Enter");
			await page.waitForSelector('.game-photo img[src$="-night.webp"]');
			assert.notEqual(await page.locator(".game-photo img").getAttribute("alt"), first);
			if (locale.file === "zh") await page.screenshot({ path: path.join(out, "future.png"), animations: "disabled" });
			await photo.press("Space");
			await page.waitForSelector('.game-photo img[src$="-sunset.webp"]');
			if (["zh", "en", "de"].includes(locale.file)) await audit(page, locale.file);
			await page.locator("#services-open").press("Enter");
			await page.waitForSelector("#services-close:focus");
			assert.equal(await page.locator("dialog[open] .service-note").count(), 8);
			if (locale.file === "zh") await audit(page, "service dialog");
			await page.keyboard.press("Tab");
			assert.equal(await page.locator("dialog .service-note:focus").count(), 1);
			await page.keyboard.press("Escape");
			await page.waitForSelector('#services-open[aria-expanded="false"]:focus');
		} else {
			await page.locator("#services-open").click();
			assert.equal(page.url(), origin + prefix + "services/");
			await page.goBack();
		}
		await page.locator(".creator-links a").last().click();
		await page.waitForSelector('#contact a[href="mailto:me@sayori.org"]');
		assert.equal(page.url(), origin + prefix + "about/#contact");
		assert.deepEqual(errors, []);
		console.log(locale.file, enabled ? "JS" : "no JS", "OK");
	} finally {
		await page.close();
	}
}

async function checkDelayedContent() {
	const { page, errors } = await open(320, 568, { locale: "en-US" });
	const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
	await page.route("https://wttr.in/**", route => route.fulfill({ headers, body: "⛅ +13°C" }));
	await page.route("https://comments.sayori.org/**", route => route.fulfill({
		headers, json: { data: [{ nick: "Visitor", comment: "<p>Hello from the garden!</p>" }] },
	}));
	await page.goto(origin + "/en/");
	await page.waitForSelector(".side-note:not(.is-entering)");
	await page.waitForSelector(".weather-info:not(:empty)");
	for (const width of [320, 390, 844, 1024]) {
		await page.setViewportSize({ width, height: 700 });
		await checkLayout(page, "guestbook " + width);
		const overlaps = await page.evaluate(() => {
			const rect = selector => document.querySelector(selector).getBoundingClientRect();
			const pairs = [[".weather-info", ".creator-role"], [".weather-info", ".page-language"],
				[".side-note", ".sticky-note"], [".side-note-tear", ".sticky-note"]];
			return pairs.filter(([a, b]) => {
				const x = rect(a), y = rect(b);
				return x.top < y.bottom && y.top < x.bottom && x.left < y.right && y.left < x.right;
			});
		});
		assert.deepEqual(overlaps, [], width + " " + JSON.stringify(overlaps));
	}
	await page.locator(".side-note-tear").click();
	await page.waitForSelector(".side-note", { state: "detached" });
	assert.deepEqual(errors, []);
	await page.close();
	console.log("Mock weather and guestbook, responsive note layout and tear action OK");
}

async function checkInteractions() {
	const { page, errors } = await open(390, 844, { reducedMotion: "reduce", hasTouch: true });
	await page.goto(origin + "/");
	await page.locator(".page-language select").selectOption("en");
	await page.waitForURL(origin + "/en/");
	await page.locator(".game-photo button").tap();
	await page.waitForSelector('.game-photo img[src$="-night.webp"]');
	await page.locator(".music-btn").tap();
	assert.match(await page.locator("#music-frame").getAttribute("src"), /youtube-nocookie|music\.163/);
	await page.locator(".corner-fold").tap();
	await page.waitForSelector("#terminal-input:focus");
	await page.locator("#terminal-input").fill("/help");
	await page.keyboard.press("Enter");
	await page.waitForSelector("#terminal-output :text('/restore')");
	await page.locator("#terminal-input").fill("/restore");
	await page.keyboard.press("Enter");
	await page.waitForSelector(".corner-fold:focus");
	await page.goto(origin + "/?paper=0617");
	await page.waitForSelector("#p34-desk", { state: "attached" });
	assert.deepEqual(errors, []);
	await page.close();
	console.log("Touch, language, player source, terminal and Project 34 mount OK");
}

try {
	console.log("Chromium", browser.version());
	for (const locale of RESUME_LOCALES) {
		if (process.env.ONLY && locale.file !== process.env.ONLY) continue;
		for (const enabled of [true, false]) await checkLocale(locale, enabled);
	}
	await checkDelayedContent();
	await checkInteractions();
} finally {
	await browser.close();
}
