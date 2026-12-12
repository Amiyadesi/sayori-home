(() => {
	'use strict';

	// The letter and mailto link are usable even when scripts are blocked.
	const email = document.getElementById('contact-email');
	const copy = document.querySelector('.copy-email');
	if (email && copy && navigator.clipboard?.writeText) {
		const status = document.querySelector('.email-row [role="status"]');
		let reset;
		copy.hidden = false;
		copy.addEventListener('click', async () => {
			clearTimeout(reset);
			try {
				await navigator.clipboard.writeText(email.textContent);
				status.textContent = copy.dataset.copied;
			} catch {
				// Keep native email navigation separate from the copy action.
				const range = document.createRange();
				range.selectNodeContents(email);
				const selection = window.getSelection();
				selection?.removeAllRanges();
				selection?.addRange(range);
				status.textContent = copy.dataset.manual;
			}
			reset = setTimeout(() => { status.textContent = ''; }, 3500);
		});
	}

	window.SayoriI18n?.ready?.();
	if (new URLSearchParams(location.search).get('paper') === '0617') {
		import('/paper-material.js?v=20261211-desk2')
			.then(({ initPaperMaterial }) => initPaperMaterial())
			.catch(() => window.dispatchEvent(new Event('p34:entry-error')));
	}
})();
