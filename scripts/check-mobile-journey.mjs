// Follow the two sites in one touch browser, serving built files at their public origins.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { devices, webkit } from "playwright";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.join(root, "output", "mobile");
const home = "https://sayori.org";
const blog = "https://blog.sayori.org";
const roots = {
	[home]: path.join(root, "public"),
	[blog]: path.resolve(process.env.BLOG_DIST || path.join(root, "../sayori-blog/dist")),
};
fs.mkdirSync(out, { recursive: true });
const browser = await webkit.launch();
console.log("WebKit", browser.version());

async function check(lang, width) {
	const prefix = lang === "zh" ? "/" : "/" + lang + "/";
	const page = await browser.newPage({
		...devices["iPhone 13"], viewport: { width, height: width === 320 ? 568 : 844 },
		locale: lang === "zh" ? "zh-CN" : lang, serviceWorkers: "block",
	});
	const errors = [];
	page.setDefaultTimeout(9000);
	page.on("pageerror", error => errors.push(error.message));
	await page.route("**/*", async route => {
		const url = new URL(route.request().url());
		const folder = roots[url.origin];
		if (!folder) return route.abort();
		if (url.pathname.startsWith("/api/")) return route.fulfill({ json: {} });
		const file = path.join(folder, decodeURIComponent(url.pathname), url.pathname.endsWith("/") ? "index.html" : "");
		if (!file.startsWith(folder + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
			errors.push("Missing " + url.href);
			return route.fulfill({ status: 404, body: "" });
		}
		return route.fulfill({ path: file });
	});
	const capture = async name => {
		await page.screenshot({ path: path.join(out, lang + "-" + name + ".png"), scale: "css" });
		const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
		assert.ok(excess <= 1, lang + " " + name + " horizontal overflow " + excess);
	};
	try {
		await page.goto(home + prefix);
		await page.waitForSelector("body[data-surface-ready]");
		await capture("desk");
		await page.locator(".game-photo button").tap();
		await page.waitForSelector('.game-photo img[src$="-night.webp"]');
		await page.locator("#services-open").tap();
		await page.waitForSelector("#services-note[open]");
		await page.locator("#services-note").evaluate(dialog => Promise.all(dialog.getAnimations().map(a => a.finished)));
		await page.waitForFunction(() => {
			const dialog = document.querySelector("dialog[open]");
			const r = dialog.getBoundingClientRect();
			return getComputedStyle(dialog).opacity === "1" && r.top >= 0 && r.bottom <= innerHeight + 1;
		});
		await capture("dialog");
		await page.locator("#services-close").tap();
		await page.waitForSelector('#services-open[aria-expanded="false"]');
		await page.locator('.game-links a[href*="osgj-finished"]').tap();
		await page.waitForURL(blog + prefix + "posts/osgj-finished/");
		await page.waitForSelector("#post-title");
		await capture("recap");
		await page.locator('.game-links a[href*="osgj-log-1"]').tap();
		await page.waitForURL(blog + prefix + "posts/osgj-log-1/");
		await page.waitForSelector("#post-title");
		await page.locator('.game-links a[href$="/games/"]').tap();
		await page.waitForURL(home + prefix + "games/");
		await page.locator('[data-filter="source"]').tap();
		assert.equal(await page.locator("article:visible").count(), 5);
		await page.locator('#last-minute-echo a[href*="/posts/after-gmtk/"]').tap();
		await page.waitForURL(blog + prefix + "posts/after-gmtk/");
		await page.waitForSelector("#post-title");
		await page.goto(blog + prefix);
		await capture("blog");
		await page.locator('.desk-work-links a[href*="resume/"]').tap();
		await page.waitForURL(home + prefix + "resume/");
		await capture("resume");
		await page.goto(blog + prefix + "posts/after-gmtk/");
		await page.locator('.markdown-content a[href*="essays/#thanks-encourage"]').first().tap();
		await page.waitForSelector("details#thanks-encourage[open]");
		assert.equal(page.url(), blog + prefix + "essays/#thanks-encourage");
		assert.deepEqual(errors, []);
		console.log(lang, width, "desk → photo → services → retrospective → devlog → source filter → GMTK, blog → portfolio, GMTK → essay OK");
	} finally {
		await page.close();
	}
}

try {
	for (const [lang, width] of [["zh", 390], ["en", 320], ["de", 320], ["ja", 390]]) await check(lang, width);
} finally {
	await browser.close();
}
