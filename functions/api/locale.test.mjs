import assert from "node:assert/strict";
import test from "node:test";

import { localeFromCountry, localeFromLanguages, requestLocale } from "../_lib/locale.js";
import { onRequestGet } from "./locale.js";

test("country mapping covers China, Greater China, and overseas", () => {
	assert.equal(localeFromCountry("CN"), "zh-Hans");
	for (const code of ["HK", "MO", "TW"]) assert.equal(localeFromCountry(code), "zh-Hant");
	for (const code of ["US", "JP", "XX", ""]) assert.equal(localeFromCountry(code), "en");
});

test("the browser's language comes before the country it is visiting from", () => {
	assert.equal(localeFromLanguages("zh-CN,zh;q=0.9,en;q=0.8"), "zh-Hans");
	assert.equal(localeFromLanguages("zh-TW"), "zh-Hant");
	assert.equal(localeFromLanguages("zh-Hans-HK"), "zh-Hans");
	assert.equal(localeFromLanguages("ja,en-US;q=0.7"), "en");
	assert.equal(localeFromLanguages("en;q=0.3, zh-HK;q=0.9"), "zh-Hant");
	for (const header of ["", null, "ja,ko;q=0.8", "*", "zh;q=0"]) assert.equal(localeFromLanguages(header), null);

	const abroad = new Request("https://sayori.org/api/locale", {
		headers: { "accept-language": "zh-CN", "cf-ipcountry": "US" },
	});
	assert.equal(requestLocale(abroad).locale, "zh-Hans");
	const visiting = new Request("https://sayori.org/api/locale", {
		headers: { "accept-language": "en-GB", "cf-ipcountry": "CN" },
	});
	assert.equal(requestLocale(visiting).locale, "en");
});

test("manual cookie wins and IP locale becomes a session cookie", () => {
	const manual = new Request("https://sayori.org/api/locale", {
		headers: { cookie: "sayori_locale=zh-Hant; sayori_locale_auto=en" },
	});
	assert.deepEqual(requestLocale(manual), { locale: "zh-Hant", setCookie: null });

	const firstVisit = new Request("https://sayori.org/api/locale", {
		headers: { "cf-ipcountry": "CN" },
	});
	const result = requestLocale(firstVisit);
	assert.equal(result.locale, "zh-Hans");
	assert.match(result.setCookie, /^sayori_locale_auto=zh-Hans;/);
	assert.doesNotMatch(result.setCookie, /Max-Age/);
});

test("API returns only locale and allows sayori.org subdomains", async () => {
	const response = onRequestGet({
		request: new Request("https://sayori.org/api/locale", {
			headers: { origin: "https://blog.sayori.org", "cf-ipcountry": "TW" },
		}),
	});
	assert.deepEqual(await response.json(), { locale: "zh-Hant" });
	assert.equal(response.headers.get("access-control-allow-origin"), "https://blog.sayori.org");
});
