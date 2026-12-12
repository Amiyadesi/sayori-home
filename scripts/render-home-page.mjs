import fs from "node:fs";
import { RESUME_LOCALES as locales } from "./resume-content.mjs";

const template = fs.readFileSync(new URL("./home-page.html", import.meta.url), "utf8");
const origin = "https://sayori.org";
const blog = "https://blog.sayori.org";
const home = ({ base }) => base ? "/" + base + "/" : "/";
const gameUrl = "https://amiya-desi.itch.io/watchkeeper";
const itchProfile = "https://amiya-desi.itch.io/";
const sourceUrl = "https://github.com/Amiyadesi/enhance_save_system";

function escape(value) {
	if (typeof value !== "string" || !value.trim()) throw new Error("Missing home page text");
	return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const scriptJson = value => JSON.stringify(value).replaceAll("<", "\\u003c");

function localUrl(href, locale) {
	const url = new URL(href, origin);
	if (url.protocol !== "https:" || !/^(?:https:\/\/|\/(?!\/))/.test(href)) throw new Error("Invalid home link: " + href);
	if (url.origin === blog && url.pathname === "/") return blog + home(locale);
	if (url.origin === blog && url.pathname === "/guestbook/" && locale.base) {
		return blog + (locale.derived ? "/zh-hant/" : "/en/") + "guestbook/";
	}
	if (url.origin !== origin) return url.href;
	const prefix = /^\/(about|services|social|resume|games)\//.test(url.pathname) ? home(locale) : "/";
	return prefix + url.pathname.slice(1) + url.search + url.hash;
}

function entryHtml({ num, href, external, title, desc, action }) {
	const services = action === "services";
	const attrs = services ? ' id="services-open" aria-haspopup="dialog" aria-controls="services-note"' : external ? ' target="_blank" rel="noopener"' : "";
	return `<a href="${escape(href)}" class="entry${services ? " services-entry" : ""}"${attrs}>
							<span class="entry-num">${escape(num)}</span>
							<span class="entry-body">
								<span class="entry-title">${escape(title)}</span>
								<span class="entry-desc">${escape(desc)}</span>
							</span>
							<span class="entry-arrow" aria-hidden="true">${services ? "↓" : "→"}</span>
							<span class="entry-underline" aria-hidden="true"></span>
						</a>`;
}

function serviceHtml({ href, index, title, desc, external }) {
	const attrs = external !== false && href.startsWith("https://") ? ' target="_blank" rel="noopener"' : "";
	return `<a class="service-note service-note-large" href="${escape(href)}"${attrs}>
						<span class="service-index">${escape(index)}</span>
						<strong>${escape(title)}</strong>
						<em>${escape(desc)}</em>
					</a>`;
}

function structuredData({ locale, canonical, meta, links }) {
	const id = name => ({ "@id": origin + "/#" + name });
	const person = id("person");
	const list = { "@id": canonical + "#public-entry-list" };
	const image = origin + "/assets/generated/sayori-lineart.webp";
	const address = "mailto:me@sayori.org";
	const name = "Amiya_desi";
	return scriptJson({
		"@context": "https://schema.org",
		"@graph": [
			{ "@type": "Person", ...person, name, alternateName: "Amiya", url: origin + "/", email: address,
				sameAs: ["https://github.com/Amiyadesi", itchProfile, blog + "/", "https://space.bilibili.com/3546919890585725",
					"https://www.youtube.com/@Amiya_desi", "https://x.com/amiyadesiwa", "https://www.nodeloc.com/u/amiya_desi/summary"],
				knowsAbout: ["Godot", "Game development", "Open source", "Web publishing"] },
			{ "@type": ["Organization", "Brand"], ...id("brand"), name, alternateName: ["Amiya's Desk", "Amiya的书桌"],
				url: origin + "/", logo: image, email: address, founder: person, owner: person,
				contactPoint: { "@type": "ContactPoint", contactType: "public contact", email: "me@sayori.org", url: origin + "/about/#contact", availableLanguage: ["zh-CN", "en"] } },
			{ "@type": "WebSite", ...id("website"), name: meta.siteName, url: origin + "/", creator: person,
				publisher: id("brand"), inLanguage: locales.map(item => item.htmlLang), hasPart: [{ "@id": blog + "/#blog" }, list] },
			{ "@type": "WebPage", "@id": canonical + "#webpage", name: meta.title, url: canonical,
				description: meta.description, inLanguage: locale.htmlLang, isPartOf: id("website"), about: person,
				mainEntity: list, primaryImageOfPage: { "@type": "ImageObject", url: image } },
			{ "@type": "ItemList", ...list, name: meta.title,
				itemListElement: links.map(({ title, href }, i) => ({ "@type": "ListItem", position: i + 1, name: title, url: new URL(href, origin).href })) },
			{ "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb",
				itemListElement: [{ "@type": "ListItem", position: 1, name: meta.siteName, item: canonical }] },
		],
	});
}

export function renderHomePage(locale, config, terminal, gate) {
	const { surface, meta, services, music } = config;
	const feature = surface.feature;
	const path = home(locale);
	const canonical = origin + path;
	const journalUrl = blog + path + "posts/osgj-finished/";
	const gamesUrl = path + "games/";
	const resumeUrl = path + "resume/";
	const contactUrl = path + "about/#contact";
	const local = item => ({ ...item, href: localUrl(item.action === "services" ? "/services/" : item.href, locale) });
	const entries = surface.entries.map(local);
	const items = services.items.map(local);
	const links = [
		{ title: feature.game, href: gameUrl }, { title: feature.journal, href: journalUrl },
		{ title: feature.more, href: gamesUrl }, { title: feature.source, href: sourceUrl },
		{ title: feature.portfolio, href: resumeUrl }, { title: feature.contact, href: contactUrl },
		...entries, ...items.filter(item => !entries.some(entry => entry.href === item.href)),
	];
	const text = {
		...feature, title: meta.title, description: meta.description, siteName: meta.siteName, theme: meta.themeColor,
		lang: locale.htmlLang, canonical, ogLocale: locale.ogLocale, gameUrl, gamesUrl, sourceUrl, journalUrl, resumeUrl, contactUrl,
		heart: surface.heartAriaLabel, piano: music.pianoAriaLabel, music: music.buttonLabel, name: surface.title,
		navLabel: surface.entryAriaLabel, footer: surface.footerNotice, version: surface.version,
		fold: surface.foldAriaLabel, hint: surface.foldHint, back: services.backLabel, kicker: services.kicker,
		servicesTitle: services.title, intro: services.intro, footnote: services.footnote, terminal: terminal.layerAriaLabel,
		close: terminal.closeAriaLabel, minimize: terminal.minimizeAriaLabel, command: terminal.ariaLabel,
	};
	const markup = {
		gate, schema: structuredData({ locale, canonical, meta, links }),
		settings: scriptJson({ tracks: music.tracks, links: config.links, stickyQuotes: surface.stickyQuotes }),
		alternates: [...locales, { hreflang: "x-default" }].map(item =>
			`<link rel="alternate" hreflang="${item.hreflang}" href="${origin}${home(item)}" />`).join("\n\t\t"),
		entries: entries.map(entryHtml).join("\n\t\t\t\t\t\t"),
		servicesBoard: items.map(serviceHtml).join("\n\t\t\t\t\t"),
		language: locale.file === "en" ? '<a href="/" lang="zh-CN" data-sayori-language="zh-Hans">简体中文</a>'
			: '<a href="/en/" lang="en" data-sayori-language="en">EN</a>',
	};
	return template.replace(/\{\{#zh\}\}([\s\S]*?)\{\{\/zh\}\}/g, (_, fragment) => locale.base ? "" : fragment)
		.replace(/\{\{(\w+)\}\}/g, (_, key) => markup[key] ?? escape(text[key]))
		.replace(/[ \t]+$/gm, "");
}
