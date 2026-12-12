// Test built static pages without sending requests to itch.io or to production.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { chromium, webkit } from "playwright";
import { RESUME_LOCALES as locales } from "./resume-content.mjs";

const root = fileURLToPath(new URL("../public/", import.meta.url));
const out = fileURLToPath(new URL("../output/games/", import.meta.url));
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const origin = "https://sayori.org";
const touch = process.env.BROWSER === "webkit";
const browser = touch ? await webkit.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const widths = [320, 390, 844, 1440];
const names = ["all", "puzzle", "chase", "story", "source"];
const counts = [7, 3, 2, 2, 5];
fs.mkdirSync(out, { recursive: true });

async function layout(page, label) {
	const issues = await page.evaluate(() => {
		const problems = [];
		if (document.documentElement.scrollWidth > innerWidth + 1) problems.push("overflow");
		for (const el of document.querySelectorAll("a, button, select, summary, img")) {
			if (!el.getClientRects().length || el.matches("details:not([open]) nav a")) continue;
			el.scrollIntoView({ block: "center" });
			const r = el.getBoundingClientRect();
			const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
			const correct = el.tagName === "IMG" ? el.closest("article").querySelector(".play") : el;
			if (r.left < -1 || r.right > innerWidth + 1 || r.height < 43.9 || !correct.contains(hit)) {
				problems.push([el.outerHTML.slice(0, 75), r.width, r.height, hit?.tagName]);
			}
		}
		scrollTo(0, 0);
		return problems;
	});
	assert.deepEqual(issues, [], label + " " + JSON.stringify(issues));
}

async function audit(page, label) {
	await page.addScriptTag({ path: axe });
	const findings = await page.evaluate(async () => {
		const runOnly = { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] };
		const { violations } = await window.axe.run(document, { runOnly });
		return violations.map(v => [v.id, v.nodes.map(n => n.target)]);
	});
	assert.deepEqual(findings, [], label + " " + JSON.stringify(findings));
}

async function check(locale, enabled) {
	const prefix = locale.base ? "/" + locale.base + "/" : "/";
	const url = origin + prefix + "games/";
	const viewport = { width: 390, height: 844 };
	const page = await browser.newPage({
		viewport, javaScriptEnabled: enabled, locale: locale.htmlLang,
		hasTouch: touch, isMobile: touch, reducedMotion: "reduce", serviceWorkers: "block",
	});
	page.setDefaultTimeout(7000);
	const errors = [];
	page.on("pageerror", err => errors.push(err.message));
	await page.route("**/*", route => {
		const u = new URL(route.request().url());
		if (u.origin !== origin || u.pathname.startsWith("/api/")) return route.abort();
		const file = path.join(root, u.pathname, u.pathname.endsWith("/") ? "index.html" : "");
		if (!file.startsWith(root) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
			errors.push(u.pathname);
			return route.fulfill({ status: 404, body: "" });
		}
		return route.fulfill({ path: file });
	});
	const activate = locator => touch ? locator.tap() : locator.click();
	const visible = page.locator(".shelf article:visible");
	try {
		await page.goto(origin + prefix);
		await activate(page.locator('.game-links a[href$="/games/"]'));
		await page.waitForURL(url);
		assert.equal(await page.locator("html").getAttribute("lang"), locale.htmlLang);
		assert.equal(await visible.count(), 7);
		assert.equal(await page.locator(".filters").isVisible(), enabled);
		for (const width of widths) {
			await page.setViewportSize({ width, height: width === 844 ? 390 : width === 320 ? 568 : 900 });
			await layout(page, locale.file + "/" + width);
			if (!enabled) continue;
			await page.evaluate(() => { for (const image of document.images) image.loading = "eager"; });
			await page.waitForFunction(() => Array.from(document.images).every(image => image.complete && image.naturalWidth > 0));
			if (width === 390 || width === 1440) {
				const name = [browser.browserType().name(), locale.file, width].join("-");
				await page.screenshot({ path: path.join(out, name + ".png"), fullPage: true, scale: "css" });
				if (!touch) await audit(page, name);
			}
		}
		await page.setViewportSize(viewport);
		if (enabled) {
			for (const [index, key] of names.entries()) {
				const control = page.locator('[data-filter="' + key + '"]');
				if (touch) await control.tap();
				else await control.press("Enter");
				assert.equal(await control.getAttribute("aria-pressed"), "true");
				assert.equal(await visible.count(), counts[index]);
				assert.equal(await page.locator("output").textContent(), counts[index] + " / 7");
				if (key === "source") assert.equal(await visible.locator('a[href^="https://github.com/"]').count(), 5);
			}
			await page.goBack();
			await page.waitForSelector('[data-filter="story"][aria-pressed="true"]');
			await page.goForward();
			await page.waitForSelector('[data-filter="source"][aria-pressed="true"]');
			const lang = locale.base === "ja" ? "en" : "ja";
			await page.locator("select").selectOption(lang);
			await page.waitForURL(origin + "/" + lang + "/games/#source");
			assert.equal(await visible.count(), 5);
			await activate(page.locator('[data-filter="all"]'));
			assert.equal(await visible.count(), 7);
			await page.goto(url + "#watchkeeper");
			assert.ok(await page.locator("#watchkeeper").isVisible());
		} else {
			await activate(page.locator("summary"));
			await layout(page, locale.file + " language menu");
			assert.equal(await page.locator("nav a:visible").count(), 9);
		}
		if (enabled) {
			// Reflow at 200% without relying on the test runner's desktop zoom support.
			await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
			await page.setViewportSize({ width: 390, height: 844 });
			await layout(page, locale.file + " 200%");
		}
		assert.deepEqual(errors, []);
		console.log(locale.file, enabled ? "JS" : "no JS", widths.join("/"), "OK");
	} finally {
		await page.close();
	}
}

async function slowFilters(lang, width) {
	const page = await browser.newPage({ viewport: { width, height: 844 }, locale: "zh-CN" });
	let release;
	const gate = new Promise(resolve => { release = resolve; });
	await page.route("**/*", async route => {
		const u = new URL(route.request().url());
		if (u.origin !== origin) return route.abort();
		if (u.pathname === "/games/games.js") await gate;
		const file = path.join(root, u.pathname, u.pathname.endsWith("/") ? "index.html" : "");
		return route.fulfill({ path: file });
	});
	try {
		await page.goto(origin + "/" + lang + "games/", { waitUntil: "commit" });
		const cover = page.locator("#retrace img");
		await page.waitForSelector("header select");
		const before = await cover.boundingBox();
		release();
		await page.waitForSelector(".filters:not([hidden])");
		const after = await cover.boundingBox();
		assert.ok(Math.abs(after.y - before.y) <= 1, "Loading the filters moved the cover in " + lang);
	} finally {
		release();
		await page.close();
	}
}

try {
	console.log(browser.browserType().name(), browser.version());
	if (!touch) {
		for (const [lang, width] of [["", 390], ["de/", 320], ["pt-br/", 390], ["en/", 1440]]) {
			await slowFilters(lang, width);
		}
		console.log("Deferred filters preserve the first cover position");
	}
	for (const locale of locales) {
		if (process.env.ONLY && locale.file !== process.env.ONLY) continue;
		for (const enabled of [true, false]) await check(locale, enabled);
	}
} finally {
	await browser.close();
}
