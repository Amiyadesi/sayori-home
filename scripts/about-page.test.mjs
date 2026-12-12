import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { renderAboutPage } from "./render-about-page.mjs";
import { RESUME_LOCALES } from "./resume-content.mjs";

const read = name => fs.readFileSync(new URL(`../public/${name}`, import.meta.url), "utf8");
const data = file => JSON.parse(read(`assets/data/about-${file}.json`));
const schema = html => JSON.parse(html.match(/id="about-schema">([\s\S]+?)<\/script>/)[1])["@graph"];

test("the whole letter, projects, FAQ, and contact links work without fetching JSON", () => {
	for (const { file, base, translated } of RESUME_LOCALES) {
		const root = base ? `/${base}/` : "/";
		const config = data(file);
		const html = read(root.slice(1) + "about/index.html");
		assert.equal(html, renderAboutPage(config), file);
		assert.equal(html.match(/class="letter-section"/g).length, config.letter.sections.length);
		assert.equal(html.match(/<details>/g).length, config.faq.items.length);
		assert.match(html, /href="#projects"[\s\S]*id="projects"/);
		assert.match(html, /href="#contact"[\s\S]*id="contact"/);
		assert.ok(html.includes(`id="letter-back" href="${root}">${config.letter.backLabel}</a>`));
		assert.ok(html.includes(`href="mailto:${config.contact.email}"`));
		assert.ok(html.includes(`href="https://blog.sayori.org${root}"`));
		assert.ok(html.includes(`href="https://blog.sayori.org${translated ? "/en/" : root}guestbook/"`));
		assert.ok(html.includes('href="https://github.com/Amiyadesi/enhance_save_system"'));
		assert.ok(html.includes('href="https://github.com/Amiyadesi/geoscore"'));
		assert.ok(html.includes('href="https://amiya-desi.itch.io/delaytrace"'));
		const [page, crumbs, faq] = schema(html);
		assert.equal(page["@id"], `https://sayori.org${root}about/#webpage`);
		assert.equal(crumbs.itemListElement.at(-1).item, page.url);
		assert.equal(faq.mainEntity.length, config.faq.items.length);
	}
	assert.doesNotMatch(read("about/about.js"), /\bfetch\s*\(/);
});

test("About escapes rich text and JSON-LD, rejects executable links, and keeps unmentioned sources", () => {
	const config = data("en");
	const input = '</script><script>alert("X")</script>';
	config.faq.items[0].answer = input;
	config.letter.sections[0].items = [{
		text: input, links: [{ label: "Source", href: "https://example.com/source" }],
	}];
	const html = renderAboutPage(config);
	assert.ok(!html.includes(input));
	assert.ok(html.includes("&lt;/script&gt;"));
	assert.ok(html.includes('href="https://example.com/source"'));
	assert.equal(schema(html)[2].mainEntity[0].acceptedAnswer.text, input);
	config.contact.links[0].href = "javascript:alert(1)";
	assert.throws(() => renderAboutPage(config), /Invalid About link/);
});
