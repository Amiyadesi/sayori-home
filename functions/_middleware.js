import { requestLocale } from "./_lib/locale.js";

export async function onRequest(context) {
	const response = await context.next();
	const { setCookie } = requestLocale(context.request);
	// Pages serves 404.html as a normal static asset at its clean URL, /404.
	const direct404 = response.status === 200 && new URL(context.request.url).pathname === "/404";
	if (!setCookie && !direct404) return response;
	const headers = new Headers(response.headers);
	if (setCookie) headers.append("set-cookie", setCookie);
	return new Response(response.body, {
		status: direct404 ? 404 : response.status,
		statusText: direct404 ? "Not Found" : response.statusText,
		headers,
	});
}
