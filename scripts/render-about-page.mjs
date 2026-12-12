import { RESUME_LOCALES as locales } from "./resume-content.mjs";

const origin = "https://sayori.org";
const home = ({ base }) => base ? `/${base}/` : "/";
const copy = {
	zh: ["Amiya 的书桌", "独立软件开发者", "作品", "联系我", "已复制邮箱", "请手动复制邮箱"],
	"zh-hant": ["Amiya 的書桌", "獨立軟體開發者", "作品", "聯絡我", "已複製信箱", "請手動複製信箱"],
	en: ["Amiya’s Desk", "Independent software developer", "Projects", "Contact", "Email address copied", "Please copy the address manually"],
	ja: ["Amiya の机", "個人ソフトウェア開発者", "作品", "連絡先", "アドレスをコピーしました", "手動でコピーしてください"],
	fr: ["Le bureau d’Amiya", "Développement logiciel indépendant", "Projets", "Contact", "Adresse copiée", "Copiez l’adresse manuellement"],
	ko: ["Amiya의 책상", "독립 소프트웨어 개발자", "작품", "연락처", "주소를 복사했습니다", "주소를 직접 복사해 주세요"],
	es: ["El escritorio de Amiya", "Desarrollo de software independiente", "Proyectos", "Contacto", "Correo copiado", "Copia la dirección manualmente"],
	de: ["Amiyas Schreibtisch", "Unabhängige Softwareentwicklung", "Projekte", "Kontakt", "E-Mail-Adresse kopiert", "Bitte die Adresse manuell kopieren"],
	"pt-br": ["A mesa de Amiya", "Desenvolvimento independente de software", "Projetos", "Contato", "E-mail copiado", "Copie o endereço manualmente"],
};

function escape(value) {
	return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function link({ label, href }, locale) {
	if (!/^https?:\/\//i.test(href) && !/^\/(?!\/)/.test(href)) throw new Error(`Invalid About link: ${href}`);
	const url = new URL(href, origin);
	// Only the three full blog editions include guestbook, about and sponsor.
	if (url.origin === "https://blog.sayori.org") {
		if (["/", "/rss.xml"].includes(url.pathname)) {
			url.pathname = home(locale) + url.pathname.slice(1);
		} else if (["/guestbook/", "/about/", "/sponsor/"].includes(url.pathname)) {
			url.pathname = (locale.translated ? "/en/" : home(locale)) + url.pathname.slice(1);
		}
	}
	return `<a href="${escape(url.href)}" target="_blank" rel="noopener">${escape(label)}</a>`;
}

function richText(item, locale) {
	if (typeof item === "string") return escape(item);
	const { text, links = [] } = item;
	let html = "", cursor = 0;
	const additional = [];
	for (const ref of links) {
		const index = text.indexOf(ref.label, cursor);
		// A translation may list a source link without using the label in prose.
		if (index < 0) {
			additional.push(link(ref, locale));
			continue;
		}
		html += escape(text.slice(cursor, index)) + link(ref, locale);
		cursor = index + ref.label.length;
	}
	return [html + escape(text.slice(cursor)), ...additional].join(" · ");
}

function sectionHtml(section, locale, isProjects) {
	const parts = [];
	if (section.heading) parts.push(`<h2>${escape(section.heading)}</h2>`);
	for (const p of section.paragraphs ?? []) parts.push(`<p>${richText(p, locale)}</p>`);
	if (section.code) parts.push(`<code class="letter-code">${escape(section.code)}</code>`);
	if (section.intro) parts.push(`<p class="letter-list-intro">${escape(section.intro)}</p>`);
	if (section.items?.length) {
		const items = section.items.map(item => `<li>${richText(item, locale)}</li>`);
		parts.push(`<ul class="letter-list">\n\t\t\t\t\t\t\t${items.join("\n\t\t\t\t\t\t\t")}\n\t\t\t\t\t\t</ul>`);
	}
	return `<section class="letter-section"${isProjects ? ' id="projects" tabindex="-1"' : ""}>
						${parts.join("\n\t\t\t\t\t\t")}
					</section>`;
}

export function renderAboutPage({ language, meta, letter, contact, faq }) {
	const locale = locales.find(({ file }) => file === language);
	const [desk, role, projects, contactLabel, copied, manual] = copy[language];
	const canonical = origin + home(locale) + "about/";
	const title = escape(meta.title), description = escape(meta.description);
	const sections = letter.sections ?? [];
	const works = sections.find(section => section.items?.some(item =>
		item.links?.some(({ href }) => /^https:\/\/amiya-desi\.itch\.io\/.+/.test(href))));
	const questions = faq.items ?? [];
	const graph = [
		{
			"@type": "ProfilePage", "@id": canonical + "#webpage", name: meta.title,
			url: canonical, description: meta.description, inLanguage: locale.htmlLang,
			isPartOf: { "@id": origin + "/#website" }, about: { "@id": origin + "/#person" },
			mainEntity: { "@id": origin + "/#person", "@type": "Person", name: "Amiya_desi", url: origin + "/" },
		},
		{
			"@type": "BreadcrumbList", itemListElement: [
				{ "@type": "ListItem", position: 1, name: desk, item: origin + home(locale) },
				{ "@type": "ListItem", position: 2, name: meta.title, item: canonical },
			],
		},
	];
	if (questions.length) graph.push({
		"@type": "FAQPage", "@id": canonical + "#letter-faq", url: canonical, name: faq.title,
		mainEntity: questions.map(({ question, answer }) => ({
			"@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
		})),
	});
	const schema = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c");
	const languageLinks = locales.filter(l => l !== locale).map(l =>
		`<a href="${home(l)}about/" hreflang="${l.hreflang}" lang="${l.htmlLang}">${l.label}</a>`);
	if (contact.email && !/^[^\s@?#]+@[^\s@?#]+$/.test(contact.email)) throw new Error("Invalid About email");
	return `<!doctype html>
<html lang="${locale.htmlLang}" data-sayori-analytics-site="about">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
		<meta name="theme-color" content="${escape(meta.themeColor)}" />
		<meta name="description" content="${description}" />
		<meta name="robots" content="index, follow, max-image-preview:large" />
		<title>${title}</title>
		<link rel="icon" href="/favicon.png" type="image/png" />
		<link rel="canonical" href="${canonical}" />
		${locales.map(l => `<link rel="alternate" hreflang="${l.hreflang}" href="${origin}${home(l)}about/" />`).join("\n\t\t")}
		<link rel="alternate" hreflang="x-default" href="${origin}/about/" />
		<script src="/i18n-bootstrap.js?v=20261211-desk2"></script>
		<script defer src="/i18n-router.js?v=20261123-home9"></script>
		<meta property="og:site_name" content="${desk}" />
		<meta property="og:title" content="${title}" />
		<meta property="og:description" content="${description}" />
		<meta property="og:url" content="${canonical}" />
		<meta property="og:type" content="profile" />
		<meta property="og:locale" content="${locale.ogLocale}" />
		<meta property="og:image" content="https://sayori.org/assets/generated/sayori-lineart.webp" />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content="${title}" />
		<meta name="twitter:description" content="${description}" />
		<meta name="twitter:image" content="https://sayori.org/assets/generated/sayori-lineart.webp" />
		<link rel="stylesheet" href="/about/about.css?v=20261212-letter" />
		<script type="application/ld+json" id="about-schema">${schema}</script>
		<link rel="stylesheet" href="/paper-trace.css?v=20261104-flow" />
	</head>
	<body class="about-page">
		<div class="desk-surface">
			<div class="desk-grain" aria-hidden="true"></div>
			<header class="desk-toolbar">
				<a class="desk-back" id="letter-back" href="${home(locale)}">${escape(letter.backLabel)}</a>
				<details data-sayori-language="${locale.id}">
					<summary>${locale.label}</summary>
					<div>${languageLinks.join("\n\t\t\t\t\t")}</div>
				</details>
			</header>
			<main class="letter-paper" id="main-content" aria-label="${escape(letter.ariaLabel)}">
				<span class="letter-tape" aria-hidden="true"></span>
				<span class="letter-pin" aria-hidden="true"></span>
				<header class="letter-head">
					<p class="letter-kicker" id="letter-kicker">${escape(letter.kicker)}</p>
					<h1 class="letter-title" id="letter-title">${escape(letter.title)}</h1>
					<span class="letter-stamp" id="letter-stamp">${escape(letter.dateStamp)}</span>
					<p class="letter-intro" id="letter-intro">${escape(letter.intro)}</p>
					<nav class="letter-shortcuts letter-list" aria-label="${escape(letter.ariaLabel)}">
						${works ? `<a href="#projects">${projects} ↓</a>` : ""}
						<a href="#contact">${contactLabel} ↓</a>
						<a id="letter-resume" href="${home(locale)}resume/">${escape(letter.resume.label)}</a>
					</nav>
				</header>
				<div id="letter-sections">
					${sections.map(s => sectionHtml(s, locale, s === works)).join("\n\t\t\t\t\t")}
				</div>
				<footer class="letter-sign">
					<span class="sign-line" id="sign-line">${escape(letter.signature?.line)}</span>
					<p class="letter-ps" id="letter-ps">${escape(letter.signature?.ps)}</p>
				</footer>
				<section class="letter-faq" id="letter-faq" aria-labelledby="faq-title"${questions.length ? "" : " hidden"}>
					<h2 id="faq-title">${escape(faq.title)}</h2>
					<div id="faq-items">
						${questions.map(q => `<details><summary>${escape(q.question)}</summary><p>${escape(q.answer)}</p></details>`).join("\n\t\t\t\t\t\t")}
					</div>
				</section>
				<section class="letter-contact" id="contact" tabindex="-1" aria-labelledby="contact-title">
					<h2 id="contact-title">${escape(contact.title)}</h2>
					${contact.email ? `<div class="email-row">
						<a class="contact-email" id="contact-email" href="mailto:${escape(contact.email)}">${escape(contact.email)}</a>
						<button type="button" class="copy-email" hidden aria-describedby="contact-email" data-copied="${copied}" data-manual="${manual}">${escape(contact.emailLabel)}</button>
						<span role="status"></span>
					</div>` : ""}
					<nav class="contact-links" id="contact-links" aria-label="${escape(contact.linksAriaLabel)}">
						${contact.links.map(item => link(item, locale)).join("\n\t\t\t\t\t\t")}
					</nav>
				</section>
			</main>
		</div>
		<footer class="desk-foot">
			<span id="foot-notice">Amiya_desi · ${role}</span>
			<a href="${home(locale)}">${escape(letter.backLabel)}</a>
		</footer>
		<script defer src="/about/about.js?v=20261212-letter"></script>
		<script defer src="/analytics.notebook.js?v=20261121-first-party"></script>
	</body>
</html>
`;
}
