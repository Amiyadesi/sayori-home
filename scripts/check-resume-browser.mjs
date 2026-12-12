// Run against the generated public files only. No requests leave the browser.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { RESUME_LOCALES } from "./resume-content.mjs";
import { resumePath } from "./render-resume-page.mjs";

const root = fileURLToPath(new URL("../public/", import.meta.url));
const out = fileURLToPath(new URL("../output/resume/", import.meta.url));
const origin = "https://sayori.org";
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
fs.mkdirSync(out, { recursive: true });

async function audit(page, location) {
	await page.addScriptTag({ path: axe });
	const violations = await page.evaluate(async () => {
		const runOnly = { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] };
		const result = await window.axe.run(document, { runOnly });
		return result.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]);
	});
	assert.deepEqual(violations, [], location + " " + JSON.stringify(violations));
}

async function check(locale, mode) {
	const url = origin + resumePath(locale);
	const page = await browser.newPage({
		viewport: { width: 320, height: 568 }, javaScriptEnabled: mode !== "noscript",
		locale: locale.htmlLang, reducedMotion: "reduce", serviceWorkers: "block",
	});
	const errors = [];
	page.setDefaultTimeout(7000);
	page.on("pageerror", error => errors.push(error.message));
	await page.route("**/*", route => {
		const request = new URL(route.request().url());
		if (request.origin !== origin || request.pathname.startsWith("/api/")) return route.abort();
		if (mode === "blocked" && request.pathname === "/resume/resume.js") return route.abort();
		const file = path.join(root, request.pathname, request.pathname.endsWith("/") ? "index.html" : "");
		if (!file.startsWith(root) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
			errors.push(request.pathname);
			return route.abort();
		}
		return route.fulfill({ path: file });
	});
	try {
		await page.goto(url);
		const works = page.locator('.menu-item[href="#works"]');
		const card = page.locator('#works [data-open="work-enhanced-save-system"]');
		const detail = page.locator("#work-enhanced-save-system");
		await works.press("Enter");
		await page.waitForURL(url + "#works");
		assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, locale.id);
		if (mode === "enabled") {
			await page.waitForSelector('#works[aria-modal="true"]');
			await page.locator(".file-icon img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
			await page.screenshot({ path: path.join(out, locale.file + "-works.png") });
			await page.keyboard.press("Shift+Tab");
			assert.equal(await page.evaluate(() => document.activeElement.closest(".win")?.id), "works");
			await page.keyboard.press("Tab");
			assert.equal(await page.evaluate(() => document.activeElement.dataset.control), "close");
			await audit(page, locale.id + " works");
			await card.click();
			await detail.locator(".work-back a").click();
			await page.waitForFunction(() => document.activeElement.dataset.open === "work-enhanced-save-system");
			assert.equal(await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest(".win")?.id), "works");
			await page.keyboard.press("Escape");
			await page.waitForSelector("html:not(.sheet-open)");
			assert.equal(await page.evaluate(() => document.activeElement.dataset.open), "works");
			await page.goForward();
			await page.goForward();
			await page.waitForSelector('#work-enhanced-save-system[aria-modal="true"]');
			await page.setViewportSize({ width: 1366, height: 768 });
			await page.waitForSelector("html.desktop-mode #work-enhanced-save-system.is-open");
			assert.equal(await page.locator("[inert]").count(), 0);
			await detail.locator('[data-control="maximize"]').click();
			await page.pdf({ path: path.join(out, locale.file + ".pdf"), preferCSSPageSize: true, printBackground: true });
			await page.goto(url);
			await page.waitForSelector("#awards.is-open");
			await page.screenshot({ path: path.join(out, locale.file + "-desktop.png") });
			for (const [width, height] of [[1366, 768], [1000, 660]]) {
				await page.setViewportSize({ width, height });
				await page.waitForFunction(() => {
					const [menu, hud, profile, awards] = [".menu", ".hud", "#whoami", "#awards"].map(selector => document.querySelector(selector).getBoundingClientRect());
					return menu.bottom < hud.top && menu.right < profile.left && profile.right < awards.left;
				});
			}
			await audit(page, locale.id + " desktop");
			await works.click();
		} else {
			assert.equal(await page.locator(".win:visible").count(), 17, locale.id);
			assert.equal(await page.locator(".file-source:visible").count(), 9, locale.id);
		}
		await page.locator("#works .win-intro a").click();
		await page.waitForURL(new URL("../games/", url).href);
		assert.equal(await page.locator("html").getAttribute("lang"), locale.htmlLang);
		assert.deepEqual(errors, [], locale.id + " " + JSON.stringify(errors));
	} finally {
		await page.close();
	}
}

try {
	for (const locale of RESUME_LOCALES) {
		for (const mode of ["enabled", "noscript", "blocked"]) await check(locale, mode);
		console.log(`${locale.file}: keyboard, resizing, PDF, axe, static fallback and games passed`);
	}
} finally {
	await browser.close();
}
