(() => {
	const bar = document.querySelector(".filters");
	const buttons = [...bar.querySelectorAll("button")];
	const games = [...document.querySelectorAll(".shelf article")];

	function applyFilter() {
		const selected = buttons.find(button => "#" + button.dataset.filter === location.hash) || buttons[0];
		const filter = selected.dataset.filter;
		let visible = 0;
		for (const button of buttons) button.setAttribute("aria-pressed", String(button === selected));
		for (const game of games) {
			game.hidden = filter !== "all" && !(filter === "source"
				? game.querySelector('a[href^="https://github.com/"]')
				: game.dataset.genre === filter);
			if (!game.hidden) visible++;
		}
		bar.querySelector("output").textContent = visible + " / " + games.length;
	}
	for (const button of buttons) {
		button.addEventListener("click", () => {
			if (button.getAttribute("aria-pressed") === "true") return;
			const hash = button === buttons[0] ? "" : "#" + button.dataset.filter;
			history.pushState(null, "", location.pathname + location.search + hash);
			applyFilter();
		});
	}
	window.addEventListener("hashchange", applyFilter);
	window.addEventListener("pageshow", applyFilter);
	applyFilter();
	bar.hidden = false;
})();
