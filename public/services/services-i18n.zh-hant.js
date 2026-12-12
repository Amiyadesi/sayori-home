// The locale HTML already contains every service. The shared router handles language changes.
if (new URLSearchParams(location.search).get("paper") === "0617") {
	import("/paper-material.js?v=20261211-desk2")
		.then(({ initPaperMaterial }) => initPaperMaterial())
		.catch(error => console.error("Abnormal page unavailable", error));
}
window.SayoriI18n?.ready();
