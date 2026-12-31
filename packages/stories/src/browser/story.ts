/**
 * Runs inside a story's page: hydrates its islands with the app's own copy of Remix, keeps the
 * page in the chosen color scheme, and keeps the reader on the story by stopping every
 * navigation the component left to the browser, since its routes belong to the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { run as runRemix } from "@remix-run/component";

import { reportNavigation } from "./message.js";
import { FRAME_PATH, RUNTIME_META } from "./names.js";
import { onServerChange } from "./reload.js";
import { followScheme } from "./scheme.js";

void start();

/** Registers before Remix does, so a navigation is stopped before Remix would follow it. */
async function start() {
	window.navigation?.addEventListener("navigate", stopNavigation);
	followScheme();
	if (window.parent === window) onServerChange(() => window.location.reload());

	let href = document.querySelector<HTMLMetaElement>(`meta[name="${RUNTIME_META}"]`)?.content;
	if (href === undefined) return;
	let { run }: { run: typeof runRemix } = await import(href);
	run({
		async loadModule(moduleUrl, exportName) {
			let module = await import(moduleUrl);
			return module[exportName];
		},
		async resolveFrame(src, options) {
			let query = new URLSearchParams({ src });
			return await fetch(`${FRAME_PATH}?${query}`, { signal: options?.signal });
		},
	});
}

/**
 * Stops a navigation to another page and reports it. Reloads, history moves, downloads and
 * changes within the page, such as a hash link, go through.
 */
function stopNavigation(event: NavigateEvent) {
	let { destination, navigationType, formData } = event;
	if (navigationType === "reload" || navigationType === "traverse") return;
	if (destination.sameDocument || event.downloadRequest !== null || !event.cancelable) return;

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
