/**
 * Client runtime entry point. The board carries no island: a position's link opens the dialog
 * beside it, and the lazy frame waiting in that dialog fetches the position once it shows.
 * Without script the link leads to the position's own page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { run } from "remix/component";

/**
 * Opens the dialog a link names in `data-opens`. A click meant for a new tab or a download
 * keeps its own meaning, since the link leads to the same position.
 */
document.addEventListener("click", (event) => {
	if (event.defaultPrevented || event.button !== 0) return;
	if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
	if (!(event.target instanceof Element)) return;

	let link = event.target.closest<HTMLAnchorElement>("a[data-opens]");
	let dialog = document.getElementById(link?.dataset["opens"] ?? "");
	if (!(dialog instanceof HTMLDialogElement)) return;

	event.preventDefault();
	dialog.showModal();
});

/** Boots the client runtime, which loads the lazy frames as they show. */
let runtime = run({
	/** The board renders no client entry, so a request for one is a mistake worth reporting. */
	loadModule(moduleUrl) {
		throw new Error(`Unknown client entry module: ${moduleUrl}`);
	},

	/**
	 * Fetches a frame's HTML, sending a URL-encoded body when the form declares that
	 * encoding so the server reads it under the requested type with file entries reduced to
	 * their name; the response's URL reflects any redirect for the frame to adopt.
	 */
	async resolveFrame(src, options) {
		let { target, signal, method, formData, encType } = options ?? {};

		let headers = new Headers({ accept: "text/html" });
		if (target) headers.set("x-remix-target", target);

		let body =
			formData && encType === "application/x-www-form-urlencoded"
				? new URLSearchParams(
						Array.from(formData, ([key, value]) => [
							key,
							typeof value === "string" ? value : value.name,
						]),
					)
				: formData;

		let response = await fetch(src, { credentials: "same-origin", headers, signal, method, body });

		let isHtml = response.headers.get("content-type")?.toLowerCase().includes("text/html");
		if (response.status >= 500 || (response.status >= 300 && !isHtml)) {
			throw new Error(`A frame answered ${response.status}`);
		}

		return response;
	},
});

/** A dialog left without its position says why here, since the page itself keeps working. */
runtime.addEventListener("error", (event) => {
	console.error("The client runtime failed", event.error);
});
