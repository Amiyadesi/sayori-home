import fs from "node:fs";
import { RESUME_LOCALES as locales } from "./resume-content.mjs";
import { servicesContent } from "./services-content.mjs";

const template = fs.readFileSync(new URL("./services-page.html", import.meta.url), "utf8");
const homePath = ({ base }) => base ? `/${base}/` : "/";
const serviceUrl = locale => `https://sayori.org${homePath(locale)}services/`;
const portfolioLabel = {
	zh: "作品与简历", "zh-hant": "作品與履歷", en: "Work & résumé", ja: "作品と経歴",
	fr: "Projets et CV", ko: "작품 및 이력서", es: "Proyectos y CV", de: "Projekte und Lebenslauf", "pt-br": "Projetos e currículo",
};

function escapeHtml(text) {
	return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function badge(status, label) {
	return `<span class="status-stamp" data-status="${escapeHtml(status)}">${escapeHtml(label)}</span>`;
}

export function renderServicesPage(locale, toTraditional) {
	const copy = locale.derived
		? JSON.parse(toTraditional(JSON.stringify(servicesContent.zh)).replaceAll("軟件", "軟體"))
		: servicesContent[locale.file];
	const { hero, current, plans, boundaries, faq, footer } = copy;
	const home = homePath(locale);
	const canonical = serviceUrl(locale);

	function localize(href) {
		if (href === "https://blog.sayori.org/") return "https://blog.sayori.org" + home;
		if (href === "https://blog.sayori.org/rss.xml") return "https://blog.sayori.org" + home + "rss.xml";
		if (href === "https://blog.sayori.org/guestbook/" && locale.base) {
			// Only the three full editions include the guestbook.
			return `https://blog.sayori.org/${locale.derived ? "zh-hant" : "en"}/guestbook/`;
		}
		return href;
	}

	function links(items, depth, context) {
		return items.map(([href, label]) => {
			const url = localize(href);
			if (!/^(?:https:\/\/|mailto:|#|\/(?!\/))/.test(url)) throw new Error(`Invalid service URL: ${url}`);
			const name = context ? ` aria-label="${escapeHtml(label)} · ${escapeHtml(context)}"` : "";
			return `<a href="${escapeHtml(url)}"${name}>${escapeHtml(label)}</a>`;
		}).join("\n" + "\t".repeat(depth));
	}

	const schema = {
		"@context": "https://schema.org",
		"@type": "WebPage",
		"@id": canonical + "#webpage",
		name: copy.documentTitle,
		url: canonical,
		description: copy.description,
		inLanguage: locale.htmlLang,
		isPartOf: { "@id": "https://sayori.org/#website" },
		about: { "@id": "https://sayori.org/#person" },
		mainEntity: {
			"@type": "ItemList",
			name: current.title,
			itemListElement: current.items.map(({ title, links }, index) => ({
				"@type": "ListItem", position: index + 1, name: title, url: localize(links[0][0]),
			})),
		},
	};

	const values = {
		lang: locale.htmlLang, home, ogLocale: locale.ogLocale, canonical,
		title: escapeHtml(copy.documentTitle), description: escapeHtml(copy.description),
		alternates: locales.map(item => `<link rel="alternate" hreflang="${item.hreflang}" href="${serviceUrl(item)}" />`).join("\n\t\t"),
		schema: JSON.stringify(schema, null, "\t").replaceAll("<", "\\u003c"),
		siteName: escapeHtml(copy.siteName), navLabel: escapeHtml(copy.navLabel),
		navLinks: links(copy.nav, 4), localeLabel: locale.label,
		languageLinks: locales.map(item =>
			`<a href="${homePath(item)}services/" hreflang="${item.hreflang}" lang="${item.htmlLang}">${item.label}</a>`
		).join(" "),
		eyebrow: escapeHtml(hero.eyebrow), heading: escapeHtml(hero.title),
		lead: escapeHtml(hero.lead),
		note: escapeHtml(hero.note).replace("GeoScore", '<a href="https://geo.sayori.org/">GeoScore</a>'),
		legend: escapeHtml(hero.legend),
		statuses: hero.statuses.map(([status, label]) => badge(status, label)).join("\n\t\t\t\t\t\t\t"),
		currentTitle: escapeHtml(current.title), currentIntro: escapeHtml(current.intro),
		services: current.items.map(item => `<article class="service-card">
							${badge(item.status, item.statusLabel)}
							<h3>${escapeHtml(item.title)}</h3>
							<p>${escapeHtml(item.description)}</p>
							<div class="service-meta">${item.meta.map(label => `<span>${escapeHtml(label)}</span>`).join("")}</div>
							<div class="service-links">
								${links(item.links, 8, item.title)}
							</div>
						</article>`).join("\n\t\t\t\t\t\t"),
		sourceTitle: escapeHtml(current.sourceTitle), sourceBody: escapeHtml(current.sourceBody),
		plansTitle: escapeHtml(plans.title), plansIntro: escapeHtml(plans.intro),
		plans: plans.items.map(([status, label, title, description]) => `<article class="plan-card">
							${badge(status, label)}
							<h3>${escapeHtml(title)}</h3>
							<p>${escapeHtml(description)}</p>
						</article>`).join("\n\t\t\t\t\t\t"),
		boundariesTitle: escapeHtml(boundaries.title), boundariesIntro: escapeHtml(boundaries.intro),
		boundaries: boundaries.items.map(line => `<li>${escapeHtml(line)}</li>`).join("\n\t\t\t\t\t\t\t"),
		asideTitle: escapeHtml(boundaries.asideTitle),
		asideBody: boundaries.asideBody.map(line => `<p>${escapeHtml(line)}</p>`).join("\n\t\t\t\t\t\t\t"),
		asideLinks: links(boundaries.links, 8),
		faqTitle: escapeHtml(faq.title), faqIntro: escapeHtml(faq.intro),
		questions: faq.items.map(([question, answer]) => `<details>
							<summary>${escapeHtml(question)}</summary>
							<p>${escapeHtml(answer)}</p>
						</details>`).join("\n\t\t\t\t\t\t"),
		footer: escapeHtml(footer.text), footerLabel: escapeHtml(footer.label),
		footerLinks: links([[home, footer.links[0][1]], [home + "resume/", portfolioLabel[locale.file]], ...footer.links.slice(1)], 4),
	};
	return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
		if (!Object.hasOwn(values, key)) throw new Error(`Unknown service template field: ${key}`);
		return values[key];
	});
}
