export const LOCALES = new Set(["zh-Hans", "zh-Hant", "en"]);

export function localeFromCountry(country) {
	const code = String(country || "").toUpperCase();
	if (code === "CN") return "zh-Hans";
	if (code === "HK" || code === "MO" || code === "TW") return "zh-Hant";
	return "en";
}

// The first Chinese or English language the browser asks for, in its order of preference.
export function localeFromLanguages(header) {
	const wanted = String(header || "")
		.split(",")
		.map((part) => {
			const [tag, ...params] = part.trim().toLowerCase().split(";");
			const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
			return { tag, q: q ? Number(q.slice(2)) : 1 };
		})
		.filter((entry) => entry.q > 0)
		.sort((left, right) => right.q - left.q);
	for (const { tag } of wanted) {
		const [language, ...rest] = tag.split("-");
		if (language === "en") return "en";
		if (language !== "zh") continue;
		if (rest.includes("hans")) return "zh-Hans";
		return rest.some((part) => ["hant", "tw", "hk", "mo"].includes(part)) ? "zh-Hant" : "zh-Hans";
	}
	return null;
}

export function readCookie(request, name) {
	const cookie = request.headers.get("cookie") || "";
	for (const part of cookie.split(";")) {
		const [key, ...value] = part.trim().split("=");
		if (key === name) return decodeURIComponent(value.join("="));
	}
	return null;
}

export function localeCookie(locale, permanent = false) {
	return [
		`${permanent ? "sayori_locale" : "sayori_locale_auto"}=${encodeURIComponent(locale)}`,
		"Domain=.sayori.org",
		"Path=/",
		"SameSite=Lax",
		"Secure",
		...(permanent ? ["Max-Age=31536000"] : []),
	].join("; ");
}

export function requestLocale(request) {
	const manual = readCookie(request, "sayori_locale");
	if (LOCALES.has(manual)) return { locale: manual, setCookie: null };
	const automatic = readCookie(request, "sayori_locale_auto");
	if (LOCALES.has(automatic)) return { locale: automatic, setCookie: null };
	const locale =
		localeFromLanguages(request.headers.get("accept-language")) ||
		localeFromCountry(request.cf?.country || request.headers.get("cf-ipcountry"));
	return { locale, setCookie: localeCookie(locale) };
}
