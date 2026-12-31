/**
 * Decides which navigations leave a story: the component's links and forms point at the app's
 * routes, so they are stopped and reported to the page around the story, while reloading and
 * moving through history stay the browser's own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { reportNavigation } from "./message.js";

/**
 * Stops a navigation to another page and reports it. Downloads and changes within the page, such
 * as a hash link, go through, and the browser alone does reloads and history moves: Remix would
 * ask for the page as a frame, which only the app can answer.
 */
export function stopNavigation(event: NavigateEvent) {
	let { destination, navigationType, formData } = event;
	if (destination.sameDocument || event.downloadRequest !== null) return;
	if (navigationType === "reload" || navigationType === "traverse" || !event.cancelable) {
		event.stopImmediatePropagation();
		return;
	}

	event.preventDefault();
	event.stopImmediatePropagation();

	let url = new URL(destination.url);
	let path = url.pathname === window.location.pathname ? "" : url.pathname;
	reportNavigation({
		method: formData ? "POST" : "GET",
		url: url.origin === window.location.origin ? path + url.search : url.href,
		fields: Array.from(formData ?? [], ([name, value]) => [
			name,
			typeof value === "string" ? value : value.name,
		]),
	});
}
